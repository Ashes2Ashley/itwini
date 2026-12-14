# Release evidence — what goes in this folder for every release

Date: 2026-11-28
Source: Kodak AIO Architecture Safe Consolidation Decision, 2026-11-28

Nothing is deployed from this repo without a release evidence bundle.
One folder per release, named after the release ID (for example
`release-evidence/2026-11-28-001/`). A release with an empty or
zero-SHA manifest is never deployable.

## What every bundle must contain

1. **Signed release manifest** — the exact SHAs for the storefront, the play
   runtime, HQ, the schema version, the contract version, the migration
   plan, and the artifact digests. Every SHA must exist, be reviewed, and
   match the built artifacts. The manifest is validated against
   `packages/contracts/release-manifest.schema.json`.
2. **Test output** — the full run, saved as a file, not a screenshot:
   typecheck, unit and property tests, contract tests, and the money and
   fairness suites. All green. The known money state-machine failure
   (`isTerminalStatus("rejected")`) is a release blocker until it is fixed
   and green — no ignored, flaky, or pre-existing financial failures.
3. **Approvals** — who approved the release, when, and in what role
   (application, security, compliance, operations). HQ records approvals;
   it never approves its own release.
4. **Compatibility check** — proof the storefront and play runtime agree on
   the contract version, schema version, and release ID.
5. **Rollback plan** — the exact previous manifest to roll back to, and
   proof the rollback was rehearsed. Schema changes roll back only through
   a tested forward-compatible procedure — never by dropping the database.
6. **Backup evidence** — proof a backup was taken before the release, that
   it is encrypted, and that it was read back successfully (without
   exposing any secrets in the evidence).
7. **Staging smoke-test results** — ledger, fairness, payout, webhook, and
   reconciliation checks run on the real Cloudflare/Ubuntu/tunnel staging
   topology, using sandbox balances. Include duplicate-callback and
   network-failure cases.
8. **Security scan results** — secret scan, dependency/SBOM/license scan,
   SAST, and container/config checks, all passing.
9. **Public-copy check** — `make public-copy-check` output for the
   customer-facing routes.

## What never goes in a bundle

- Secrets of any kind (tokens, passwords, tunnel credentials, signing keys).
- Customer data or private account details.
- Screenshots as a substitute for saved test or scan output.

## Retention

Keep every bundle. A release that cannot show its bundle is treated as
never having been approved, and its rollback target is the last release
that can show one.
