# Layout map — the audit doc's layout vs the repo that already exists

Date: 2026-11-28
Source: Kodak AIO Architecture Safe Consolidation Decision, 2026-11-28

## The conflict, stated plainly

The audit doc proposes a fresh layout with new directory names. The repo
(`Ashes2Ashley/kodak-aio`, branch `main`, commit `eec298c`) already has
directories with similar-sounding names that mean something different.
They are not the same thing, and they must not be merged.

## The rule

- **New clean-room code lives in the doc-named directories** listed below.
- **Existing directories are left untouched.** They are staging areas for
  validated source imports, and nothing in this skeleton changes them.
- **No parallel `infra/` tree is created.** The doc's `infra/` slots are
  implemented inside the existing `deploy/` tree (see the mapping table).
  Two deployment trees would drift apart and confuse every future change.

## Existing repo directories (do not touch, do not rename)

| Existing directory | What it is |
|---|---|
| `apps/kodakgp` | Reserved placeholder for a validated storefront source import. README only. |
| `apps/kodak-play` | Reserved placeholder for a validated play runtime source import. README only. |
| `apps/kodakhq` | Reserved placeholder for a validated control-plane source import. README only. |
| `apps/kodak-discord-bot` | Reserved placeholder for a validated bot source import. README only. |
| `packages/contracts` | Versioned contracts (already holds `release-manifest.schema.json`). |
| `packages/design-tokens` | The canonical visual tokens (`tokens.json`). |
| `deploy/cloudflare` | Cloudflare Pages/Workers deployment, including the preview worker. |
| `deploy/ubuntu` | Ubuntu deployment (`deploy.sh` is preflight checks only). |
| `deploy/wsl2` | WSL2 operations notes. |
| `sources/LOCK.json` | Pins the 7 candidate source repos to exact SHAs. |
| `scripts/audit-public-copy.py` | The public-copy quality scanner. |

## New doc-layout directories (this skeleton creates these)

| New directory | Purpose (one line) |
|---|---|
| `apps/gp-storefront` | Customer storefront and cashier (new clean-room code). |
| `apps/play-runtime` | Wallet, ledger, fairness, settlement (new clean-room code). |
| `apps/hq-control-plane` | Release manifests, health, approvals, rollback (new code). |
| `apps/discord-gateway` | Least-privilege Discord adapter (new code). |
| `packages/money` | Whole-number money, currency rules, rounding. |
| `packages/ledger-events` | Event names, idempotency, correlation, audit fields. |
| `packages/fairness-core` | Approved commit/reveal and proof checking. |
| `packages/release-manifest` | Manifest and SHA/schema/config validation. |
| `packages/observability` | Redaction, correlation IDs, metrics helpers. |
| `packages/ui-tokens` | Visual tokens, synced from `packages/design-tokens` (see below). |
| `services/gp-order-edge` | Thin order intake at the edge; never changes a balance. |
| `services/play-settlement` | Play-owned settlement modules. |
| `services/payout-workflow` | Play-owned, policy-gated, do-it-once payout flow. |
| `services/catalog-sync` | Catalog metadata sync only; no wallet or settlement. |

## The `packages/ui-tokens` rule

`packages/ui-tokens` **syncs from** `packages/design-tokens/tokens.json` — it
does not duplicate it. `packages/design-tokens/tokens.json` stays the one
source of truth for visual values. `packages/ui-tokens` holds the generated
or synced bridge (for example CSS/Tailwind values) plus a note saying where
each value came from and when it was last synced. If a token changes, update
`packages/design-tokens/tokens.json` first, then re-sync — never edit the
synced copy by hand and never let the two drift.

## The `infra/` mapping (doc slots → existing `deploy/` homes)

| Audit doc slot | Implementation home in this repo |
|---|---|
| `infra/cloudflare` | `deploy/cloudflare` |
| `infra/ubuntu-tunnel` | `deploy/ubuntu` |
| `infra/github` | `.github/` (workflows, CODEOWNERS, branch rules) |
| `infra/backups` | `deploy/ubuntu` (backup policy) + `docs/runbooks/` (restore procedure) |

Do not create an `infra/` directory. If a future change needs a new
deployment home, it goes under `deploy/` and this map is updated in the
same change.

## The `packages/contracts` note

The doc's layout lists `packages/contracts` for versioned schemas. That
directory already exists in the repo, so it is **not** recreated here.
New contract work goes into the existing `packages/contracts`, and the new
`packages/release-manifest` package validates manifests against the schema
that already lives there.

## How to tell the two sets apart

- `apps/kodakgp` (old, staging) vs `apps/gp-storefront` (new, clean-room).
  Same idea, different directory, different rules: nothing is ever copied
  from the old one into the new one without a reviewed port decision
  recorded in `docs/provenance/`.
- `apps/kodak-play` (old, staging) vs `apps/play-runtime` (new, clean-room).
- `apps/kodakhq` (old, staging) vs `apps/hq-control-plane` (new, clean-room).
- `apps/kodak-discord-bot` (old, staging) vs `apps/discord-gateway`
  (new, clean-room).
