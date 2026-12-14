// api-runehall — HARDENED variant, prepared 2026-12-03 ~19:46 EST, NOT deployed.
// Based on the LIVE worker (rh420.xyz-only CORS, verified live 2026-12-03
// ~15:00 EST). Deliberately does NOT include the Kodak-origin allowlist
// expansion (rh420 + kodakgp.com + www + play) — that version exists in
// ~/workspace/worker-api-runehall.js but Brandon declined its deploy at the
// approval step on 2026-12-03 ~15:13 EST, so it stays out until he says go.
//
// What this changes vs live:
//  1. Blocks /nova and /nova/* at the edge (403, no upstream call). The
//     Laravel Nova admin panel must never be reachable through a public,
//     unauthenticated relay — admins reach api.rh420.xyz/nova directly.
//     Nothing in Brandon's own pages needs Nova through this proxy: the
//     AIO API console builds fetch() calls dynamically and no built-in
//     flow calls /nova/* (checked 2026-12-03 in
//     ~/workspace/runehall-kodakgp-repo/site/runehall-aio-premium.html).
//  2. Blocks /admin/* at the edge, EXCEPT /admin/site-status, the one
//     read-only status widget surfaced in the client (8 refs). Keeps the
//     status widget working, closes the rest of the admin surface.
//  3. Everything else identical to live: exact rh420.xyz-only CORS echo,
//     Vary: Origin, upstream api.rh420.xyz only, Set-Cookie pass-through.
//
// What this does NOT fix (still open, needs other work):
//  - The relay itself stays open to non-browser clients (curl/scripts
//    ignore CORS). A real fix needs either a shared secret the frontend
//    sends and the Worker checks, or Cloudflare rate-limiting rules on
//    the route. Origin headers are trivially spoofable, so an Origin
//    check alone would be theater.
//  - Method/header scoping (dropping PUT/PATCH/DELETE from the global
//    preflight) was not done here — the client may use those methods
//    and cutting them could break live play. Test in staging first.
//  - GET /api/chat unauthenticated user-object leak lives on
//    api.rh420.xyz itself, which this account cannot change (live rh420
//    runs through a different Cloudflare account). Needs the developer /
//    owning account.
//
// Deploy (only on Brandon's word): deploy script at
// ~/workspace/deploy-api-runehall-worker.py — point it at THIS file,
// verify live afterwards (evil origin gets no ACAO; /nova returns 403;
// rh420.xyz origin still gets its echo and the site still returns 200).
const ALLOWED_ORIGINS = [
  'https://rh420.xyz',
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

// Admin paths that must never pass through this public relay.
// /admin/site-status is the one read-only exception (status widget).
function isBlockedAdminPath(pathname) {
  if (pathname === '/nova' || pathname.startsWith('/nova/')) return true;
  if (pathname.startsWith('/admin/') && pathname !== '/admin/site-status') return true;
  if (pathname === '/admin') return true;
  return false;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const allowed = isAllowedOrigin(origin);

    // Edge-block the admin surface before any upstream call.
    if (isBlockedAdminPath(url.pathname)) {
      const headers = new Headers({ 'Content-Type': 'application/json' });
      addVaryOrigin(headers);
      return new Response(JSON.stringify({ error: 'not available via this relay' }), {
        status: 403,
        headers,
      });
    }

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
