import pathlib

HELPERS = """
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
"""

def patch(path):
    code = path.read_text(encoding="utf-8")

    def rep(old, new, count=1):
        nonlocal code
        found = code.count(old)
        assert found == count, f"{path}: expected {count}, found {found}: {old[:90]!r}"
        code = code.replace(old, new)

    rep("function timingSafeEqual(a, b) {", HELPERS + "\nfunction timingSafeEqual(a, b) {")

    rep(
        """    const log = (extra) => {
      try { ctx.waitUntil(env.LOGS.put('log:' + Date.now() + '-' + crypto.randomUUID(), JSON.stringify({ ...base, ...extra }), { expirationTtl: LOG_TTL })); } catch (e) {}
    };""",
        """    const log = (extra) => {
      const row = { ...base, event: (extra && extra.result) || '', detail: JSON.stringify(extra || {}) };
      try {
        ctx.waitUntil(dbLog(env, url.hostname, row).catch((e) => {
          // Fail LOUD: a silent log failure hid visitors on 2026-12-04.
          if (env.THREAT_WEBHOOK) return postDiscordAlert(env.THREAT_WEBHOOK, '🔴 LOG WRITE FAILED — ' + SITE_NAME, [['IP', ip || 'unknown'], ['Host', url.hostname], ['Path', url.pathname], ['Error', String(e).slice(0, 200)]], 'A visitor log write to D1 failed. Logging may be down — check the damien-logs database.');
        }));
      } catch (e) {}
    };""",
    )

    rep(
        "const bl = JSON.parse((await env.LOGS.get('blocklist')) || '[]');\n        if (Array.isArray(bl) && bl.includes(ip)) {",
        "const bl = await readBlocklist(env);\n        if (bl.includes(ip)) {",
    )

    rep(
        """    if (url.pathname === '/fp' && request.method === 'POST') {
      try {
        const data = await request.json();
        const hash = String((data && data.canvasHash) || fingerprint);
        const key = 'fp:' + hash;
        const prev = JSON.parse((await env.LOGS.get(key)) || 'null');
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
        await env.LOGS.put(key, JSON.stringify(rec), { expirationTtl: LOG_TTL });
      } catch (e) {}
      log({ result: 'fp' });
      return new Response(null, { status: 204 });
    }""",
        """    if (url.pathname === '/fp' && request.method === 'POST') {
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
    }""",
    )

    rep("const fpKey = 'seenfp:' + fingerprint;", "const fpKey = 'seenfp:' + SITE_NAME + ':' + fingerprint;")
    rep("const ipKey = ip ? 'seenip:' + ip : null;", "const ipKey = ip ? 'seenip:' + SITE_NAME + ':' + ip : null;")
    rep("env.LOGS.get(fpKey),", "stateGet(env, fpKey),")
    rep("ipKey ? env.LOGS.get(ipKey) : Promise.resolve('seen'),", "ipKey ? stateGet(env, ipKey) : Promise.resolve('seen'),")
    rep("env.LOGS.put(fpKey, now, { expirationTtl: LOG_TTL }),", "statePut(env, fpKey, now, LOG_TTL),")
    rep("ipKey ? env.LOGS.put(ipKey, now, { expirationTtl: LOG_TTL }) : Promise.resolve(),", "ipKey ? statePut(env, ipKey, now, LOG_TTL) : Promise.resolve(),")

    out = path.with_name("worker-d1.js")
    out.write_text(code, encoding="utf-8")
    print(f"patched {path} -> {out} ({len(code)} chars), LOGS.put left: {code.count('LOGS.put')}")
    return out

base = pathlib.Path.home() / "workspace/tracker-deploy"
patch(base / "kodakgp/worker.js")
patch(base / "cloutscape/worker.js")
