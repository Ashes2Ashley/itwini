# play-runtime — kodak-play: the one place money moves

## What this owns

This is the **sole** wallet / ledger / fairness / settlement authority for
Kodak, per the architecture decision doc. It owns:

- **Accounts** (`accounts.ts`) — account states (active, frozen, closed).
  A balance is **only** the sum of that account's ledger events. There is
  no stored balance number anywhere.
- **Settlement** (`settlement.ts`) — one bet's life: `placed` ->
  `settled` / `rolled_back` / `refunded` / `rejected`. `placed` is the only
  unfinished state; a finished settlement can never move again.
- **Payouts** (`payouts.ts`) — request -> policy checks -> approval by a
  named person -> execution -> settlement event. Policy is all config and
  **defaults to DENY**. Execution goes through a sandbox executor that
  only logs what it would send.
- **Outbox / inbox** (`outbox.ts`) — reliable delivery: record first, mark
  delivered, retry what is left. Incoming messages are de-duplicated by
  idempotency key.
- **Reconciliation** (`reconciliation.ts`) — recompute every balance from
  the ledger and compare with expected. Clean means an empty mismatch list.
- **Config** (`config.ts`) — feature flags, all safe defaults:
  `payoutsEnabled=false`, `killSwitch=false`, `sandboxMode=true`.

## The ordering rule

**Debit before draw.** Money leaves the account first; only then does the
game draw happen. A crash after the debit can be refunded. Winnings can
never be created from nothing.

## What it refuses to do

- No direct balance mutation: every balance change is a ledger event.
- No live payouts: the executor is sandbox-only and `sandboxMode` must stay
  `true` until the release gates + legal/compliance approval are met.
- No floats, no `Math.random`, no secrets, no provider calls, no real
  wallet access, no runtime dependencies.
- It does not own the storefront (kodakgp.com) or release control
  (kodakhq). Those are separate apps with their own boundaries.

## Flipping a flag toward live money

Requires the release gates in `docs/release/RELEASE-GATES.md` **plus**
legal/compliance approval, staging proof, and a tested rollback. Flipping
a flag is a go-live decision, not a try-it-out.

## Staging note

Cross-package imports here use relative paths (`../../../packages/...`)
so `node --test` runs with no build step. In the repo these become the
workspace package names (`@kodak/money`, `@kodak/ledger-events`) once the
monorepo workspaces are wired; the code itself does not change.
