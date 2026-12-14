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
//
// Daily chat / user-data exposure check: a cron trigger runs `scheduled()`,
// which probes the chat feed and the user-data endpoints WITHOUT any login
// and records only aggregates (HTTP status, byte size, record count, whether
// full user objects came back — field names only). No player data is ever
// stored or sent to Discord. Baselines are the Dec 3, 2026 readings.
// Discord alerts fire only when the exposure persists, something changes,
// a new exposure appears, or the leak closes. State lives in KV keys
// 'chatcheck:baseline' and 'chatcheck:last'.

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

// ---- Daily chat / user-data exposure check (defensive, read-only) ----
// Probes the chat feed and the user-data endpoints WITHOUT any login and
// records only aggregates: HTTP status, byte size, record count, and whether
// full user objects came back (field names only). No player data is ever
// stored or sent to Discord. Baselines are the Dec 3, 2026 readings.
// Discord alerts fire only when the exposure persists, something changes,
// a new exposure appears, or the leak closes.

const CHAT_CHECK_VERSION = 1;
const CHAT_CHECK_BASELINE_KEY = 'chatcheck:baseline';
const CHAT_CHECK_LAST_KEY = 'chatcheck:last';
// First day the chat leak was seen live (Dec 3, 2026). Used for "days live".
const CHAT_LEAK_FIRST_SEEN = '2026-12-03T00:00:00.000Z';

// Field names that only appear inside a full player profile. Detection uses
// key names only — values are never read, stored, or sent anywhere.
const PROFILE_FIELD_KEYS = [
  'poker_chips_balance', 'affiliate_commission_percentage', 'banned_at',
  'restrict_bonuses', 'email', 'discord_id', 'vip_rank',
];

// Endpoints the daily check probes. kind 'chat': full baseline (status,
// records, bytes). kind 'locked': expected to refuse without a login.
// kind 'catalogue': public data, expected 200 with no player fields.
const CHAT_CHECK_ENDPOINTS = [
  { key: 'rh420-chat', url: 'https://api.rh420.xyz/api/chat', kind: 'chat', baseline: { status: 200, records: 45, bytes: 56746 } },
  { key: 'lootwave-chat', url: 'https://api.lootwave.com/api/chat', kind: 'chat', baseline: { status: 200, records: 45, bytes: 36546 } },
  { key: 'hub-chat', url: 'https://hub.lootwave.com/api/chat', kind: 'chat', baseline: { status: 200, records: 45, bytes: 36546 } },
  { key: 'relay-chat', url: 'https://api.runehall.kodakgp.com/api/chat', kind: 'chat', baseline: { status: 200, records: 45, bytes: 56746 } },
  // rh420 user-data endpoints — expected locked (Dec 3 sweep)
  { key: 'rh420-balance', url: 'https://api.rh420.xyz/api/balance', kind: 'locked', baseline: { status: 302 } },
  { key: 'rh420-user-balance', url: 'https://api.rh420.xyz/api/user/balance', kind: 'locked', baseline: { status: 302 } },
  { key: 'rh420-wallet', url: 'https://api.rh420.xyz/api/wallet', kind: 'locked', baseline: { status: 405 } },
  { key: 'rh420-crypto-order', url: 'https://api.rh420.xyz/api/crypto/order', kind: 'locked', baseline: { status: 302 } },
  { key: 'rh420-order', url: 'https://api.rh420.xyz/api/order', kind: 'locked', baseline: { status: 302 } },
  { key: 'rh420-swap-balance', url: 'https://api.rh420.xyz/api/swap/balance', kind: 'locked', baseline: { status: 302 } },
  { key: 'rh420-poker-balance', url: 'https://api.rh420.xyz/api/poker/balance', kind: 'locked', baseline: { status: 302 } },
  { key: 'rh420-lossback', url: 'https://api.rh420.xyz/api/lossback', kind: 'locked', baseline: { status: 302 } },
  { key: 'rh420-rhc', url: 'https://api.rh420.xyz/api/rhc', kind: 'locked', baseline: { status: 302 } },
  { key: 'rh420-user', url: 'https://api.rh420.xyz/api/user', kind: 'locked', baseline: { status: 302 } },
  { key: 'rh420-user-search', url: 'https://api.rh420.xyz/api/user/search', kind: 'locked', baseline: { status: 405 } },
  { key: 'rh420-socket-token', url: 'https://api.rh420.xyz/api/auth/socket-token', kind: 'locked', baseline: { status: 404 } },
  { key: 'rh420-gift-cards', url: 'https://api.rh420.xyz/api/gift-cards', kind: 'catalogue', baseline: { status: 200 } },
  { key: 'rh420-sports', url: 'https://api.rh420.xyz/api/sports', kind: 'catalogue', baseline: { status: 200 } },
  // lootwave + hub user-data endpoints — expected locked (Dec 3 sweep)
  { key: 'lootwave-balance', url: 'https://api.lootwave.com/api/balance', kind: 'locked', baseline: { status: 302 } },
  { key: 'lootwave-wallet', url: 'https://api.lootwave.com/api/wallet', kind: 'locked', baseline: { status: 405 } },
  { key: 'lootwave-user', url: 'https://api.lootwave.com/api/user', kind: 'locked', baseline: { status: 302 } },
  { key: 'hub-balance', url: 'https://hub.lootwave.com/api/balance', kind: 'locked', baseline: { status: 302 } },
  { key: 'hub-wallet', url: 'https://hub.lootwave.com/api/wallet', kind: 'locked', baseline: { status: 405 } },
  { key: 'hub-user', url: 'https://hub.lootwave.com/api/user', kind: 'locked', baseline: { status: 302 } },
];

// True when the body looks like full user objects: a JSON array (or single
// object) whose records carry a nested user object (or are user objects) with
// player-profile field names. Key names only — no values are read.
function chatCheckExposed(text) {
  try {
    const data = JSON.parse(text);
    const records = Array.isArray(data) ? data.slice(0, 3) : [data];
    if (!records.length) return false;
    for (const rec of records) {
      if (!rec || typeof rec !== 'object') continue;
      const candidates = [rec, rec.user].filter((o) => o && typeof o === 'object');
      for (const obj of candidates) {
        for (const k of PROFILE_FIELD_KEYS) {
          if (Object.prototype.hasOwnProperty.call(obj, k)) return true;
        }
      }
    }
    return false;
  } catch (e) { return false; }
}

async function probeChatCheckEndpoint(ep) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const res = await fetch(ep.url, { method: 'GET', redirect: 'manual', signal: ctrl.signal, headers: { accept: 'application/json' } });
    const text = await res.text();
    let records = null;
    try { const data = JSON.parse(text); if (Array.isArray(data)) records = data.length; } catch (e) {}
    return { key: ep.key, url: ep.url, kind: ep.kind, status: res.status, bytes: text.length, records, exposed: res.status === 200 ? chatCheckExposed(text) : false, error: null };
  } catch (e) {
    return { key: ep.key, url: ep.url, kind: ep.kind, status: 0, bytes: 0, records: null, exposed: false, error: String(e && e.name ? e.name : e).slice(0, 60) };
  } finally { clearTimeout(timer); }
}

function chatCheckChanged(ep, r) {
  const b = ep.baseline;
  if (r.error) return false; // errors are recorded, not treated as changes
  if (ep.kind === 'chat') {
    return r.status !== b.status || r.records !== b.records || r.bytes !== b.bytes;
  }
  // locked / catalogue: only a 200 answer (or player fields) counts as a change
  return r.exposed || (r.status === 200 && b.status !== 200);
}

// Discord alert for the scheduled check. No visitor fields — just the check
// result in plain language. Returns true when every chunk posted 2xx.
async function postCheckAlert(webhook, title, fields, note) {
  const lines = ['**' + title + '**'];
  for (const [label, value] of fields) lines.push('**' + label + ':** `' + String(value) + '`');
  if (note) lines.push('', note);
  const chunks = chunkText(lines.join('\n'));
  let ok = true;
  for (let i = 0; i < chunks.length; i++) {
    const content = chunks.length > 1 ? chunks[i] + `\n(part ${i + 1}/${chunks.length})` : chunks[i];
    try {
      const res = await fetch(webhook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content }) });
      if (!res.ok) ok = false;
    } catch (e) { ok = false; }
  }
  return ok;
}

// Runs one daily check. Never throws; always records what it found in KV.
async function runChatCheck(env) {
  const now = new Date();
  const nowIso = now.toISOString();
  const results = [];
  for (const ep of CHAT_CHECK_ENDPOINTS) {
    const r = await probeChatCheckEndpoint(ep);
    r.changed = chatCheckChanged(ep, r);
    results.push(r);
  }
  const exposed = results.filter((r) => r.exposed);
  const changed = results.filter((r) => r.changed);
  const errors = results.filter((r) => r.error);
  const exposedAny = exposed.length > 0;
  const changedAny = changed.length > 0;

  let last = null;
  try { last = JSON.parse((await stateGet(env, CHAT_CHECK_LAST_KEY)) || 'null'); } catch (e) {}
  // A change counts for alerting only when it is NEW since the last run.
  // (A closed leak differs from the fixed baseline forever — that must not
  // alert every day.) First run with no history: compare against the baseline.
  const lastByKey = {};
  if (last && Array.isArray(last.results)) {
    for (const lr of last.results) lastByKey[lr.key] = lr;
  }
  for (const r of results) {
    const lr = lastByKey[r.key];
    if (!lr) { r.changedSinceLast = r.changed; continue; }
    if (r.error || lr.error) { r.changedSinceLast = false; continue; }
    if (r.kind === 'chat') {
      r.changedSinceLast = r.status !== lr.status || r.records !== lr.records || r.bytes !== lr.bytes;
    } else {
      r.changedSinceLast = r.exposed !== !!lr.exposed || (r.status === 200) !== (lr.status === 200);
    }
  }
  const changedSinceLast = results.filter((r) => r.changedSinceLast);
  const changedSinceLastAny = changedSinceLast.length > 0;
  // Baseline record (fixed Dec 3 readings) — written once, never overwritten.
  try {
    if (!(await stateGet(env, CHAT_CHECK_BASELINE_KEY))) {
      await statePut(env, CHAT_CHECK_BASELINE_KEY, JSON.stringify({ version: CHAT_CHECK_VERSION, at: '2026-12-03T00:00:00.000Z', endpoints: CHAT_CHECK_ENDPOINTS.map((e) => ({ key: e.key, url: e.url, kind: e.kind, baseline: e.baseline })) }));
    }
  } catch (e) {}

  const wasExposed = !!(last && last.exposedAny);
  const closed = wasExposed && !exposedAny;
  let firstExposedAt = (last && last.firstExposedAt) || null;
  if (exposedAny && !firstExposedAt) firstExposedAt = CHAT_LEAK_FIRST_SEEN;
  if (!exposedAny) firstExposedAt = null;
  const daysPersisted = firstExposedAt ? Math.max(0, Math.floor((now.getTime() - Date.parse(firstExposedAt)) / 86400000)) : 0;

  // Alert only when the exposure persists, something NEW changed since the
  // last run, a new exposure appears, the leak closes, or the main chat
  // check itself fails while exposed.
  const mainChat = results.find((r) => r.key === 'rh420-chat');
  const blindWhileExposed = !!(mainChat && mainChat.error && wasExposed);
  const shouldAlert = exposedAny || changedSinceLastAny || closed || blindWhileExposed;

  let discordOk = null;
  if (shouldAlert && env.THREAT_WEBHOOK) {
    const chatLine = mainChat ? `${mainChat.status} / ${mainChat.records == null ? '?' : mainChat.records} records / ${mainChat.bytes} bytes` : 'no reading';
    let title = '🟢 Chat user-data exposure — CLOSED';
    let note = 'The chat feed no longer returns full player profiles. The leak looks closed — keep the daily check running until you confirm it can stop.';
    if (exposedAny) {
      title = changedSinceLastAny ? '🟠 Chat user-data exposure — CHANGED' : '🔴 Chat user-data exposure — still live';
      note = `The chat feed is still showing full player profiles to anyone, no login needed. Live since Dec 3, 2026 (${daysPersisted} day${daysPersisted === 1 ? '' : 's'}). Only counts and sizes are in this alert — no player data.`;
    } else if (blindWhileExposed) {
      title = '⚠️ Chat exposure check failed';
      note = 'The daily check could not reach the chat feed this time, so it cannot confirm whether the exposure is still live. It was live at the last good check.';
    }
    const fields = [
      ['Chat feed (api.rh420.xyz)', chatLine],
      ['Baseline (Dec 3)', '200 / 45 records / 56,746 bytes'],
      ['Endpoints exposed', exposed.length ? exposed.map((r) => r.key).join(', ') : 'none'],
      ['Endpoints changed', changedSinceLast.length ? changedSinceLast.map((r) => r.key).join(', ') : 'none'],
      ['Endpoints failed', errors.length ? errors.map((r) => r.key).join(', ') : 'none'],
      ['Checked (UTC)', nowIso],
    ];
    try { discordOk = await postCheckAlert(env.THREAT_WEBHOOK, title, fields, note); } catch (e) { discordOk = false; }
  }

  const record = { version: CHAT_CHECK_VERSION, at: nowIso, exposedAny, changedAny, changedSinceLastAny, closed, alertSent: shouldAlert, discordOk, firstExposedAt, daysPersisted, results: results.map((r) => ({ key: r.key, kind: r.kind, status: r.status, bytes: r.bytes, records: r.records, exposed: r.exposed, changed: r.changed, changedSinceLast: r.changedSinceLast, error: r.error })) };
  try { await statePut(env, CHAT_CHECK_LAST_KEY, JSON.stringify(record)); } catch (e) {}
  return record;
}

// D1-backed logging/state (binding: DB -> damien-logs).
// Why: on 2026-12-04 the account exhausted the KV free-tier write quota
// (1,000 writes/day) under scanner bursts and every log write failed
// silently (Cloudflare error 10048). D1 free tier allows 100k row
// writes/day. PAGES KV is now read-only in practice (page chunks, plus
// legacy log history shown on /threats).
const SITE = 'runehall.kodakgp.com';
async function dbLog(env, row) {
  await env.DB.prepare('INSERT INTO visits (ts,time,site,event,ip,country,asn,colo,method,path,ua,referer,lang,fingerprint,detail) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(row.ts, row.time, SITE, row.event || '', row.ip || '', row.country || '', row.asn || 0, row.colo || '', row.method || '', row.path || '', row.ua || '', row.referer || '', row.lang || '', row.fingerprint || '', row.detail || '')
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
  try { raw = await stateGet(env, 'blocklist:' + SITE); } catch (e) {}
  if (!raw) { try { raw = await env.PAGES.get('blocklist'); } catch (e) {} }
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
  let d1Rows = [];
  let d1Total = 0;
  try {
    const q = await env.DB.prepare('SELECT ts,time,event,ip,country,method,path,ua,detail FROM visits WHERE site = ? ORDER BY ts DESC LIMIT 100').bind(SITE).all();
    d1Rows = (q.results || []).map((r) => {
      let d = {};
      try { d = JSON.parse(r.detail || '{}'); } catch (e) {}
      return { ts: r.ts, time: r.time, ip: r.ip, country: r.country, method: r.method, path: r.path, ua: r.ua, result: r.event, threat: !!d.threat };
    });
    const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM visits WHERE site = ?').bind(SITE).first();
    d1Total = (c && c.n) || 0;
  } catch (e) {}
  const listed = await env.PAGES.list({ prefix: 'log:', limit: 1000 });
  const keys = listed.keys || [];
  const newest = keys.slice(-100);
  const kvRows = (await Promise.all(newest.map(async (k) => {
    try { const v = await env.PAGES.get(k.name); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }))).filter(Boolean);
  const rows = [...d1Rows, ...kvRows].sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 100);
  const totalLogged = d1Total + keys.length;
  const today = new Date().toISOString().slice(0, 10);
  const failsToday = rows.filter((r) => r.result === 'wrong-passphrase' && String(r.time || '').slice(0, 10) === today).length;
  const flaggedIps = [...new Set(rows.filter((r) => r.threat).map((r) => r.ip).filter(Boolean))];
  let blockedCount = 0;
  try { blockedCount = (await readBlocklist(env)).length; } catch (e) {}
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
  <p class="sub">Newest ${rows.length} of ${totalLogged} logged entries. Failed attempts highlighted. Flagged IPs marked THREAT.</p>
  <div class="counts">
  <div class="count"><b>${totalLogged}</b><span>total logged</span></div>
  <div class="count"><b>${failsToday}</b><span>fails today (in shown entries)</span></div>
  <div class="count"><b>${flaggedIps.length}</b><span>flagged IPs (in shown entries)</span></div>
  <div class="count"><b>${blockedCount}</b><span>blocked IPs</span></div>
  </div>
  <table><tr><th>time</th><th>ip</th><th>country</th><th>method</th><th>path</th><th>result</th><th>user-agent</th></tr>${trs}</table>
  </body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });
}

export default {
  // Daily exposure check — runs on the cron trigger, never on visitor traffic.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runChatCheck(env));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cf = request.cf || {};
    const ip = request.headers.get('cf-connecting-ip') || '';
    const ua = request.headers.get('user-agent') || '';
    const lang = request.headers.get('accept-language') || '';
    const fingerprint = await sha256Hex(ip + '|' + ua + '|' + lang);
    const now = new Date().toISOString();
    const base = { time: now, ts: Date.now(), ip, country: cf.country || '', asn: cf.asn || 0, colo: cf.colo || '', ua, method: request.method, path: url.pathname + url.search, referer: request.headers.get('referer') || '', lang, fingerprint };
    const log = (extra) => {
      const row = { ...base, event: (extra && extra.result) || '', detail: JSON.stringify(extra || {}) };
      try {
        ctx.waitUntil(dbLog(env, row).catch((e) => {
          // Fail LOUD: a silent log failure hid visitors on 2026-12-04.
          if (env.THREAT_WEBHOOK) return postDiscordAlert(env.THREAT_WEBHOOK, '🔴 LOG WRITE FAILED', [['IP', ip || 'unknown'], ['Path', url.pathname], ['Error', String(e).slice(0, 200)]], 'A visitor log write to D1 failed. Logging may be down — check the damien-logs database.');
        }));
      } catch (e) {}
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
        const bl = await readBlocklist(env);
        if (bl.includes(ip)) {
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
        await dbLog(env, { ...base, event: 'fp', fingerprint: hash, detail: JSON.stringify({
          screen: String((data && data.screen) || ''),
          timezone: String((data && data.timezone) || ''),
          language: String((data && data.language) || ''),
          platform: String((data && data.platform) || ''),
        }) });
      } catch (e) {}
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
              stateGet(env, fpKey),
              ipKey ? stateGet(env, ipKey) : Promise.resolve('seen'),
              failKey ? stateGet(env, failKey) : Promise.resolve(null),
            ]);
            const isNewFp = !fpSeen;
            const isNewIp = !!ipKey && !ipSeen;
            const flaggedFails = parseInt(failCount || '0', 10) || 0;
            await Promise.all([
              statePut(env, fpKey, now, LOG_TTL),
              ipKey ? statePut(env, ipKey, now, LOG_TTL) : Promise.resolve(),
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
            const cur = parseInt((await stateGet(env, 'fail:' + ip)) || '0', 10) || 0;
            fails = cur + 1;
            await statePut(env, 'fail:' + ip, String(fails), FAIL_TTL);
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
