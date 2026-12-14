// index.ts — the public front door of @kodak/fairness-core.
//
// Everything other packages need from fairness lives behind this file.
// Import from "@kodak/fairness-core" (or from this index), never by
// reaching into internal files.
//
// This package proves fairness. It never settles money and never
// touches a balance.

export {
  commitSeed,
  createEpoch,
  createSeedStore,
  generateServerSeed,
  rotateEpoch,
  verifyCommit,
} from "./commitReveal.ts";
export type { SeedEpoch, SeedStore } from "./commitReveal.ts";

export {
  bytesToIntRange,
  calculatePayout,
  deriveCrashPoint,
  deriveDiceRoll,
  deriveLimboResult,
  DOMAINS,
  hmacForRound,
} from "./outcomes.ts";
export type { Domain, GameName } from "./outcomes.ts";

export {
  buildVerificationPayload,
  deriveOutcomeForRound,
  payloadContainsSecret,
  verifyRound,
} from "./verification.ts";
export type { RoundInput, VerificationPayload } from "./verification.ts";

export {
  buildStaleRefund,
  DEFAULT_STALE_TIMEOUT_MS,
  detectStaleRounds,
  isStaleRound,
} from "./staleRounds.ts";
export type { RoundSettlementState, StaleRoundRefund } from "./staleRounds.ts";
