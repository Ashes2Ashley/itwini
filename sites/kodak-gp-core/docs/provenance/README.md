# Provenance — where every piece of code came from

This folder records the origin of everything in the repo, so nobody ever has
to guess whether a file was written here, ported from somewhere, or copied.

## The rule

Every production file has an approved origin, a license, NOTICE obligations
where they apply, and an SBOM entry. No unreviewed copied code or assets.

## What lives here

- **Port decisions** — one short record per ported concept: what was ported,
  from which repo and commit, what was reimplemented (never copied), who
  reviewed it, and the tests that cover it. Porting means reimplementation
  into a new package with provenance notes and tests — it does not mean
  copying files or merging histories.
- **License decisions** — the license status of each source repo (see
  `audits/source-inventory.json`), and the decision for anything reused:
  Apache-2.0 NOTICE obligations kept, GPL-3.0 kept out of the proprietary
  lane without legal approval, GSAP commercial rights verified before
  redistribution.
- **Source inventory** — `audits/source-inventory.json` is the master list
  of all 16 repos in the audit set, with live HEAD SHAs and license status
  as fetched on 2026-11-28. `sources/LOCK.json` in the repo root pins the
  7 candidate repos to exact SHAs.

## Concepts approved for porting (from the audit doc)

Only newly implemented, independently reviewed concepts — never files:

- From kodakhq: manifest validation, immutable SHA pinning, release
  identity checks, health probes, compatibility metadata, recovery
  checklist structure.
- From kodak-play: server-authoritative fairness architecture, commit/reveal
  verification, whole-number arithmetic, debit-before-draw ordering,
  idempotent transaction keys, stale-round refunds, ledger-tape concepts —
  after an independent threat model and new tests.
- From kodakgp: storefront information architecture, accessible responsive
  interaction patterns, non-operational design tokens, redacted
  order/release test ideas.
- From the bot reference: confirmation UX, least-privilege command routing,
  HMAC event envelopes, replay windows, idempotency keys, audit-message
  formatting.
- From the aggregator reference: adapter interfaces and catalog
  synchronization only, with signed/authenticated callbacks and no live
  wallet access until separately approved.

## What is never recorded here as "ported"

Anything from a prohibited repo (KODAK, Kodakin, Kodakxcheck,
kodak-runelite, juwa), and any outcome-rigging, provider-interception,
RTP/house-edge manipulation, weak randomness, client-trusted betting
control, or credential-risk code. Those are rejected, not ported.
