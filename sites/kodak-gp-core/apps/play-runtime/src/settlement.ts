// apps/play-runtime/src/settlement.ts
//
// Settlement: the life of one bet/round, from placed to finished.
//
// Plain-English idea: once a bet is placed, it must end in exactly one
// finished state — settled (paid out), rolled back (cancelled, money back),
// refunded (money back for another reason), or rejected (refused by policy
// or fraud checks). "Placed" is the only unfinished state. Nothing may move
// out of a finished state: a settled bet can never be settled twice.
//
// The audit doc's release-blocking test failure was here:
// isTerminalStatus("rejected") must be true. A rejected bet IS finished.
// The test for that exact case lives in settlement.test.ts.

export type SettlementState = "placed" | "settled" | "rolled_back" | "refunded" | "rejected";

export type SettlementAction = "settle" | "rollback" | "refund" | "reject";

export type SettlementHistoryEntry = {
  readonly from: SettlementState;
  readonly to: SettlementState;
  readonly action: SettlementAction;
  readonly actor: string;
  readonly reason: string;
  readonly at: string;
};

export type SettlementRecord = {
  readonly id: string;
  readonly accountId: string;
  readonly correlationId: string;
  readonly state: SettlementState;
  readonly history: ReadonlyArray<SettlementHistoryEntry>;
};

/**
 * Is this state finished, with nothing left to do? True for settled,
 * rolled_back, refunded, and rejected. False for placed — and false for
 * anything unrecognised, so an unknown state can never be mistaken for done.
 */
export function isTerminalStatus(state: string): boolean {
  return state === "settled" || state === "rolled_back" || state === "refunded" || state === "rejected";
}

/** Which actions are allowed from a given state. Finished states allow nothing: they are final. */
export function allowedActions(state: SettlementState): SettlementAction[] {
  if (state === "placed") return ["settle", "rollback", "refund", "reject"];
  return [];
}

/**
 * The next state for one action. Throws on anything illegal — including
 * trying to move a finished settlement anywhere. A finished settlement is
 * final: that is what stops double-settlement.
 */
export function transition(state: SettlementState, action: SettlementAction): SettlementState {
  if (state !== "placed") {
    throw new Error(`Settlement is already ${state} (terminal). It cannot move to anything else.`);
  }
  if (action === "settle") return "settled";
  if (action === "rollback") return "rolled_back";
  if (action === "refund") return "refunded";
  return "rejected";
}

export function createSettlement(id: string, accountId: string, correlationId: string): SettlementRecord {
  return Object.freeze({
    id,
    accountId,
    correlationId,
    state: "placed",
    history: [],
  });
}

/**
 * Apply one action to a settlement record. Returns a NEW record with the
 * move written into its history; the old record is untouched. Throws on an
 * illegal move.
 */
export function applyTransition(
  record: SettlementRecord,
  action: SettlementAction,
  actor: string,
  reason: string,
): SettlementRecord {
  const next = transition(record.state, action);
  const entry: SettlementHistoryEntry = Object.freeze({
    from: record.state,
    to: next,
    action,
    actor,
    reason,
    at: new Date().toISOString(),
  });
  return Object.freeze({ ...record, state: next, history: [...record.history, entry] });
}
