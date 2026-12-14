// Gate wrapper for Whales Club: passphrase gate in front of whales-club Worker
// via service binding. Secrets: GATE_PASSPHRASE, GATE_TOKEN.
function getCookie(request, name) {
  const c = request.headers.get('cookie') || '';
  for (const part of c.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}
function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}
function gatePage(wrong) {
  const err = wrong ? '<p class="err">wrong passphrase</p>' : '';
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>murk</title><style>*{box-sizing:border-box}html,body{margin:0;padding:0;min-height:100%;background:#0b0818;color:#f2eefc;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}body{display:flex;align-items:center;justify-content:center;min-height:100vh}.card{width:min(92vw,380px);padding:32px 28px;border:1px solid #2a2145;border-radius:16px;background:#120c26;text-align:center}h1{font-size:20px;margin:0 0 8px}.sub{color:#b7aede;font-size:14px;margin:0 0 20px}.err{color:#ff7a7a;font-size:14px}input{width:100%;padding:12px;border-radius:10px;border:1px solid #2a2145;background:#0b0818;color:#f2eefc;margin-bottom:12px}button{width:100%;padding:12px;border:0;border-radius:10px;background:#6d4bd8;color:#fff;font-weight:600;cursor:pointer}</style></head><body><div class="card"><h1>murk what is your paraphrase?</h1><p class="sub">Enter the passphrase to continue.</p>${err}<form method="POST" action="/gate"><input type="password" name="passphrase" placeholder="paraphrase" autocomplete="off" autofocus required><button type="submit">enter</button></form></div></body></html>`;
  return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const authed = !!env.GATE_TOKEN && getCookie(request, 'rh_gate') === env.GATE_TOKEN;
    if (url.pathname === '/gate') {
      if (request.method === 'GET') return gatePage(false);
      if (request.method === 'POST') {
        let submitted = '';
        try { const fd = await request.formData(); submitted = String(fd.get('passphrase') || ''); } catch (e) {}
        if (env.GATE_PASSPHRASE && timingSafeEqual(submitted, env.GATE_PASSPHRASE)) {
          return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': 'rh_gate=' + env.GATE_TOKEN + '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000', 'cache-control': 'no-store' } });
        }
        return gatePage(true);
      }
    }
    if (!authed) return gatePage(false);
    return env.WHALES.fetch(request);
  },
};
