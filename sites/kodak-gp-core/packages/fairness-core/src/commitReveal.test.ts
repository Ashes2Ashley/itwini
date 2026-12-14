// commitReveal.test.ts — commit / reveal round trip, tampering, rotation.
//
// Run: node --test src/

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  commitSeed,
  createEpoch,
  createSeedStore,
  generateServerSeed,
  rotateEpoch,
  verifyCommit,
} from "./commitReveal.ts";

test("commit-then-reveal round trip: the revealed seed matches its commit", () => {
  const seed = generateServerSeed();
  const commit = commitSeed(seed);
  assert.equal(commit.length, 64, "SHA-256 hex is 64 characters");
  assert.equal(verifyCommit(commit, seed), true);
});

test("commit is deterministic: same seed always gives the same commit", () => {
  assert.equal(commitSeed("kodak-test-server-seed-0001"), commitSeed("kodak-test-server-seed-0001"));
  assert.equal(
    commitSeed("kodak-test-server-seed-0001"),
    "34ffb59af1a1165b322504264fc8a46eae793b0c82491d4acc08c0ef2e683ccf",
  );
});

test("tampered seed fails verification", () => {
  const seed = generateServerSeed();
  const commit = commitSeed(seed);
  // One character changed in the revealed seed.
  const tampered = (seed[0] === "a" ? "b" : "a") + seed.slice(1);
  assert.equal(verifyCommit(commit, tampered), false);
  // A completely different seed also fails.
  assert.equal(verifyCommit(commit, generateServerSeed()), false);
  // A tampered commit fails even with the true seed.
  const badCommit = (commit[0] === "a" ? "b" : "a") + commit.slice(1);
  assert.equal(verifyCommit(badCommit, seed), false);
});

test("generated seeds are fresh randomness, 32 bytes as hex", () => {
  const a = generateServerSeed();
  const b = generateServerSeed();
  assert.notEqual(a, b, "two generated seeds must differ");
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.match(b, /^[0-9a-f]{64}$/);
});

test("seed rotation produces a new seed and keeps the old epoch usable", () => {
  const first = createEpoch("epoch-1", 1_000_000);
  const second = rotateEpoch(first, "epoch-2", 2_000_000);
  assert.notEqual(second.serverSeed, first.serverSeed);
  assert.equal(second.epochId, "epoch-2");
  assert.equal(second.createdAtMs, 2_000_000);
  // The old epoch is unchanged, and rounds committed under it still
  // verify with the old seed — rotation must never break old proofs.
  assert.equal(first.epochId, "epoch-1");
  assert.equal(first.createdAtMs, 1_000_000);
  assert.equal(verifyCommit(commitSeed(first.serverSeed), first.serverSeed), true);
  assert.equal(verifyCommit(commitSeed(second.serverSeed), second.serverSeed), true);
  // ...but the old seed does not match the new epoch's commit, and
  // vice versa.
  assert.equal(verifyCommit(commitSeed(first.serverSeed), second.serverSeed), false);
  assert.equal(verifyCommit(commitSeed(second.serverSeed), first.serverSeed), false);
});

test("seed store: rotation keeps retired epochs available for verification", () => {
  const store = createSeedStore("epoch-1", 1_000_000);
  const oldSeed = store.current().serverSeed;
  store.rotate("epoch-2", 2_000_000);
  store.rotate("epoch-3", 3_000_000);
  assert.equal(store.current().epochId, "epoch-3");
  assert.deepEqual(store.epochIds(), ["epoch-1", "epoch-2", "epoch-3"]);
  const retired = store.getEpoch("epoch-1");
  assert.ok(retired, "retired epoch must still be retrievable");
  assert.equal(retired.serverSeed, oldSeed);
  assert.equal(verifyCommit(commitSeed(oldSeed), oldSeed), true);
  assert.equal(store.getEpoch("epoch-99"), undefined);
});
