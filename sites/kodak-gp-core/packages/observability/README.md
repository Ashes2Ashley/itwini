# observability

Logging helpers every service shares: redaction (removing secrets and private details from logs before they are written), correlation IDs (one ID per story so a request can be traced across services), and metrics helpers. Use this package — do not write your own redaction in each service. See docs/architecture/ADR-004-redaction-secrets.md.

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
