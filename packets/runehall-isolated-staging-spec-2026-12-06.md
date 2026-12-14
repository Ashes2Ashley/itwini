# RuneHall isolated staging — developer spec

**Date:** 2026-12-06
**Purpose:** a test copy where money, session, and chat-safety checks can run without touching staff, real balances, or production data. rh420 stays as-is; this is a separate environment, not a rename of rh420.

## Non-negotiables

1. **Separate database.** Fresh schema + seed data only. No production dump, no copied player rows, no shared tables with runehall.com / rh420 / Lootwave.
2. **Fake money only.** Seeded test balances in every currency (RHC/Rune, USD wallet, poker chips). Payment, crypto, gift-card, and cashout providers in sandbox/test mode or stubbed — no real funds can move in or out.
3. **No production secrets.** New APP_KEY, JWT/session secrets, API keys, webhook URLs, and mail credentials generated for staging only. Nothing copied from production `.env`.
4. **Locked door.** IP allowlist and/or basic-auth/SSO in front of the whole staging host, `noindex`, and a hostname that is clearly staging. Not linked from any public page.
5. **Test accounts only.** Seeded accounts: Player A, Player B, one mod/staff, one admin. Known test passwords held by the developer; no real person's email or password.
6. **Reset button.** One-command reseed/snapshot restore so any test that mutates balances, passwords, or chat can be wiped back to a known state.
7. **Kill switch + logs.** Developer can take staging offline instantly; request and balance-change logs retained for review. Log writes must fail loudly, not silently.
8. **Outbound safety.** Email/SMS/Discord/Intercom in sandbox or disabled, so tests never message real people.

## Acceptance checks (all must pass before any harness-style test)

- [ ] Staging DB connection string points at the staging database; production credentials do not work there.
- [ ] A balance change on staging does not appear on rh420/runehall, and vice versa.
- [ ] Test-account password change + reset/reseed restores access; old sessions/tokens are invalidated on password change and on logout.
- [ ] Chat test message containing markup renders as plain text for Player B (no script execution, no HTML injection) — developer writes the test input on staging.
- [ ] Swap/exchange: concurrent duplicate requests credit/debit exactly once (balance locking + idempotency verified); negative and over-balance amounts refused with no state change.
- [ ] Bonus/refill claim: double-submit grants exactly once.
- [ ] Registration and login are rate-limited; duplicate-account and password-reset responses do not reveal whether an account exists.
- [ ] Unauthenticated calls to balance/wallet/order/chat user-data endpoints return 401/403 and no user records.
- [ ] Reseed restores seeded balances, chat, and accounts; staging can be taken offline in one step.

## Then run the existing test card

`~/workspace/urlscanner-run/test-card-91-paths-2026-12-03.md` — 91 paths, Tier 1 money first, every probe must be refused (401/403/422) with zero state change. A probe that succeeds is the finding: record it, stop, fix, retest on staging.

## Questions for the developer

1. Is rh420's database/wallet backend shared with runehall.com production, or fully separate? (Determines whether rh420 balances are real-money exposure.)
2. Who holds staging credentials, and where are they stored?
3. What is the reseed/reset procedure, and how long does it take?
4. Can staging be stood up from the same build/deploy pipeline as production, so fixes tested there match what ships?

## Out of scope

No testing against runehall.com, rh420, Lootwave, hub, or the kodakgp relay with mutation, registration floods, password changes, or chat payloads. Those stay read-only/status checks only until this staging copy exists.
