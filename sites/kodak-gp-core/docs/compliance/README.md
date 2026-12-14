# Compliance — the 14 deployment gates

Date: 2026-11-28
Source: Kodak AIO Architecture Safe Consolidation Decision, 2026-11-28

This is a checklist, not legal advice. Every gate needs a named owner and a
sign-off before production. "Owner: TBD" means nobody has been assigned yet
— a gate with no owner is not passed.

A release is deployable only when all 14 gates pass and the release evidence
bundle exists (see `audits/release-evidence/README.md`).

## The gates

- [ ] **1. Legal/compliance gate** — licensing, payment processor,
      jurisdiction, age/identity, AML/KYC where applicable, retention,
      consumer disclosures, responsible play, RWT/platform policy, brand,
      and third-party asset decisions are documented and approved.
      Owner: TBD (qualified counsel / compliance owner).
- [ ] **2. Repository/provenance gate** — every production file has an
      approved origin, license, NOTICE obligations, SBOM entry, and no
      unreviewed copied code or assets. Owner: TBD.
- [ ] **3. Credential gate** — all repository/history secrets are rotated or
      proven inert; no tracked environment files, default passwords, root
      services, shared master keys, or long-lived broad tokens remain.
      Owner: TBD.
- [ ] **4. Architecture gate** — storefront, play authority, and HQ/control
      plane boundaries are enforced; no shared database, shared auth
      cookies, or runtime import from quarantined repositories. Owner: TBD.
- [ ] **5. Ledger gate** — whole-number arithmetic, atomic debit/credit,
      idempotency, immutable audit records, reconciliation, refunds, and
      concurrency behaviour pass deterministic and property tests.
      Owner: TBD.
- [ ] **6. Fairness gate** — approved cryptographic randomness and
      commit/reveal proofs are independently tested; all reachable routes
      use the same server-authoritative path; no outcome-rigging or
      operator override exists. Owner: TBD.
- [ ] **7. Webhook/API gate** — every callback is authenticated,
      replay-protected, schema-validated, rate-limited, idempotent,
      redacted, and covered by negative tests. Owner: TBD.
- [ ] **8. Money test gate** — all tests pass, including the current
      money-state failure (`isTerminalStatus("rejected")`); no ignored,
      flaky, or pre-existing financial failures. Owner: TBD.
- [ ] **9. Security gate** — threat model, SAST, dependency scan, secret
      scan, SBOM, access-control review, privacy review, and
      penetration/integration testing are complete. Owner: TBD.
- [ ] **10. Operational gate** — staging on the actual Cloudflare/Ubuntu/
      tunnel topology passes; health checks verify release/schema identity;
      dashboards, alerts, runbooks, on-call ownership, and incident drills
      exist. Owner: TBD.
- [ ] **11. Backup/recovery gate** — encrypted backups, key separation,
      restore rehearsal, reconciliation after restore, and rollback
      evidence are complete. Owner: TBD.
- [ ] **12. Release gate** — signed manifest uses real immutable SHAs/
      digests, protected approvals, compatibility versions, and a tested
      rollback plan. Owner: TBD.
- [ ] **13. Abuse gate** — rate limits, fraud controls, self-exclusion/
      age/geo policy where required, bot/Discord least privilege, and
      operator dual control are verified. Owner: TBD.
- [ ] **14. Change gate** — any change to wallet, payout, fairness, auth,
      provider adapters, or admin actions requires elevated review and a
      new release evidence bundle. Owner: TBD.

## What this folder does not do

- It does not give legal advice and does not decide whether the platform
  may operate in any place, for any age group, or with any payment method.
  Those decisions belong to qualified counsel and the compliance owner,
  and they are recorded here once made — never assumed.
- Storefront terms, privacy, responsible-play, payment, RWT,
  age/jurisdiction, retention, and incident disclosures must be reviewed
  and rewritten with qualified counsel/compliance owners. Do not reuse
  unreviewed OSRS RWT or casino claims.
