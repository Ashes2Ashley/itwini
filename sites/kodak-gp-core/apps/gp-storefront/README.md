# gp-storefront

The customer storefront and cashier for kodakgp.com. It shows products, runs checkout pages, takes payment intents, and shows customers their order status. It never owns a wallet, a balance, a game result, or a payout — when money needs to move it asks the play runtime through a versioned contract and waits for the answer. See docs/architecture/ADR-001-authority-boundaries.md.

## Status

Skeleton only (Phase 2). This directory is empty on purpose: real code is
written here only after the authority ADRs are approved and the relevant
release gate is met. No code from quarantined repos is ever copied in;
new code is written clean-room with provenance notes and tests.

## Rules for this directory

- Follow `docs/architecture/ADR-001-authority-boundaries.md` (who owns what).
- Follow `docs/architecture/ADR-004-redaction-secrets.md` (no secrets here).
- TypeScript with erasable syntax only: no enums, no namespaces, no
  parameter properties. Node 24, zero runtime dependencies for core packages.
- Tests run with `node --test` (see `Makefile.additions.txt`).
