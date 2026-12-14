// api-runehall — proxy ONLY to https://api.rh420.xyz.
// CORS: exact allowlist only. Only these four origins get an
// Access-Control-Allow-Origin echo: https://rh420.xyz and the
// Kodak origins https://kodakgp.com, https://www.kodakgp.com,
// https://play.kodakgp.com. Any other origin gets no ACAO at all
// (the browser blocks the read). Never reflect an Origin value
// that is not an exact allowlist match; no substring, suffix or
// regex matching, no wildcard. Vary: Origin is set wherever ACAO
// is chosen dynamically. (Allowlist expanded 2026-12-03 per
// owner's requirement that rh420's API answer to Kodak origins;
// previously rh420.xyz only, and before that Access-Control-
// Allow-Origin: * to all origins.)
const ALLOWED_ORIGINS = [
  'https://rh420.xyz',
  'https://kodakgp.com',
  'https://www.kodakgp.com',
  'https://play.kodakgp.com',
];

function isAllowedOrigin(origin) {
  return origin !== null && ALLOWED_ORIGINS.includes(origin);
}

function addVaryOrigin(headers) {
  const vary = headers.get('Vary');
  if (!vary) {
    headers.set('Vary', 'Origin');
  } else if (!vary.split(',').map((s) => s.trim().toLowerCase()).includes('origin')) {
    headers.append('Vary', 'Origin');
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const allowed = isAllowedOrigin(origin);

    // CORS preflight
    if (request.method === 'OPTIONS') {
      const headers = new Headers();
      addVaryOrigin(headers);
      if (allowed) {
        headers.set('Access-Control-Allow-Origin', origin);
        headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        headers.set(
          'Access-Control-Allow-Headers',
          request.headers.get('Access-Control-Request-Headers') ||
            'Authorization, Content-Type, X-Requested-With',
        );
        headers.set('Access-Control-Max-Age', '86400');
      }
      return new Response(null, { status: 204, headers });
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
      const errHeaders = new Headers({ 'Content-Type': 'application/json' });
      addVaryOrigin(errHeaders);
      if (allowed) errHeaders.set('Access-Control-Allow-Origin', origin);
      return new Response(JSON.stringify({ error: 'upstream unavailable' }), {
        status: 502,
        headers: errHeaders,
      });
    }
    const outHeaders = new Headers(resp.headers);
    // Never let an upstream wildcard or reflected ACAO through for an
    // origin we do not allow.
    outHeaders.delete('Access-Control-Allow-Origin');
    outHeaders.delete('Access-Control-Allow-Methods');
    outHeaders.delete('Access-Control-Allow-Headers');
    addVaryOrigin(outHeaders);
    if (allowed) {
      outHeaders.set('Access-Control-Allow-Origin', origin);
      outHeaders.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      outHeaders.set('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Requested-With');
    }
    // Pass Set-Cookie back as upstream sent it (Headers preserves it).
    return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: outHeaders });
  },
};
