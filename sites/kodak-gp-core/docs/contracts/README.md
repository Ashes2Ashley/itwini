# Contracts

This folder holds the rules for how services talk to each other — the
contract versions, compatibility rules, and migration rules.

## What lives here

- **Contract versions** — each contract has a version (`v1`, `v2`, …) that
  travels in every request (see `docs/architecture/ADR-003`).
- **Compatibility rules** — a new version must not silently change what an
  old version meant. Old versions keep working until they are formally
  retired, with a retirement date announced in advance.
- **Migration rules** — how a service moves from one contract version to
  the next, and how the control plane checks that the storefront and the
  play runtime agree on the version before a release goes live. A mismatch
  fails the health check.

## The contracts themselves

The versioned schemas live in `packages/contracts/` in the repo root
(for example `release-manifest.schema.json`). This docs folder is the
human-readable rules; the schemas are the machine-readable truth. If the
two disagree, stop and fix the disagreement before shipping anything.

## The narrow storefront-to-play contracts

Only these calls exist between the storefront and the play runtime:

- `CreateOrderIntent` — order ID and expiry; never credits a wallet.
- `RecordPaymentObservation` — a verified provider observation, never a
  raw claim from the customer's browser.
- `GetOrderStatus` — redacted state, safe to show the customer.
- `RequestPayout` — creates a play-owned payout request; never sends funds.
- `Release` / fulfill — only play-owned settlement completes a transfer,
  exactly once, with an audit event.

See `docs/architecture/ADR-003-contract-versioning-idempotency.md` for the
full envelope (service identity, request ID, idempotency key, timestamp,
contract version, least-privilege scope).
