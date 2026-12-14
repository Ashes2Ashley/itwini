// apps/hq-control-plane — entry point.
//
// HQ is a release/control plane only: it validates release manifests, records
// approvals, produces rollback plans, and verifies health/release identity.
// It never owns balances, authentication, settlement, game logic, or any
// financial mutation. There is deliberately no server, no database, and no
// write path to any app here — this module only re-exports the checkers so
// a caller can use them.

export { validateReleaseManifest, recordApproval, planRollback } from "./manifests.ts";
export type {
  ApprovalDecision,
  ApprovalEntry,
  RollbackPlan,
  RollbackStep,
} from "./manifests.ts";
export { verifyRelease, verifyAllHealth } from "./health.ts";
export type {
  SignedMetadata,
  HealthCheck,
  HealthFetcher,
  ExpectedRelease,
} from "./health.ts";
