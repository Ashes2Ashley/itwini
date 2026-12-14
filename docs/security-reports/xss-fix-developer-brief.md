# XSS fix — developer brief (RuneHall / rh420 / Lootwave)

Prepared 2026-12-02 evening, after Brandon picked XSS as the priority ("XSS for the win").
Plain language, defensive only. No payloads, no exploit code. All testing in staging only, never live.

## What was verified tonight (2026-12-02 ~22:47 UTC, curl -I)

- `https://rh420.xyz/` — HTTP 200, no challenge, **no Content-Security-Policy header**.
  Only header of note: `X-Frame-Options: SAMEORIGIN`.
- `https://lootwave.com/` — HTTP 200, no challenge, **no Content-Security-Policy header
  and no X-Frame-Options at all** — weakest headers in the estate.
- `https://runehall.com/` — HTTP 403 behind the Cloudflare challenge, with a full
  Content-Security-Policy. The hardened setup already exists; rh420 and Lootwave just
  don't have it.

## The chain, in plain language

1. rh420 and Lootwave serve the app with no CSP — nothing stops a script running on the page.
2. The login token (`nexus-token`) lives in the browser's localStorage, where any script
   on the page can read it.
3. The app renders user-typed text (chat, profiles, bios, avatar images, ops notes).

So one injected script on rh420 can read the token and act as that player. That is an
account-takeover chain, not just a popup. Proven: the exposure. Not proven: that anyone
can inject script today — that only gets proven with controlled tests in staging.

## Fix 1 — Cloudflare: give rh420 and Lootwave the same front door as runehall.com

- Turn on the same Cloudflare challenge and bot rules on the rh420.xyz and lootwave.com
  zones that runehall.com already has.
- Add the same security headers runehall.com has: CSP, X-Frame-Options, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy.
- Note for the developer: the CSP visible on runehall.com right now is the Cloudflare
  challenge page's CSP, not the app's. Do not paste it onto the app as-is — it would break
  the app. Write an app CSP for rh420 (starting point below), apply it in staging first,
  and only ship it once the app still loads and plays.

Starting-point app CSP to test in staging (adjust to what the app actually loads):

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://api.rh420.xyz wss://ws.rh420.xyz; frame-ancestors 'self'; base-uri 'self'; form-action 'self'
```

## Fix 2 — Move the token out of localStorage

- Stop storing `nexus-token` in localStorage. Issue it as an HttpOnly, Secure, SameSite
  cookie instead, so page scripts cannot read it.
- Short expiry, and revoke it server-side on logout and on password change.
- Keep the 401 behaviour: a bad/expired token logs the player out, as the app already does.
- This is the fix that breaks the takeover chain even if a script ever gets in.

## Fix 3 — Clean up user-typed text

- Escape / sanitise all user-generated text server-side and client-side before it is shown:
  chat messages, profile/bio, avatar SVG uploads, ops notes.
- Never render user text as raw HTML. No `javascript:` links from user content.
- Test with staging accounts only.

## Also in scope

- `runehall.kodakgp.com` (the Worker page) also has no CSP / X-Frame-Options / HSTS.
  Add the same headers there.
- `api.rh420.xyz` has no CSP either; the challenge in front of it (Fix 1) is the root fix.

## How to confirm it worked

1. `curl -I https://rh420.xyz/` and `https://lootwave.com/` — a Content-Security-Policy
   header is now present, and the challenge appears as on runehall.com.
2. Log in on staging, open browser dev tools → Application → Local Storage — `nexus-token`
   is gone; the token is only in a cookie.
3. App still loads, logs in, and plays in staging with the new CSP.

## What this is not

- This does not cover the KODAK secrets rotation (tracker fix #1, still first overall) —
  that is separate and still the top item.
- No live testing, no payloads. If an injection point is suspected, prove it on staging
  with a staging account only.

Sources: master AIO `~/workspace/your_files/runehall-rh420-aio-everything.md`
(xc-004, rt-03, rt-17; header posture §807); live header check 2026-12-02 ~22:47 UTC.
