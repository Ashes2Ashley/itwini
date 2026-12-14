# Runbook: rollback coordination

Plain English: a rollback means going back to the last release that worked.
This file says who decides, in what order, how to check it worked, and when
to stop and ask for help instead of pushing on.

## Who decides

- **Brandon** (the owner) decides a rollback, or a named operator he has
  put in charge for that release. Nobody else decides alone.
- The decision is recorded in HQ before the rollback starts: who decided,
  when, why, the release being left, and the release being returned to.
- If Brandon cannot be reached and the system is losing money, corrupting
  the ledger, or failing fairness checks, the on-call operator stops new
  traffic first (kill switch, step 1 below) and then reaches Brandon —
  stopping new harm never waits for permission.

## When to roll back

Roll back when any of these happen:

- The ledger does not reconcile, or a payout/settlement looks wrong.
- A fairness proof fails.
- Health checks fail, or the live release does not match the manifest.
- A secret is exposed.
- A new release breaks checkout, login, or order status for customers.

Do not roll back for a cosmetic problem, a slow page, or a single customer
complaint — fix those forward instead.

## The order (do not skip steps)

1. **Stop new harm.** Enable the kill switch: no new deposits, no new
   plays, no new payout requests. Existing in-flight work is allowed to
   finish or is cancelled safely by play — never by deleting records.
2. **Pick the previous release.** The previous release is the one named in
   the current manifest's `rollbackManifest` field. If that field is empty,
   stop and ask Brandon — do not guess a previous release.
3. **Check the previous manifest.** It must validate (real SHAs, never
   zero SHAs) and its code must still exist. If it does not validate, stop
   and ask Brandon.
4. **Redeploy as a matched set.** Storefront and play runtime go back
   together, from the previous manifest. Never roll back one without the
   other — a mismatched pair is how money bugs happen.
5. **Do not roll back the database by restoring an old copy.** Schema
   changes go forward through a tested forward-compatible procedure only.
   Never restore a financial database casually, and never use a destructive
   reset (such as dropping the schema) as a rollback step. If the database
   itself is the problem, stop and get Brandon and the developer together.
6. **Run the smoke tests.** Ledger, fairness, payout, and reconciliation
   tests, with sandbox balances only. All must pass.
7. **Verify health.** Public health for kodakgp.com and play.kodakgp.com
   must show the previous release ID, schema version, and contract version,
   matching the previous manifest exactly.
8. **Re-open traffic gradually.** A little at a time, watching health,
   ledger lag, the payout queue, and error rates.
9. **Record it.** In HQ: who decided, when, both release IDs, the reason,
   the smoke-test results, and when traffic was re-opened.

HQ produces the rollback *plan* (`planRollback` in
`apps/hq-control-plane/src/manifests.ts`). HQ never applies a rollback
itself — a human operator follows the plan.

## How to verify at each step

| Step | Check | Good sign |
| --- | --- | --- |
| 1 — Kill switch | Try a test deposit/play | It is refused, cleanly |
| 4 — Redeploy | `curl` the public health pages | Release ID matches the previous manifest |
| 6 — Smoke tests | Test run output | All green, no skipped money tests |
| 7 — Health | HQ health verification | Release, schema, contract, and SHA all match |
| 8 — Re-open | Dashboards for 15 minutes | No ledger mismatch, no payout queue growth |

## When to stop

Stop the rollback and get help (Brandon + developer) if:

- The previous manifest does not validate or its code is missing.
- The smoke tests fail after the rollback.
- The ledger still does not reconcile after the rollback.
- The database needs restoring — that is a separate, careful procedure,
  not part of a rollback.
- You are unsure which release is the "previous" one.

Stopping is not failing. A stopped rollback with traffic still paused is
far safer than a guessed rollback that makes the ledger worse.
