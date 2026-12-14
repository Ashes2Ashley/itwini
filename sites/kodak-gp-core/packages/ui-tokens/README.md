# ui-tokens

Visual tokens (colours, spacing, type) synced from packages/design-tokens/tokens.json, which stays the one source of truth. This package holds the synced bridge (for example CSS/Tailwind values) and a note of where each value came from and when it was last synced. Never edit the synced copy by hand and never let the two drift. See docs/architecture/LAYOUT-MAP.md.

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
