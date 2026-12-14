// apps/play-runtime/src/settlement.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allowedActions,
  applyTransition,
  createSettlement,
  isTerminalStatus,
  transition,
} from "./settlement.ts";
import type { SettlementState } from "./settlement.ts";

const ALL_STATES: SettlementState[] = ["placed", "settled", "rolled_back", "refunded", "rejected"];

test('the audit doc\'s release-blocking case: isTerminalStatus("rejected") is true', () => {
  // This exact check failed in the audit and blocked release. It must stay true.
  assert.equal(isTerminalStatus("rejected"), true);
});

test("every state reports its terminal status correctly", () => {
  assert.equal(isTerminalStatus("placed"), false, "placed is the only unfinished state");
  assert.equal(isTerminalStatus("settled"), true);
  assert.equal(isTerminalStatus("rolled_back"), true);
  assert.equal(isTerminalStatus("refunded"), true);
  assert.equal(isTerminalStatus("rejected"), true);
  assert.equal(isTerminalStatus("something-unknown"), false, "an unknown state is never treated as finished");
});

test("every allowed transition from placed", () => {
  assert.equal(transition("placed", "settle"), "settled");
  assert.equal(transition("placed", "rollback"), "rolled_back");
  assert.equal(transition("placed", "refund"), "refunded");
  assert.equal(transition("placed", "reject"), "rejected");
  assert.deepEqual(allowedActions("placed"), ["settle", "rollback", "refund", "reject"]);
});

test("a finished settlement can never move again — no double settlement", () => {
  for (const state of ALL_STATES.filter((s) => s !== "placed")) {
    for (const action of ["settle", "rollback", "refund", "reject"] as const) {
      assert.throws(() => transition(state, action), /terminal/, `${state} + ${action} must throw`);
    }
    assert.deepEqual(allowedActions(state), [], `${state} allows no further actions`);
  }
});

test("applyTransition records the move in history and never mutates the old record", () => {
  const original = createSettlement("set-1", "player-1", "corr-1");
  const settled = applyTransition(original, "settle", "system", "round-complete");
  assert.equal(settled.state, "settled");
  assert.equal(settled.history.length, 1);
  assert.equal(settled.history[0].from, "placed");
  assert.equal(settled.history[0].to, "settled");
  assert.equal(settled.history[0].actor, "system");
  assert.equal(original.state, "placed", "the original record is untouched");
  assert.equal(original.history.length, 0);
  assert.throws(() => applyTransition(settled, "refund", "system", "too-late"), /terminal/);
});

test("reject works from placed, for policy or fraud refusal", () => {
  const record = createSettlement("set-2", "player-1", "corr-2");
  const rejected = applyTransition(record, "reject", "fraud-check", "policy-refusal");
  assert.equal(rejected.state, "rejected");
  assert.equal(isTerminalStatus(rejected.state), true);
});
