# ADR-001 — Who owns what: storefront, play runtime, control plane

Status: Proposed (needs Brandon + developer sign-off before any integration code)
Date: 2026-11-28
Source: Kodak AIO Architecture Safe Consolidation Decision, 2026-11-28 (the audit doc)

## The rule in one sentence

There is one place money lives — kodak-play — and everything else asks it, never
touches it directly.

## The three owners

### 1. Storefront — `apps/gp-storefront` (kodakgp.com)

Owns: showing products, checkout pages, taking a payment intent from the
customer, showing the customer their order status, and sending small operational
messages (like "your order is confirmed").

Does NOT own: wallets, balances, game results, payouts, or customer logins for
money. It never changes a balance and never reads the play database directly.
When it needs money to move, it sends a signed, versioned request to the play
runtime and waits for the answer.

### 2. Play runtime — `apps/play-runtime` (kodak-play)

The SOLE authority for: wallets, the ledger (the permanent record of every money
move), game fairness and results, settlement (deciding who won and paying out),
payouts, and account identity.

If it is about money, a balance, a bet, a win, or a payout, only the play runtime
decides it, and every decision is written to the ledger as an event that cannot
be changed afterwards.

### 3. Control plane — `apps/hq-control-plane` (kodakhq)

Owns: release paperwork only — checking release manifests (the signed list of
exactly which code is being shipped), health checks, approvals, backup/restore
readiness, and rollback (going back to the last good release).

Does NOT own: balances, logins, settlement, game logic, or any money move.
It can never change money, and it can never approve its own release — a human
approves, and the control plane only records that approval.

## Rules that follow from this

- No shared database between the three. No shared login cookies. No shared
  master keys. Each service has its own secrets, rotated on its own schedule.
- The storefront talks to the play runtime only through versioned contracts
  (see ADR-003). It never imports play database code.
- The control plane only reads signed metadata and health endpoints. It never
  reads application internals.
- The Discord gateway (`apps/discord-gateway`) is a messenger, not an owner:
  it may show approved, redacted updates and take support requests. It may not
  change balances, give credit, ban, or approve payouts.
- Any code that lets an outcome change after a fair result, skips settlement,
  or changes a balance without a ledger event is rejected outright.

## What would break this decision

A shortcut where the storefront writes a balance "just this once", a shared
database "to keep it simple", or the control plane gaining a money button.
If any of those appear in a pull request, the change is blocked.
