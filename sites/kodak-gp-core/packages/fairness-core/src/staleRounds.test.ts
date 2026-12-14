// staleRounds.test.ts — stale-round detection and refund paperwork.
//
// Run: node --test src/
//
// Note what is tested here and what is NOT: these tests check that the
// right refund DATA is produced. Actually crediting a balance is the
// financial core's job and is deliberately not tested (or done) here.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildStaleRefund,
  DEFAULT_STALE_TIMEOUT_MS,
  detectStaleRounds,
  isStaleRound,
} from "./staleRounds.ts";
import type { RoundSettlementState } from "./staleRounds.ts";

const NOW = 10_000_000;
const TIMEOUT = 60_000; // 1 minute, for fast tests (default is 15 minutes)

function openRound(createdAtMs: number, roundId = "round-001"): RoundSettlementState {
  return {
    roundId,
    accountId: "account-001",
    stakeUnits: 5000,
    createdAtMs,
    settledAtMs: null,
  };
}

test("a round open past the timeout is stale", () => {
  assert.equal(isStaleRound(openRound(NOW - TIMEOUT - 1), NOW, TIMEOUT), true);
  assert.equal(isStaleRound(openRound(NOW - TIMEOUT * 10), NOW, TIMEOUT), true);
});

test("a fresh round is not stale, and a round exactly at the timeout is not stale", () => {
  assert.equal(isStaleRound(openRound(NOW - 1000), NOW, TIMEOUT), false);
  assert.equal(isStaleRound(openRound(NOW - TIMEOUT), NOW, TIMEOUT), false);
});

test("a settled round is never stale, however old it is", () => {
  const settled: RoundSettlementState = {
    ...openRound(NOW - TIMEOUT * 100),
    settledAtMs: NOW - TIMEOUT * 99,
  };
  assert.equal(isStaleRound(settled, NOW, TIMEOUT), false);
  assert.equal(buildStaleRefund(settled, NOW, TIMEOUT), null);
});

test("stale-round refund data has the right shape", () => {
  const refund = buildStaleRefund(openRound(NOW - TIMEOUT - 1), NOW, TIMEOUT);
  assert.deepEqual(refund, {
    roundId: "round-001",
    accountId: "account-001",
    stakeUnits: 5000,
    reason: "stale-round",
    detectedAtMs: NOW,
    timeoutMs: TIMEOUT,
  });
});

test("a fresh round produces no refund (null)", () => {
  assert.equal(buildStaleRefund(openRound(NOW - 1000), NOW, TIMEOUT), null);
});

test("detectStaleRounds picks out only the stale rounds, in order", () => {
  const rounds = [
    openRound(NOW - TIMEOUT - 1, "round-stale-1"),
    openRound(NOW - 1000, "round-fresh"),
    { ...openRound(NOW - TIMEOUT * 5, "round-settled"), settledAtMs: NOW - 1000 },
    openRound(NOW - TIMEOUT - 5000, "round-stale-2"),
  ];
  const refunds = detectStaleRounds(rounds, NOW, TIMEOUT);
  assert.deepEqual(
    refunds.map((r) => r.roundId),
    ["round-stale-1", "round-stale-2"],
  );
  assert.ok(refunds.every((r) => r.reason === "stale-round"));
  assert.equal(detectStaleRounds([], NOW, TIMEOUT).length, 0);
});

test("detection does not change the round (refund data only, no mutation)", () => {
  const round = openRound(NOW - TIMEOUT - 1);
  const before = { ...round };
  buildStaleRefund(round, NOW, TIMEOUT);
  detectStaleRounds([round], NOW, TIMEOUT);
  assert.deepEqual(round, before, "checking staleness must not change the round");
});

test("default timeout is 15 minutes and bad timeouts are rejected", () => {
  assert.equal(DEFAULT_STALE_TIMEOUT_MS, 15 * 60 * 1000);
  assert.throws(() => isStaleRound(openRound(0), NOW, 0), /timeoutMs/);
  assert.throws(() => isStaleRound(openRound(0), NOW, -5), /timeoutMs/);
  assert.throws(() => isStaleRound(openRound(0), NOW, 1.5), /timeoutMs/);
});
