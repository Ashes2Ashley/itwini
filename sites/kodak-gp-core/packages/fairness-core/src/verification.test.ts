// verification.test.ts — proof packets, tamper checks, and the rule
// that an unrevealed seed must NEVER appear in a packet.
//
// Run: node --test src/

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildVerificationPayload,
  deriveOutcomeForRound,
  payloadContainsSecret,
  verifyRound,
} from "./verification.ts";
import { commitSeed } from "./commitReveal.ts";
import type { RoundInput } from "./verification.ts";

const SERVER_SEED = "kodak-test-server-seed-0001";
const CLIENT_SEED = "kodak-test-client-seed-0001";

function diceRound(nonce = 0): RoundInput {
  return {
    roundId: "round-001",
    game: "dice",
    serverSeed: SERVER_SEED,
    clientSeed: CLIENT_SEED,
    nonce,
  };
}

test("full round trip: build the packet, reveal, verify — true", () => {
  const input = diceRound(0);
  const outcome = deriveOutcomeForRound(input);
  assert.equal(outcome, 29); // pinned vector, see outcomes.test.ts
  const payload = buildVerificationPayload(input, outcome);
  assert.equal(payload.roundId, "round-001");
  assert.equal(payload.game, "dice");
  assert.equal(payload.domain, "kodak/dice/v1");
  assert.equal(payload.serverSeedHash, commitSeed(SERVER_SEED));
  assert.equal(payload.clientSeed, CLIENT_SEED);
  assert.equal(payload.nonce, 0);
  assert.equal(payload.outcome, 29);
  assert.equal(payload.revealed, false);
  assert.equal(verifyRound(payload, SERVER_SEED), true);
});

test("tampered seed fails verification", () => {
  const payload = buildVerificationPayload(diceRound(0), 29);
  const tampered = (SERVER_SEED[0] === "a" ? "b" : "a") + SERVER_SEED.slice(1);
  assert.equal(verifyRound(payload, tampered), false);
  assert.equal(verifyRound(payload, "a-completely-different-seed"), false);
});

test("swapped outcome fails verification even with the true seed", () => {
  const payload = buildVerificationPayload(diceRound(0), 29);
  const swapped = { ...payload, outcome: 30 };
  assert.equal(verifyRound(swapped, SERVER_SEED), false);
});

test("wrong game label or wrong nonce fails verification", () => {
  const payload = buildVerificationPayload(diceRound(0), 29);
  // Same outcome number, but claimed under the crash label: the
  // recipe under that label gives a different number, so it must fail.
  const wrongDomain = { ...payload, game: "crash" as const, domain: "kodak/crash/v1" };
  assert.equal(verifyRound(wrongDomain, SERVER_SEED), false);
  const wrongNonce = { ...payload, nonce: 1 };
  assert.equal(verifyRound(wrongNonce, SERVER_SEED), false);
});

test("verification payload for an unrevealed round contains no server seed", () => {
  const input = diceRound(0);
  const payload = buildVerificationPayload(input, deriveOutcomeForRound(input));
  // The hard check: serialise the whole packet and search it for the
  // secret seed as plain text. It must not be there.
  const serialised = JSON.stringify(payload);
  assert.ok(!serialised.includes(SERVER_SEED), "packet must not contain the server seed");
  assert.equal(payloadContainsSecret(payload, SERVER_SEED), false);
  // The fingerprint IS there — that is the point of the packet — but a
  // fingerprint is not the seed and cannot be turned back into it.
  assert.ok(serialised.includes(commitSeed(SERVER_SEED)));
  // The helper must catch a packet that DID leak the seed.
  const leaked = { ...payload, serverSeedHash: SERVER_SEED };
  assert.equal(payloadContainsSecret(leaked, SERVER_SEED), true);
});

test("verification works for crash and limbo too (pinned vectors)", () => {
  const crashInput: RoundInput = {
    roundId: "round-002",
    game: "crash",
    serverSeed: SERVER_SEED,
    clientSeed: CLIENT_SEED,
    nonce: 1,
  };
  const crashPayload = buildVerificationPayload(crashInput, deriveOutcomeForRound(crashInput));
  assert.equal(crashPayload.outcome, 1208);
  assert.equal(verifyRound(crashPayload, SERVER_SEED), true);

  const limboInput: RoundInput = {
    roundId: "round-003",
    game: "limbo",
    serverSeed: SERVER_SEED,
    clientSeed: CLIENT_SEED,
    nonce: 2,
  };
  const limboPayload = buildVerificationPayload(limboInput, deriveOutcomeForRound(limboInput));
  assert.equal(limboPayload.outcome, 31746);
  assert.equal(verifyRound(limboPayload, SERVER_SEED), true);
});

test("a game with no recipe yet fails loudly instead of guessing", () => {
  const input: RoundInput = {
    roundId: "round-004",
    game: "slots",
    serverSeed: SERVER_SEED,
    clientSeed: CLIENT_SEED,
    nonce: 0,
  };
  assert.throws(() => deriveOutcomeForRound(input), /no outcome recipe/);
});
