# gp-order-edge

Thin order intake at the edge for the storefront. It takes a catalog item, a quoted price, a customer reference, and an idempotency key, and returns an order ID and expiry. It never credits a wallet and never changes a balance. See docs/architecture/ADR-003-contract-versioning-idempotency.md.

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
