export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': request.headers.get('Access-Control-Request-Headers') || 'Authorization, Content-Type, X-Requested-With',
          'Access-Control-Max-Age': '86400',
        },
      });
    }
    // Proxy ONLY to api.rh420.xyz — no open proxy, no other hosts.
    const upstream = new URL('https://api.rh420.xyz' + url.pathname + url.search);
    const headers = new Headers(request.headers);
    headers.delete('host');
    // Forward method, headers (incl. Authorization / Cookie as sent), and body.
    const init = {
      method: request.method,
      headers,
      redirect: 'manual',
    };
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = request.body;
      init.duplex = 'half';
    }
    let resp;
    try {
      resp = await fetch(upstream, init);
    } catch (e) {
      return new Response(JSON.stringify({ error: 'upstream unavailable' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }
    const outHeaders = new Headers(resp.headers);
    outHeaders.set('Access-Control-Allow-Origin', '*');
    outHeaders.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    outHeaders.set('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Requested-With');
    // Pass Set-Cookie back as upstream sent it (Headers preserves it).
    return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: outHeaders });
  },
};
