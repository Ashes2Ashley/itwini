// Worker: SITE_NAME-tracker — transparent visitor tracker + Discord ops alerts.
//
// Proxy-only: every request is logged to KV and passed through to the origin
// unchanged, except HTML responses get a small fingerprint script injected
// (posts to /fp) and blocklisted IPs get a 403 before the origin.
//
// Gate code is present but DISABLED: it only engages when env.GATE_ENABLED is
// 'true' AND the GATE_PASSPHRASE / GATE_TOKEN secrets exist. Neither is set on
// this Worker, so public visitors are never gated. No /threats dashboard is
// exposed on public routes.
//
// Discord ops alerts (via THREAT_WEBHOOK): plain-text messages with a `content`
// field, chunked to at most 2000 chars. Alerts fire for: blocklist hit and
// first-seen visitor (new fingerprint/IP, at most one alert per device/IP per
// 30 days). Normal page views never alert beyond that one first-seen alert.
//
// Visitor tracker: every request is logged to KV (log:<epoch-ms>-<uuid>, 30-day TTL).
// Client fingerprints land at POST /fp (fp:<hash>).
// First-seen devices/IPs are remembered (seenfp:<hash>, seenip:<ip>, 30-day TTL).
// A manual blocklist lives in the `blocklist` KV key (JSON array of IPs).

const SITE_NAME = 'cloutscape.org';
const LOG_TTL = 2592000; // 30 days


// D1-backed logging/state (binding: DB -> damien-logs).
// Why: on 2026-12-04 the account exhausted the KV free-tier write quota
// (1,000 writes/day) under scanner bursts and log writes failed silently
// (Cloudflare error 10048). D1 free tier allows 100k row writes/day.
// The site column records the actual hostname, so hits on subdomains
// (e.g. promptforge.kodakgp.com) are attributable.
async function dbLog(env, site, row) {
  await env.DB.prepare('INSERT INTO visits (ts,time,site,event,ip,country,asn,colo,method,path,ua,referer,lang,fingerprint,detail) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(row.ts, row.time, site, row.event || '', row.ip || '', row.country || '', row.asn || 0, row.colo || '', row.method || '', row.path || '', row.ua || '', row.referer || '', row.lang || '', row.fingerprint || '', row.detail || '')
    .run();
}
async function stateGet(env, key) {
  const r = await env.DB.prepare('SELECT value, expires FROM gate_state WHERE key = ?').bind(key).first();
  if (!r) return null;
  if (r.expires && r.expires < Date.now()) return null;
  return r.value;
}
async function statePut(env, key, value, ttlSeconds) {
  const expires = ttlSeconds ? Date.now() + ttlSeconds * 1000 : null;
  await env.DB.prepare('INSERT INTO gate_state (key,value,expires) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, expires=excluded.expires')
    .bind(key, value, expires).run();
}
async function readBlocklist(env) {
  let raw = null;
  try { raw = await stateGet(env, 'blocklist:' + SITE_NAME); } catch (e) {}
  if (!raw) { try { raw = await env.LOGS.get('blocklist'); } catch (e) {} }
  try { const bl = JSON.parse(raw || '[]'); return Array.isArray(bl) ? bl : []; } catch (e) { return []; }
}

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

function getCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return rest.join('=');
  }
  return '';
}

// Gate page — present but DISABLED on this Worker (see GATE_ON below). It only
// renders when the gate is explicitly enabled with secrets, which never happens here.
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
  </main></body></html>`;
  return new Response(html, { status: 200, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });
}

// Client fingerprint collector, injected into HTML responses. Collects screen size,
// timezone, language, platform and a canvas hash, then POSTs it to /fp.
const FP_SCRIPT = `<script>(function(){try{var c=document.createElement('canvas');var x=c.getContext('2d');x.textBaseline='top';x.font='14px Arial';x.fillText('murk-fp',2,2);var d=c.toDataURL();var h=0;for(var i=0;i<d.length;i++){h=((h<<5)-h+d.charCodeAt(i))|0;}var tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){}var payload={screen:screen.width+'x'+screen.height,timezone:tz,language:navigator.language||'',platform:navigator.platform||'',canvasHash:'c'+(h>>>0).toString(16)};fetch('/fp',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(function(){});}catch(e){}})();</script>`;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cf = request.cf || {};
    const ip = request.headers.get('cf-connecting-ip') || '';
    const ua = request.headers.get('user-agent') || '';
    const lang = request.headers.get('accept-language') || '';
    const referer = request.headers.get('referer') || '';
    const fingerprint = await sha256Hex(ip + '|' + ua + '|' + lang);
    const now = new Date().toISOString();
    const base = { time: now, ts: Date.now(), ip, country: cf.country || '', asn: cf.asn || '', colo: cf.colo || '', ua, method: request.method, path: url.pathname + url.search, referer, lang, fingerprint };
    const log = (extra) => {
      const row = { ...base, event: (extra && extra.result) || '', detail: JSON.stringify(extra || {}) };
      try {
        ctx.waitUntil(dbLog(env, url.hostname, row).catch((e) => {
          // Fail LOUD: a silent log failure hid visitors on 2026-12-04.
          if (env.THREAT_WEBHOOK) return postDiscordAlert(env.THREAT_WEBHOOK, '🔴 LOG WRITE FAILED — ' + SITE_NAME, [['IP', ip || 'unknown'], ['Host', url.hostname], ['Path', url.pathname], ['Error', String(e).slice(0, 200)]], 'A visitor log write to D1 failed. Logging may be down — check the damien-logs database.');
        }));
      } catch (e) {}
    };
    // Discord ops alert: professional plain-text message with a `content` field,
    // bold title, labelled fields, short fingerprint. Fire-and-forget — never blocks
    // the visitor response, never throws. No secrets or passphrase values, ever.
    const opsAlert = (title, extraFields, note) => {
      if (!env.THREAT_WEBHOOK) return;
      const fields = [
        ['Site', SITE_NAME],
        ['IP', ip || 'unknown'],
        ['Country', cf.country || 'unknown'],
        ['Path', url.pathname],
        ['Time (UTC)', now],
        ['Fingerprint', fingerprint.slice(0, 12) + '…'],
        ...(extraFields || []),
      ];
      try { ctx.waitUntil(postDiscordAlert(env.THREAT_WEBHOOK, title, fields, note || '')); } catch (e) {}
    };

    // Gate: DISABLED on this Worker. Only engages if GATE_ENABLED is 'true' AND
    // both gate secrets exist — neither is set here, so this branch is inert.
    const GATE_ON = env.GATE_ENABLED === 'true' && !!env.GATE_PASSPHRASE && !!env.GATE_TOKEN;
    if (GATE_ON) {
      const GATE_COOKIE = 'rh_gate';
      const authed = getCookie(request, GATE_COOKIE) === env.GATE_TOKEN;
      if (url.pathname === '/gate') {
        if (request.method === 'GET') { log({ result: 'gate-shown' }); return gatePage(false); }
        if (request.method === 'POST') {
          let submitted = '';
          try { const fd = await request.formData(); submitted = String(fd.get('passphrase') || ''); } catch (e) {}
          if (timingSafeEqual(submitted, env.GATE_PASSPHRASE)) {
            log({ result: 'allowed' });
            const headers = new Headers({ location: '/', 'set-cookie': GATE_COOKIE + '=' + env.GATE_TOKEN + '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000', 'cache-control': 'no-store' });
            return new Response(null, { status: 303, headers });
          }
          log({ result: 'wrong-passphrase' });
          opsAlert('🔴 Wrong Passphrase Attempt — ' + SITE_NAME, [], '');
          return gatePage(true);
        }
        return new Response('Not found', { status: 404 });
      }
      if (!authed) { log({ result: 'gate-shown' }); return gatePage(false); }
    }

    // Blocklist first: 403 before anything else (and before the origin).
    if (ip) {
      try {
        const bl = await readBlocklist(env);
        if (bl.includes(ip)) {
          log({ result: 'blocked', threat: true });
          opsAlert('⛔ Blocked IP Attempt — ' + SITE_NAME, [], 'This IP is on the blocklist and was refused before the origin.');
          return new Response('blocked', { status: 403 });
        }
      } catch (e) {}
    }

    // Client fingerprint endpoint — returns nothing sensitive.
    if (url.pathname === '/fp' && request.method === 'POST') {
      try {
        const data = await request.json();
        const hash = String((data && data.canvasHash) || fingerprint);
        await dbLog(env, url.hostname, { ...base, event: 'fp', fingerprint: hash, detail: JSON.stringify({
          screen: String((data && data.screen) || ''),
          timezone: String((data && data.timezone) || ''),
          language: String((data && data.language) || ''),
          platform: String((data && data.platform) || ''),
        }) });
      } catch (e) {}
      return new Response(null, { status: 204 });
    }

    // First-seen visitor alert (once per fingerprint/IP per 30 days).
    try {
      const fpKey = 'seenfp:' + SITE_NAME + ':' + fingerprint;
      const ipKey = ip ? 'seenip:' + SITE_NAME + ':' + ip : null;
      const [fpSeen, ipSeen] = await Promise.all([
        stateGet(env, fpKey),
        ipKey ? stateGet(env, ipKey) : Promise.resolve('seen'),
      ]);
      const isNewFp = !fpSeen;
      const isNewIp = !!ipKey && !ipSeen;
      await Promise.all([
        statePut(env, fpKey, now, LOG_TTL),
        ipKey ? statePut(env, ipKey, now, LOG_TTL) : Promise.resolve(),
      ]);
      if (isNewFp || isNewIp) {
        const whatsNew = [isNewFp ? 'device fingerprint' : null, isNewIp ? 'IP address' : null].filter(Boolean).join(' and ');
        opsAlert('🟢 New Visitor — First Seen — ' + SITE_NAME, [], 'First time seeing this ' + whatsNew + ' on ' + SITE_NAME + '.');
      }
    } catch (e) {}
    log({ result: 'allowed' });

    // Transparent proxy to the origin. Subrequests bypass this Worker's route.
    let res;
    try {
      res = await fetch(request);
    } catch (e) {
      return new Response('upstream fetch failed', { status: 502 });
    }
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('text/html')) {
      try {
        const html = await res.text();
        const injected = html.includes('</body>') ? html.replace('</body>', FP_SCRIPT + '</body>') : html + FP_SCRIPT;
        const headers = new Headers(res.headers);
        headers.delete('content-length');
        return new Response(injected, { status: res.status, statusText: res.statusText, headers });
      } catch (e) {
        return res;
      }
    }
    return res;
  },
};
