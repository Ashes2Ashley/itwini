// staleRounds.ts — spotting rounds that never settled, so the player
// can be refunded.
//
// Plain English: sometimes a round starts (the player's stake is taken)
// but never finishes — the connection drops, the server restarts, the
// settlement never arrives. That round is "stale": it has been open
// too long with no result. A stale round must be refunded, because the
// player paid for a round they never got.
//
// What this file does: it looks at a round's timestamps and says
// whether it is stale, and if so it builds the refund paperwork —
// round id, account id, stake, and the reason "stale-round".
//
// What this file REFUSES to do (architecture law, audit doc 2026-11-28):
// - It does NOT move money. It returns refund DATA only. Actually
//   crediting the balance is a ledger event owned by the financial
//   core, with its own idempotency and audit trail. This file must
//   never touch a balance, directly or indirectly.
// - It never cancels a round that already settled, and never refunds
//   the same round twice — the caller must check the ledger first
//   (the refund carries the round id so the ledger can dedupe it).

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

// The smallest facts the fairness side needs to judge a round. The
// financial core owns the full round record; this is a read-only view.
export interface RoundSettlementState {
  roundId: string;
  accountId: string;
  // Stake in the smallest money unit (e.g. cents). Whole numbers only.
  stakeUnits: number;
  // Milliseconds since 1970-01-01 when the round started.
  createdAtMs: number;
  // Milliseconds when the round settled, or null when it never settled.
  settledAtMs: number | null;
}

// The refund paperwork for one stale round. Hand this to the financial
// core, which turns it into a ledger refund event. The `reason` is a
// fixed string so refunds can be counted and audited by reason.
export interface StaleRoundRefund {
  roundId: string;
  accountId: string;
  stakeUnits: number;
  reason: "stale-round";
  // When the staleness was spotted (ms since 1970-01-01).
  detectedAtMs: number;
  // The timeout that was applied (ms). Kept in the record so an
  // auditor can see which rule flagged the round.
  timeoutMs: number;
}

// How long a round may sit unsettled before it counts as stale.
// Default 15 minutes. The operator may configure a different value,
// but it must be a positive whole number of milliseconds.
export const DEFAULT_STALE_TIMEOUT_MS = 15 * 60 * 1000;

// ---------------------------------------------------------------------------
// Detection — pure checks, no side effects.
// ---------------------------------------------------------------------------

// isStaleRound: true when a round has no settlement AND its age at
// `nowMs` is longer than `timeoutMs`. A settled round is never stale,
// however old it is. A round whose start time is in the future (clock
// skew) is not stale either.
export function isStaleRound(
  round: RoundSettlementState,
  nowMs: number,
  timeoutMs: number = DEFAULT_STALE_TIMEOUT_MS,
): boolean {
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
    throw new Error("timeoutMs must be a positive whole number of milliseconds");
  }
  if (round.settledAtMs !== null) {
    return false;
  }
  return nowMs - round.createdAtMs > timeoutMs;
}

// buildStaleRefund: if the round is stale, build its refund paperwork;
// if it is not stale, return null (nothing to refund). This function
// only READS the round and RETURNS data — it changes nothing.
export function buildStaleRefund(
  round: RoundSettlementState,
  nowMs: number,
  timeoutMs: number = DEFAULT_STALE_TIMEOUT_MS,
): StaleRoundRefund | null {
  if (!isStaleRound(round, nowMs, timeoutMs)) {
    return null;
  }
  return {
    roundId: round.roundId,
    accountId: round.accountId,
    stakeUnits: round.stakeUnits,
    reason: "stale-round",
    detectedAtMs: nowMs,
    timeoutMs,
  };
}

// detectStaleRounds: run the check over a list of rounds and return
// the refund paperwork for every stale one, in the order given.
// Settled and fresh rounds produce nothing.
export function detectStaleRounds(
  rounds: RoundSettlementState[],
  nowMs: number,
  timeoutMs: number = DEFAULT_STALE_TIMEOUT_MS,
): StaleRoundRefund[] {
  const refunds: StaleRoundRefund[] = [];
  for (const round of rounds) {
    const refund = buildStaleRefund(round, nowMs, timeoutMs);
    if (refund !== null) {
      refunds.push(refund);
    }
  }
  return refunds;
}
