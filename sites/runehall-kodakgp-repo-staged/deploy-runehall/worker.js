// Worker: runehall — serves the RuneHall page from KV chunks + proxies API/CDN calls.
// HTML is staged in KV namespace 33f57500fb134150a31ff1ae0c038fd6 as rh00..rhNN + rh_count.
// Binding required in upload metadata: { type: "kv_namespace", name: "PAGES", namespace_id: "33f57500fb134150a31ff1ae0c038fd6" }
//
// Passphrase gate: every route requires a valid gate cookie (rh_gate === env.GATE_TOKEN).
// The passphrase is checked against env.GATE_PASSPHRASE (constant-time) at POST /gate.
// No secrets are hardcoded here; set them as Worker secrets (GATE_PASSPHRASE, GATE_TOKEN,
// THREAT_WEBHOOK for the Discord ops alerts).
//
// Discord ops alerts (via THREAT_WEBHOOK): every alert is a plain-text Discord message
// with a `content` field — bold title, labelled fields, short values. Messages are chunked
// to at most 2000 characters each (Discord's limit). Alerts fire for: wrong passphrase,
// IP flagged at 5 failed attempts, blocklist hit, first-seen login (new fingerprint/IP),
// and login from a flagged IP. Normal page views never alert.
//
// Visitor tracker: every request is logged to KV (log:<epoch-ms>-<uuid>, 30-day TTL).
// Client fingerprints from the gate page land at POST /fp (fp:<hash>).
// Failed passphrase attempts are counted per IP (fail:<ip>, 1-hour TTL); 5+ fails flags the IP.
// First-seen devices/IPs are remembered (seenfp:<hash>, seenip:<ip>, 30-day TTL).
// A manual blocklist lives in the `blocklist` KV key (JSON array of IPs).
// GET /threats (gate cookie required) shows the newest log entries and counts.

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

const GATE_COOKIE = 'rh_gate';
const LOG_TTL = 2592000; // 30 days
const FAIL_TTL = 3600; // 1 hour
const FAIL_LIMIT = 5;

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const DISCORD_LIMIT = 2000;
const DISCORD_CHUNK = 1980; // leave room for a "(part i/n)" marker when a message is chunked

// Split text into chunks of at most DISCORD_CHUNK chars, cutting at line boundaries.
function chunkText(text) {
  const chunks = [];
  let rest = text;
  while (rest.length > DISCORD_CHUNK) {
    let cut = rest.lastIndexOf('\n', DISCORD_CHUNK);
    if (cut <= 0) cut = DISCORD_CHUNK; // one very long line: hard cut
    chunks.push(rest.slice(0, cut));
    rest = rest.slice(cut).replace(/^\n/, '');
  }
  if (rest) chunks.push(rest);
  return chunks;
}

// Format one ops alert as a clean, professional Discord message and POST each chunk
// in order. Never throws; the caller runs it fire-and-forget via ctx.waitUntil.
async function postDiscordAlert(webhook, title, fields, note) {
  const lines = ['**' + title + '**'];
  for (const [label, value] of fields) lines.push('**' + label + ':** `' + String(value) + '`');
  if (note) lines.push('', note);
  const chunks = chunkText(lines.join('\n'));
  for (let i = 0; i < chunks.length; i++) {
    const content = chunks.length > 1 ? chunks[i] + `\n(part ${i + 1}/${chunks.length})` : chunks[i];
    try {
      await fetch(webhook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content }) });
    } catch (e) {}
  }
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function getCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return rest.join('=');
  }
  return '';
}

function gatePage(wrong) {
  const err = wrong ? '<p class="err">wrong passphrase</p>' : '';
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>murk</title><style>
  *{box-sizing:border-box}html,body{margin:0;padding:0;min-height:100%;background:#0b0818;color:#f2eefc;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
  body{display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px}
  main{width:100%;max-width:420px;text-align:center}
  h1{font-size:26px;line-height:1.3;margin:0 0 8px}
  p.sub{color:#9d94b8;font-size:14px;margin:0 0 24px}
  p.err{color:#ff6b6b;font-size:14px;margin:0 0 16px}
  form{display:flex;flex-direction:column;gap:12px}
  input[type=password]{padding:14px 16px;font-size:16px;border-radius:10px;border:1px solid #3a3350;background:#171226;color:#f2eefc;outline:none;width:100%}
  input[type=password]:focus{border-color:#8b7cf6}
  button{padding:14px 16px;font-size:16px;font-weight:700;border-radius:10px;border:0;background:#8b7cf6;color:#fff;cursor:pointer}
  button:hover{background:#7a68f0}
  </style></head><body><main>
  <h1>murk what is your paraphrase?</h1>
  <p class="sub">Enter the passphrase to continue.</p>
  ${err}
  <form method="POST" action="/gate"><input type="password" name="passphrase" placeholder="paraphrase" autocomplete="off" autofocus required><button type="submit">enter</button></form>
  </main><script>
  (function(){try{
    var c=document.createElement('canvas');var x=c.getContext('2d');
    x.textBaseline='top';x.font='14px Arial';x.fillText('murk-fp',2,2);
    var d=c.toDataURL();var h=0;for(var i=0;i<d.length;i++){h=((h<<5)-h+d.charCodeAt(i))|0;}
    var tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){}
    var payload={screen:screen.width+'x'+screen.height,timezone:tz,language:navigator.language||'',platform:navigator.platform||'',canvasHash:'c'+(h>>>0).toString(16)};
    fetch('/fp',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(function(){});
  }catch(e){}})();
  </script></body></html>`;
  return new Response(html, { status: 200, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });
}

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

async function renderThreats(env) {
  const listed = await env.PAGES.list({ prefix: 'log:', limit: 1000 });
  const keys = listed.keys || [];
  const newest = keys.slice(-100);
  const rows = (await Promise.all(newest.map(async (k) => {
    try { const v = await env.PAGES.get(k.name); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }))).filter(Boolean);
  rows.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const today = new Date().toISOString().slice(0, 10);
  const failsToday = rows.filter((r) => r.result === 'wrong-passphrase' && String(r.time || '').slice(0, 10) === today).length;
  const flaggedIps = [...new Set(rows.filter((r) => r.threat).map((r) => r.ip).filter(Boolean))];
  let blockedCount = 0;
  try { const bl = JSON.parse((await env.PAGES.get('blocklist')) || '[]'); blockedCount = Array.isArray(bl) ? bl.length : 0; } catch (e) {}
  const trs = rows.map((r) => {
    const cls = r.result === 'wrong-passphrase' ? ' class="fail"' : (r.threat ? ' class="threat"' : '');
    const mark = r.threat ? ' <b>THREAT</b>' : '';
    return `<tr${cls}><td>${escapeHtml(r.time || '')}</td><td>${escapeHtml(r.ip || '')}</td><td>${escapeHtml(r.country || '')}</td><td>${escapeHtml(r.method || '')}</td><td>${escapeHtml(r.path || '')}</td><td>${escapeHtml(r.result || '')}${mark}</td><td>${escapeHtml((r.ua || '').slice(0, 80))}</td></tr>`;
  }).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>threats — murk</title><style>
  *{box-sizing:border-box}body{margin:0;padding:24px;background:#0b0818;color:#e8e4f5;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
  h1{font-size:22px;margin:0 0 4px} p.sub{color:#9d94b8;font-size:13px;margin:0 0 20px}
  .counts{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:20px}
  .count{background:#171226;border:1px solid #3a3350;border-radius:10px;padding:12px 16px}
  .count b{display:block;font-size:22px}.count span{font-size:12px;color:#9d94b8}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th,td{text-align:left;padding:8px;border-bottom:1px solid #2a2440;vertical-align:top;word-break:break-word}
  th{color:#9d94b8} tr.fail td{background:#2a1218} tr.threat td{background:#2a1a08} b{color:#ff6b6b}
  </style></head><body>
  <h1>Threat view — runehall.kodakgp.com</h1>
  <p class="sub">Newest ${rows.length} of ${keys.length} logged entries (last 30 days). Failed attempts highlighted. Flagged IPs marked THREAT.</p>
  <div class="counts">
  <div class="count"><b>${keys.length}</b><span>total logged</span></div>
  <div class="count"><b>${failsToday}</b><span>fails today (in shown entries)</span></div>
  <div class="count"><b>${flaggedIps.length}</b><span>flagged IPs (in shown entries)</span></div>
  <div class="count"><b>${blockedCount}</b><span>blocked IPs</span></div>
  </div>
  <table><tr><th>time</th><th>ip</th><th>country</th><th>method</th><th>path</th><th>result</th><th>user-agent</th></tr>${trs}</table>
  </body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cf = request.cf || {};
    const ip = request.headers.get('cf-connecting-ip') || '';
    const ua = request.headers.get('user-agent') || '';
    const lang = request.headers.get('accept-language') || '';
    const fingerprint = await sha256Hex(ip + '|' + ua + '|' + lang);
    const now = new Date().toISOString();
    const base = { time: now, ts: Date.now(), ip, country: cf.country || '', asn: cf.asn || '', ua, method: request.method, path: url.pathname + url.search, fingerprint };
    const log = (extra) => {
      try { ctx.waitUntil(env.PAGES.put('log:' + Date.now() + '-' + crypto.randomUUID(), JSON.stringify({ ...base, ...extra }), { expirationTtl: LOG_TTL })); } catch (e) {}
    };
    // Discord ops alert: professional plain-text message with a `content` field,
    // bold title, labelled fields, short fingerprint. Fire-and-forget — never blocks
    // the visitor response, never throws. No secrets or passphrase values, ever.
    const opsAlert = (title, extraFields, note) => {
      if (!env.THREAT_WEBHOOK) return;
      const fields = [
        ['IP', ip || 'unknown'],
        ['Country', cf.country || 'unknown'],
        ['Path', url.pathname],
        ['Time (UTC)', now],
        ['Fingerprint', fingerprint.slice(0, 12) + '…'],
        ...(extraFields || []),
      ];
      try { ctx.waitUntil(postDiscordAlert(env.THREAT_WEBHOOK, title, fields, note || '')); } catch (e) {}
    };

    // Blocklist first: 403 before anything else.
    if (ip) {
      try {
        const bl = JSON.parse((await env.PAGES.get('blocklist')) || '[]');
        if (Array.isArray(bl) && bl.includes(ip)) {
          log({ result: 'blocked', threat: true });
          opsAlert('⛔ Blocked IP Attempt', [], 'This IP is on the blocklist and was refused before the gate.');
          return new Response('blocked', { status: 403 });
        }
      } catch (e) {}
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    // Client fingerprint endpoint — no gate cookie needed, returns nothing sensitive.
    if (url.pathname === '/fp' && request.method === 'POST') {
      try {
        const data = await request.json();
        const hash = String((data && data.canvasHash) || fingerprint);
        const key = 'fp:' + hash;
        const prev = JSON.parse((await env.PAGES.get(key)) || 'null');
        const rec = {
          firstSeen: (prev && prev.firstSeen) || now,
          lastSeen: now,
          count: (prev ? prev.count : 0) + 1,
          ip, country: cf.country || '',
          screen: String((data && data.screen) || ''),
          timezone: String((data && data.timezone) || ''),
          language: String((data && data.language) || ''),
          platform: String((data && data.platform) || ''),
        };
        await env.PAGES.put(key, JSON.stringify(rec), { expirationTtl: LOG_TTL });
      } catch (e) {}
      log({ result: 'allowed' });
      return new Response(null, { status: 204 });
    }

    const authed = !!env.GATE_TOKEN && getCookie(request, GATE_COOKIE) === env.GATE_TOKEN;

    // Gate page + passphrase check.
    if (url.pathname === '/gate') {
      if (request.method === 'GET') {
        log({ result: 'gate-shown' });
        return gatePage(false);
      }
      if (request.method === 'POST') {
        let submitted = '';
        try { const fd = await request.formData(); submitted = String(fd.get('passphrase') || ''); } catch (e) {}
        const ok = !!env.GATE_PASSPHRASE && timingSafeEqual(submitted, env.GATE_PASSPHRASE);
        if (ok) {
          log({ result: 'allowed' });
          // First-seen login + flagged-IP login alerts (at most one alert per login).
          try {
            const fpKey = 'seenfp:' + fingerprint;
            const ipKey = ip ? 'seenip:' + ip : null;
            const failKey = ip ? 'fail:' + ip : null;
            const [fpSeen, ipSeen, failCount] = await Promise.all([
              env.PAGES.get(fpKey),
              ipKey ? env.PAGES.get(ipKey) : Promise.resolve('seen'),
              failKey ? env.PAGES.get(failKey) : Promise.resolve(null),
            ]);
            const isNewFp = !fpSeen;
            const isNewIp = !!ipKey && !ipSeen;
            const flaggedFails = parseInt(failCount || '0', 10) || 0;
            await Promise.all([
              env.PAGES.put(fpKey, now, { expirationTtl: LOG_TTL }),
              ipKey ? env.PAGES.put(ipKey, now, { expirationTtl: LOG_TTL }) : Promise.resolve(),
            ]);
            if (flaggedFails >= FAIL_LIMIT) {
              const alsoNew = [isNewFp ? 'device' : null, isNewIp ? 'IP' : null].filter(Boolean).join(' and ');
              opsAlert('🟠 Login From Flagged IP', [['Fails from this IP', flaggedFails + ' in the last hour']], '⚠️ This IP had ' + flaggedFails + ' failed attempts in the last hour before logging in successfully.' + (alsoNew ? ' Also first time seeing this ' + alsoNew + '.' : ''));
            } else if (isNewFp || isNewIp) {
              const whatsNew = [isNewFp ? 'device fingerprint' : null, isNewIp ? 'IP address' : null].filter(Boolean).join(' and ');
              opsAlert('🟢 New Login — First Seen', [], 'First time seeing this ' + whatsNew + ' on the gate.');
            }
          } catch (e) {}
          const headers = new Headers({ location: '/', 'set-cookie': GATE_COOKIE + '=' + env.GATE_TOKEN + '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000', 'cache-control': 'no-store' });
          return new Response(null, { status: 303, headers });
        }
        let fails = 1;
        if (ip) {
          try {
            const cur = parseInt((await env.PAGES.get('fail:' + ip)) || '0', 10) || 0;
            fails = cur + 1;
            await env.PAGES.put('fail:' + ip, String(fails), { expirationTtl: FAIL_TTL });
          } catch (e) {}
        }
        const flagged = fails >= FAIL_LIMIT;
        log({ result: 'wrong-passphrase', threat: flagged, fails });
        opsAlert('🔴 Wrong Passphrase Attempt', [['Fails from this IP', fails + ' in the last hour']], flagged ? '⚠️ This IP has now hit the flag threshold (' + FAIL_LIMIT + ' failed attempts in one hour).' : '');
        if (flagged) opsAlert('🔴 IP Flagged — Failed Attempts', [['Fails from this IP', fails + ' in the last hour']], '⚠️ This IP reached ' + FAIL_LIMIT + ' failed passphrase attempts in one hour. Consider adding it to the blocklist.');
        return gatePage(true);
      }
      return new Response('Not found', { status: 404, headers: CORS });
    }

    // Threat dashboard — gate cookie required.
    if (url.pathname === '/threats') {
      if (!authed) {
        log({ result: 'gate-shown' });
        return gatePage(false);
      }
      log({ result: 'allowed' });
      return renderThreats(env);
    }

    // Everything else needs the gate cookie.
    if (!authed) {
      log({ result: 'gate-shown' });
      return gatePage(false);
    }
    log({ result: 'allowed' });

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
