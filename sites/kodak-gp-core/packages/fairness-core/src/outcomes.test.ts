// outcomes.test.ts — deterministic outcomes, domain separation,
// integer payouts.
//
// Run: node --test src/
//
// The vectors below are FIXED. They were produced by running this exact
// code once and recording the answers. If any of them ever changes, the
// recipe changed — and changing the recipe breaks every past round's
// proof. That must be a deliberate, versioned decision, never an
// accident. (Fixed inputs: server seed "kodak-test-server-seed-0001",
// client seed "kodak-test-client-seed-0001".)

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bytesToIntRange,
  calculatePayout,
  deriveCrashPoint,
  deriveDiceRoll,
  deriveLimboResult,
  DOMAINS,
  hmacForRound,
} from "./outcomes.ts";

const SERVER_SEED = "kodak-test-server-seed-0001";
const CLIENT_SEED = "kodak-test-client-seed-0001";

// --- Deterministic vectors (at least 3, recorded exactly) ---

test("deterministic vector 1: dice, nonce 0 -> 29", () => {
  const hmac = hmacForRound(SERVER_SEED, DOMAINS.dice, CLIENT_SEED, 0);
  assert.equal(deriveDiceRoll(hmac), 29);
});

test("deterministic vector 2: crash, nonce 1 -> 1208 (1.208x)", () => {
  const hmac = hmacForRound(SERVER_SEED, DOMAINS.crash, CLIENT_SEED, 1);
  assert.equal(deriveCrashPoint(hmac), 1208);
});

test("deterministic vector 3: limbo, nonce 2 -> 31746 (31.746x)", () => {
  const hmac = hmacForRound(SERVER_SEED, DOMAINS.limbo, CLIENT_SEED, 2);
  assert.equal(deriveLimboResult(hmac), 31746);
});

test("deterministic vectors 4-6 (extra pins): same inputs always give the same outcome", () => {
  // Crash nonce 0 -> 1454; dice nonce 1 -> 2; limbo nonce 0 -> 2132.
  assert.equal(
    deriveCrashPoint(hmacForRound(SERVER_SEED, DOMAINS.crash, CLIENT_SEED, 0)),
    1454,
  );
  assert.equal(
    deriveDiceRoll(hmacForRound(SERVER_SEED, DOMAINS.dice, CLIENT_SEED, 1)),
    2,
  );
  assert.equal(
    deriveLimboResult(hmacForRound(SERVER_SEED, DOMAINS.limbo, CLIENT_SEED, 0)),
    2132,
  );
  // And repeating any of them gives the identical answer.
  const again = hmacForRound(SERVER_SEED, DOMAINS.dice, CLIENT_SEED, 0);
  assert.equal(deriveDiceRoll(again), 29);
});

// --- Domain separation ---

test("domain separation: same seeds give different outcomes in different games", () => {
  const crash = deriveCrashPoint(
    hmacForRound(SERVER_SEED, DOMAINS.crash, CLIENT_SEED, 0),
  );
  const dice = deriveDiceRoll(
    hmacForRound(SERVER_SEED, DOMAINS.dice, CLIENT_SEED, 0),
  );
  const limbo = deriveLimboResult(
    hmacForRound(SERVER_SEED, DOMAINS.limbo, CLIENT_SEED, 0),
  );
  // Crash 1454 and limbo 2132 are multipliers in thousandths; dice 29
  // is a roll 1-100. They cannot be the same number by construction
  // here, but the real check is that the underlying HMAC bytes differ.
  assert.notDeepEqual(
    hmacForRound(SERVER_SEED, DOMAINS.crash, CLIENT_SEED, 0),
    hmacForRound(SERVER_SEED, DOMAINS.dice, CLIENT_SEED, 0),
  );
  assert.notDeepEqual(
    hmacForRound(SERVER_SEED, DOMAINS.dice, CLIENT_SEED, 0),
    hmacForRound(SERVER_SEED, DOMAINS.limbo, CLIENT_SEED, 0),
  );
  assert.notEqual(crash, dice);
  assert.notEqual(limbo, dice);
  assert.notEqual(crash, limbo);
  // Every game label is distinct.
  const labels = Object.values(DOMAINS);
  assert.equal(new Set(labels).size, labels.length);
});

test("changing the nonce, the client seed, or the server seed changes the outcome", () => {
  const base = deriveDiceRoll(hmacForRound(SERVER_SEED, DOMAINS.dice, CLIENT_SEED, 0));
  const otherNonce = deriveDiceRoll(hmacForRound(SERVER_SEED, DOMAINS.dice, CLIENT_SEED, 1));
  const otherClient = deriveDiceRoll(hmacForRound(SERVER_SEED, DOMAINS.dice, "other-client", 0));
  const otherServer = deriveDiceRoll(hmacForRound("other-server-seed", DOMAINS.dice, CLIENT_SEED, 0));
  assert.notEqual(otherNonce, base);
  assert.notEqual(otherClient, base);
  assert.notEqual(otherServer, base);
});

// --- Ranges: outcomes always stay inside their documented bounds ---

test("dice rolls are always whole numbers from 1 to 100", () => {
  for (let nonce = 0; nonce < 500; nonce++) {
    const roll = deriveDiceRoll(hmacForRound(SERVER_SEED, DOMAINS.dice, CLIENT_SEED, nonce));
    assert.ok(Number.isInteger(roll) && roll >= 1 && roll <= 100, `nonce ${nonce} gave ${roll}`);
  }
});

test("crash points are always whole numbers from 1000 (1.000x) to 100000 (100.000x)", () => {
  for (let nonce = 0; nonce < 500; nonce++) {
    const point = deriveCrashPoint(hmacForRound(SERVER_SEED, DOMAINS.crash, CLIENT_SEED, nonce));
    assert.ok(Number.isInteger(point) && point >= 1000 && point <= 100_000, `nonce ${nonce} gave ${point}`);
  }
});

test("limbo results are always whole numbers from 1000 (1.000x) to 1000000 (1000.000x)", () => {
  for (let nonce = 0; nonce < 500; nonce++) {
    const result = deriveLimboResult(hmacForRound(SERVER_SEED, DOMAINS.limbo, CLIENT_SEED, nonce));
    assert.ok(Number.isInteger(result) && result >= 1000 && result <= 1_000_000, `nonce ${nonce} gave ${result}`);
  }
});

test("bytesToIntRange stays in range and rejects bad inputs", () => {
  const bytes = hmacForRound(SERVER_SEED, DOMAINS.dice, CLIENT_SEED, 0);
  for (let i = 0; i < 100; i++) {
    const v = bytesToIntRange(bytes, 100);
    assert.ok(Number.isInteger(v) && v >= 0 && v < 100);
  }
  assert.throws(() => bytesToIntRange(bytes, 1), /range/);
  assert.throws(() => bytesToIntRange(new Uint8Array(4), 100), /at least 8/);
  assert.throws(() => hmacForRound(SERVER_SEED, DOMAINS.dice, CLIENT_SEED, -1), /nonce/);
  assert.throws(() => hmacForRound(SERVER_SEED, DOMAINS.dice, CLIENT_SEED, 1.5), /nonce/);
});

// --- Integer payouts: no floats, round down, exact ---

test("integer payouts: stake x multiplier, rounded down, no floats", () => {
  assert.equal(calculatePayout(1000, 1500), 1500); // 1000 units at 1.500x
  assert.equal(calculatePayout(1000, 1000), 1000); // 1.000x pays the stake back
  assert.equal(calculatePayout(333, 1500), 499); // 333 x 1.5 = 499.5 -> 499, never 500
  assert.equal(calculatePayout(0, 1500), 0);
  assert.equal(calculatePayout(1000, 0), 0);
  assert.equal(calculatePayout(7, 1208), 8); // 7 x 1.208 = 8.456 -> 8
});

test("integer payouts reject negative or fractional inputs", () => {
  assert.throws(() => calculatePayout(-1, 1500), /stakeUnits/);
  assert.throws(() => calculatePayout(1000, -1), /multiplierMilli/);
  assert.throws(() => calculatePayout(10.5, 1500), /stakeUnits/);
  assert.throws(() => calculatePayout(1000, 1500.5), /multiplierMilli/);
});
