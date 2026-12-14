# Repo rules — Phase 0 freeze and contain

Date: 2026-11-28
Source: Kodak AIO Architecture Safe Consolidation Decision, 2026-11-28 (Phase 0)

Plain-English version of the Phase 0 rules. The full legal and compliance
decisions are not made here — this file is the freeze, not the approval.

## The freeze

- **No direct merges from the audit set.** No code from any of the 16 repos
  in `audits/source-inventory.json` is merged into this repo, copied in, or
  made a dependency — not even "just a small file". The only way code moves
  in is a reviewed clean-room port, recorded in `docs/provenance/`.
- **Quarantine stays in place.** Every non-core repo stays quarantined until
  its disposition in the inventory changes by a recorded decision.
- **No deployments from unreviewed code.** Nothing ships to staging or
  production from this skeleton until the release gates pass (see
  `docs/compliance/README.md`).
- **Rotate exposed credentials.** Every key, token, webhook URL, tunnel
  credential, database password, bot token, OAuth secret, and service key
  that may have been exposed is rotated or proven inert before any release.
  See ADR-004 for how secrets are handled.

## Protected branches

- `main` is protected: no direct pushes, no force-pushes, no deleting the
  branch. Every change arrives as a pull request.
- Required checks on `main`: `make check` (JSON check, secret check,
  prohibited-patterns check), typecheck, unit tests, and the public-copy
  check for customer-facing output.
- A pull request that touches money, auth, fairness, payouts, webhooks, or
  deployment needs an elevated review (see CODEOWNERS) and cannot be
  merged by its own author. See `.github/CODEOWNERS`.
- Release branches follow the same rules. No "quick fix straight to main".

## Required reviews for sensitive changes

These paths always need review from the owner listed in CODEOWNERS, plus a
second reviewer who did not write the change:

- `packages/money/` — money maths, currency rules, rounding
- `packages/ledger-events/` — event names, ledger fields
- `packages/fairness-core/` — randomness, commit/reveal, proofs
- `apps/play-runtime/` — wallet, ledger, settlement, payouts
- `services/play-settlement/` and `services/payout-workflow/`
- `packages/release-manifest/` and `sources/LOCK.json` — release identity
- `apps/discord-gateway/` — anything the bot can do
- `deploy/` and `.github/` — deployment, tunnel, CI, branch rules
- Anything touching webhooks, callbacks, or provider adapters

## What is automatically rejected

See `audits/prohibited-patterns.md` and `scripts/prohibited-patterns.py`.
In short: outcome-changing code, weak randomness for game results,
client-trusted betting, direct balance edits, tracked environment files,
default credentials, root-run services, dynamic plugin loading, arbitrary
outbound URLs, disabled TLS checks, wide-open production CORS, and
destructive reset scripts.

## What happens when a rule is broken

1. The change is blocked (CI fails, or the reviewer requests changes).
2. If a secret leaked, rotate it first, then remove the copy (ADR-004).
3. The incident is written up in `docs/runbooks/` so it does not repeat.

## What this file does not decide

- Whether any source repo's code may be reused (that needs a license and
  provenance decision per repo — see `docs/provenance/README.md`).
- Whether the platform may operate in any jurisdiction, or any
  age/KYC/AML/payment question (those are the legal/compliance gate,
  owned by qualified counsel — see `docs/compliance/README.md`).
- Any production launch date. Launch needs all 14 gates green and a
  signed release evidence bundle (see `audits/release-evidence/README.md`).
