# RuneHall developer packet — 2026-12-06

One sendable packet combining three already-written items so they do not go
to the developer as three separate asks: the isolated staging spec
(2026-12-06), the XSS/header developer brief (2026-12-02), and the open
Intercom + chat-endpoint questions (2026-12-03/04). No secrets, no payloads,
no live testing. Plain language; technical detail is for the developer.

## Answer these five questions first

1. Is rh420's database/wallet backend shared with runehall.com production,
   or fully separate? This decides whether rh420 balances are real-money
   exposure. rh420 is the owner's staging platform with staff accounts, but
   staff accounts with real balances are not an isolated test environment.
2. `GET /api/chat` returns full user records with no login on rh420,
   Lootwave, hub, and the kodakgp relay (45 records at last baseline,
   2026-12-03/04; balance/wallet/order endpoints stayed locked). Can this
   be closed server-side so unauthenticated calls return 401/403 and no
   user records? This needs the account that controls the live zones.
3. Intercom: all three apps boot the messenger with a user hash pulled
   from the profile on a shared app (verified in bundles 2026-12-04).
   Does the server actually fill that hash in, and is identity
   enforcement switched on in the Intercom workspace? If either is no,
   anyone can open the messenger as any user.
4. Who holds staging credentials, where are they stored, and what is the
   reseed/reset procedure and time?
5. Can staging be stood up from the same build/deploy pipeline as
   production, so fixes tested there match what ships?

## Priority 1 — isolated staging (spec of 2026-12-06)

Separate environment, not a rename of rh420:

- Separate database: fresh schema + seed data only. No production dump,
  no copied player rows, no shared tables with runehall.com / rh420 /
  Lootwave.
- Fake money only: seeded RHC/Rune, USD wallet, and poker balances;
  payment, crypto, gift-card, and cashout providers in sandbox/test mode
  or stubbed.
- No production secrets: new APP_KEY, JWT/session secrets, API keys,
  webhook URLs, and mail credentials generated for staging only.
- Locked door: IP allowlist and/or basic-auth/SSO, `noindex`, clearly
  staging hostname, not linked from any public page.
- Test accounts only: Player A, Player B, one mod/staff, one admin.
- One-command reseed/snapshot restore; kill switch; request and
  balance-change logs that fail loudly, not silently.
- Email/SMS/Discord/Intercom in sandbox or disabled.

Acceptance checks, all must pass before any harness-style test:

- [ ] Staging DB points at the staging database; production credentials
      do not work there.
- [ ] A staging balance change does not appear on rh420/runehall, and
      vice versa.
- [ ] Password change invalidates old sessions/tokens; logout does too;
      reset/reseed restores test-account access.
- [ ] Chat markup renders as plain text for the other test player
      (developer writes the test input on staging).
- [ ] Concurrent duplicate swaps credit/debit exactly once; negative and
      over-balance amounts refused with no state change.
- [ ] Bonus/refill double-submit grants exactly once.
- [ ] Registration/login rate-limited; duplicate-account and
      password-reset responses do not reveal whether an account exists.
- [ ] Unauthenticated balance/wallet/order/chat calls return 401/403 and
      no user records.
- [ ] Reseed restores seeded balances, chat, and accounts; staging can
      be taken offline in one step.

Then run the existing 91-path test card
(`~/workspace/urlscanner-run/test-card-91-paths-2026-12-03.md`), Tier 1
money first: every probe refused (401/403/422) with zero state change.

Out of scope: no mutation, registration floods, password changes, or chat
payloads against runehall.com, rh420, Lootwave, hub, or the kodakgp relay.
Those stay read-only/status checks until staging exists.

## Priority 2 — XSS / token / headers (brief of 2026-12-02)

Verified 2026-12-02 ~22:47 UTC: rh420.xyz served HTTP 200 with no
challenge and no Content-Security-Policy; lootwave.com the same with no
X-Frame-Options either; runehall.com sat behind the Cloudflare challenge
with a full CSP. The login token lives in localStorage, where any script
on the page can read it, and the app renders user-typed text (chat,
profiles, bios, avatar images, ops notes). Proven: that exposure chain.
Not proven: that anyone can inject script today — that is only proven on
staging.

1. Give rh420 and Lootwave the same Cloudflare challenge, bot rules, and
   security headers (CSP, X-Frame-Options, X-Content-Type-Options,
   Referrer-Policy, Permissions-Policy) runehall.com already has. Do not
   paste runehall.com's visible CSP onto the app — that is the challenge
   page's CSP and would break the app. Write an app CSP, test in staging,
   ship once the app still loads and plays. Starting point is in the
   original brief (`xss-fix-developer-brief.md`).
2. Move the token out of localStorage into an HttpOnly, Secure, SameSite
   cookie; short expiry; revoke server-side on logout and password
   change; keep the existing 401 behaviour.
3. Escape/sanitise all user-generated text server- and client-side before
   display; never render user text as raw HTML; no `javascript:` links
   from user content. Test with staging accounts only.
4. Also add CSP / X-Frame-Options / HSTS to runehall.kodakgp.com.

Confirm: CSP header present on rh420/Lootwave, token gone from Local
Storage on staging, app still loads/logs in/plays with the new CSP.

## Priority 3 — Klipy client key check (added 2026-12-08)

A 64-character value assigned to a client-side `API_KEY` beside the Klipy
integration is visible in browser code (value withheld here). Browser
visibility is confirmed; whether it is an intended public client key or
grants private/billable privileges is not.

In the Klipy vendor console, confirm: (1) the key type, (2) allowed-origin
restrictions, and (3) quota/billing exposure. Restrict origins and quota
if supported; rotate the key if it grants private or billable privileges.
Do not paste the value into chat, tickets, or public reports.

## Separate, still first overall

KODAK secrets rotation (public `server/.env` exposure, tracker fix #1)
is not part of this packet and stays the top item. Nothing in this packet
should be sent with any .env, token, HAR export, or session value
attached.

## Sources

- `~/workspace/runehall-isolated-staging-spec-2026-12-06.md`
- `~/workspace/goals/runehall-aio-security-summary/files/xss-fix-developer-brief.md`
- `~/workspace/urlscanner-run/runehall-danger-money-admin-chat-aio-2026-12-04.md`
  (fix order: chat closure, developer brief unsent, staging-test money paths)
