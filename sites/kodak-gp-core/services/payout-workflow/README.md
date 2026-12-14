# payout-workflow

The play-owned payout flow, gated by policy, identity, and risk checks. A payout moves through three steps — Requested, then Approved, then Executed (or Failed) — and skipping a step is not allowed. The storefront can ask for a payout; only this workflow can send one. See docs/architecture/ADR-002-financial-event-vocabulary.md.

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
