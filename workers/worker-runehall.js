// Worker: runehall — serves the RuneHall page from KV chunks + proxies API/CDN calls.
// HTML is staged in KV namespace 33f57500fb134150a31ff1ae0c038fd6 as rh00..rhNN + rh_count.
// Binding required in upload metadata: { type: "kv_namespace", name: "PAGES", namespace_id: "33f57500fb134150a31ff1ae0c038fd6" }

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  'access-control-allow-headers': '*',
  'access-control-expose-headers': '*',
  'access-control-max-age': '86400',
};

// Hosts the generic /api-proxy route is allowed to reach (the estate + Kinguin).
const ALLOWED_HOSTS = new Set([
  'api.runehall.com', 'runehall.com', 'www.runehall.com', 'cdn.runehall.com',
  'api.rh420.xyz', 'rh420.xyz', 'www.rh420.xyz',
  'kodakgp.com', 'www.kodakgp.com',
  'kinguin.net', 'www.kinguin.net',
]);

async function proxyTo(request, upstreamUrl) {
  const headers = new Headers(request.headers);
  headers.delete('host');
  const init = { method: request.method, headers, redirect: 'follow' };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await request.arrayBuffer();
  }
  const res = await fetch(upstreamUrl, init);
  const out = new Headers(res.headers);
  out.set('access-control-allow-origin', '*');
  out.set('access-control-expose-headers', '*');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
}

async function servePage(env) {
  const count = parseInt((await env.PAGES.get('rh_count')) || '0', 10);
  if (!count) return new Response('Page not staged yet', { status: 502 });
  let html = '';
  for (let i = 0; i < count; i++) {
    const part = await env.PAGES.get('rh' + String(i).padStart(2, '0'));
    if (part === null) return new Response('Page chunk missing: ' + i, { status: 502 });
    html += part;
  }
  return new Response(html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-cache' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    // Generic proxy the page's API Console uses: /api-proxy?url=<encoded target>
    if (url.pathname === '/api-proxy') {
      const target = url.searchParams.get('url');
      if (!target) return new Response(JSON.stringify({ error: 'missing ?url=' }), { status: 400, headers: { 'content-type': 'application/json', ...CORS } });
      let targetUrl;
      try { targetUrl = new URL(target); } catch {
        return new Response(JSON.stringify({ error: 'invalid url' }), { status: 400, headers: { 'content-type': 'application/json', ...CORS } });
      }
      if (targetUrl.protocol !== 'https:' || !ALLOWED_HOSTS.has(targetUrl.hostname)) {
        return new Response(JSON.stringify({ error: 'host not allowed: ' + targetUrl.hostname }), { status: 403, headers: { 'content-type': 'application/json', ...CORS } });
      }
      try {
        return await proxyTo(request, targetUrl.toString());
      } catch (e) {
        return new Response(JSON.stringify({ error: 'upstream fetch failed', detail: String(e) }), { status: 502, headers: { 'content-type': 'application/json', ...CORS } });
      }
    }

    // Prefixed proxy routes
    if (url.pathname === '/api/kodakgp/health' || url.pathname.startsWith('/api/kodakgp/')) {
      return proxyTo(request, 'https://kodakgp.com/api' + url.pathname.slice('/api/kodakgp'.length) + url.search);
    }
    if (url.pathname.startsWith('/api/runehall/')) {
      return proxyTo(request, 'https://api.runehall.com' + url.pathname.slice('/api/runehall'.length) + url.search);
    }
    if (url.pathname.startsWith('/api/rh420/')) {
      return proxyTo(request, 'https://api.rh420.xyz' + url.pathname.slice('/api/rh420'.length) + url.search);
    }
    if (url.pathname.startsWith('/cdn/')) {
      return proxyTo(request, 'https://cdn.runehall.com' + url.pathname.slice('/cdn'.length) + url.search);
    }

    // The page itself
    if (url.pathname === '/' || url.pathname === '/index.html') {
      return servePage(env);
    }
    return new Response('Not found', { status: 404, headers: CORS });
  },
};
