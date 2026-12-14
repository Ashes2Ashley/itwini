// apps/hq-control-plane — release manifests, approvals, and rollback PLANS.
//
// Plain English: HQ is a control plane, not an app runtime. It checks release
// manifests, records who approved what, and writes down rollback plans.
// It NEVER applies a rollback, never changes app state, and never touches
// balances, auth, or settlement. A plan is a document a human (or a separate,
// approved deployment step) follows — HQ itself does nothing to the live system.
//
// The manifest rules live in exactly one place:
// packages/release-manifest/src/validate.ts. This file imports that validator
// instead of copying it, so the rule can never drift between two copies.

import {
  validateManifest,
  type ManifestValidation,
} from "../../../packages/release-manifest/src/validate.ts";
import type { ReleaseManifest } from "../../../packages/release-manifest/src/manifest.ts";

export type ApprovalDecision = "approved" | "rejected";

export type ApprovalEntry = {
  approver: string;
  decision: ApprovalDecision;
  timestamp: string;
  manifestReleaseId: string;
  note?: string;
};

export type RollbackStep = {
  order: number;
  action: string;
  verify: string;
};

export type RollbackPlan = {
  planForReleaseId: string;
  previousReleaseId: string;
  createdAt: string;
  steps: RollbackStep[];
  /** A plan is a document. It is never executed by this package. */
  executedBy: "human-operator-following-this-plan";
};

/** Validate a manifest using the shared release-manifest validator. */
export function validateReleaseManifest(value: unknown): ManifestValidation {
  return validateManifest(value);
}

/**
 * Record an approval decision. This only creates a record object — it does
 * not approve anything in a live system, change a release, or deploy code.
 * `manifest` must be a valid manifest whose releaseId matches the approval.
 */
export function recordApproval(
  manifest: ReleaseManifest,
  approver: string,
  decision: ApprovalDecision,
  note?: string,
): ApprovalEntry {
  const check = validateManifest(manifest);
  if (!check.valid) {
    throw new Error(`cannot record approval: manifest is invalid: ${check.errors.join("; ")}`);
  }
  if (approver.trim().length === 0) {
    throw new Error("cannot record approval: approver must not be empty");
  }
  const entry: ApprovalEntry = {
    approver: approver.trim(),
    decision,
    manifestReleaseId: manifest.releaseId,
    timestamp: new Date().toISOString(),
  };
  if (note !== undefined) entry.note = note;
  return entry;
}

/**
 * Produce a rollback PLAN for going back from `current` to `previous`.
 * The plan is a list of steps for a human operator. This function performs
 * no rollback, touches no live system, and returns no handle that could
 * apply one. See docs/runbooks/rollback.md for the procedure around it.
 */
export function planRollback(
  current: ReleaseManifest,
  previous: ReleaseManifest,
): RollbackPlan {
  const currentCheck = validateManifest(current);
  if (!currentCheck.valid) {
    throw new Error(`cannot plan rollback: current manifest is invalid: ${currentCheck.errors.join("; ")}`);
  }
  const previousCheck = validateManifest(previous);
  if (!previousCheck.valid) {
    throw new Error(`cannot plan rollback: previous manifest is invalid: ${previousCheck.errors.join("; ")}`);
  }
  if (current.releaseId === previous.releaseId) {
    throw new Error("cannot plan rollback: current and previous releases are the same");
  }
  return {
    createdAt: new Date().toISOString(),
    executedBy: "human-operator-following-this-plan",
    planForReleaseId: current.releaseId,
    previousReleaseId: previous.releaseId,
    steps: [
      {
        action: `Stop new traffic to release ${current.releaseId} (enable the kill switch for new deposits, plays, and payout requests).`,
        order: 1,
        verify: "Confirm no new deposits, plays, or payout requests are being accepted.",
      },
      {
        action: `Redeploy the storefront and play runtime from the previous manifest ${previous.releaseId}, as a matched set.`,
        order: 2,
        verify: "Confirm the live release ID and contract version match the previous manifest.",
      },
      {
        action: "Run the ledger, fairness, payout, and reconciliation smoke tests with sandbox balances.",
        order: 3,
        verify: "All smoke tests pass; ledger and reconciliation show no mismatch.",
      },
      {
        action: "Re-enable traffic gradually, watching health, ledger lag, and payout queue.",
        order: 4,
        verify: "Public health checks pass for kodakgp.com and play.kodakgp.com.",
      },
      {
        action: "Record the rollback, who decided it, and the evidence in HQ.",
        order: 5,
        verify: "The rollback record exists in HQ with approver, time, and both release IDs.",
      },
    ],
  };
}
