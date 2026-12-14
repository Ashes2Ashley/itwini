// commitReveal.ts — server-seed commitment (commit / reveal).
//
// Plain English: before a round starts, the server locks in a secret word
// (the "server seed") by publishing only its fingerprint — the SHA-256 hash
// of the seed. That fingerprint is the "commit". After the round ends, the
// server publishes the seed itself (the "reveal"). Anyone can then hash the
// revealed seed and check it matches the fingerprint published before the
// round. If it matches, the server could not have changed the seed — and
// therefore could not have changed the outcome — after the round started.
//
// What this file REFUSES to do (architecture law, audit doc 2026-11-28):
// - It never changes an outcome after commitment.
// - It never lets an operator pick a result.
// - It never uses weak randomness. Seeds come only from node:crypto
//   randomBytes. NEVER Math.random, never Date-based seeds.
//
// This package proves fairness. It never settles money and never touches
// a balance. Refunds and payouts belong to the financial core (ledger).

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

// One seed lifetime. A seed belongs to exactly one epoch (a time window).
// When an epoch ends, a fresh seed is generated for the next epoch. Old
// seeds are kept ONLY so past rounds can still be checked — never reused
// for new rounds.
export interface SeedEpoch {
  // Plain label for the epoch, e.g. "2026-11-29" or "epoch-42".
  epochId: string;
  // The secret seed for this epoch. Treat like a password: the server
  // stores it securely and NEVER sends it to a player before reveal.
  serverSeed: string;
  // Milliseconds since 1970-01-01 when this epoch started.
  createdAtMs: number;
}

// ---------------------------------------------------------------------------
// Seed generation — cryptographic randomness only.
// ---------------------------------------------------------------------------

// Make a brand-new server seed: 32 random bytes, written as 64 hex letters.
// Uses node:crypto randomBytes ONLY. NEVER Math.random, never mt_rand,
// never Date.now() as a seed — those can be guessed, and a guessed seed
// means a rigged game.
export function generateServerSeed(): string {
  return randomBytes(32).toString("hex");
}

// ---------------------------------------------------------------------------
// Commitment: hash the seed BEFORE the round, reveal it AFTER.
// ---------------------------------------------------------------------------

// commitSeed: the fingerprint of a seed.
// commit = SHA-256(serverSeed), written as 64 hex letters.
// Publish this BEFORE the round starts. It hides the seed (you cannot
// work the seed out from the hash) but it locks the server in: only the
// one true seed will ever hash to this value.
export function commitSeed(serverSeed: string): string {
  return createHash("sha256").update(serverSeed, "utf8").digest("hex");
}

// verifyCommit: did this revealed seed really produce this commit?
// Re-hashes the revealed seed and compares it with the published commit.
// Returns true only on an exact match. The comparison is done in a way
// that does not leak how close a wrong guess was (timing-safe compare).
export function verifyCommit(commit: string, revealedSeed: string): boolean {
  const expected = commitSeed(revealedSeed);
  const a = Buffer.from(commit, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

// ---------------------------------------------------------------------------
// Seed rotation: one fresh seed per epoch.
// ---------------------------------------------------------------------------

// createEpoch: start a new epoch with a fresh, random seed.
// `nowMs` is optional so tests can pin the time; in real use pass
// Date.now() or leave it out.
export function createEpoch(epochId: string, nowMs?: number): SeedEpoch {
  return {
    epochId,
    serverSeed: generateServerSeed(),
    createdAtMs: nowMs ?? Date.now(),
  };
}

// rotateEpoch: end the current epoch and start the next one.
// Returns the NEW epoch. The old epoch object is NOT changed and is NOT
// thrown away by this function — the caller must keep it (in secure
// server storage) so rounds from the old epoch can still be verified
// after reveal. A rotated-out seed must never be used for a new round.
export function rotateEpoch(
  _oldEpoch: SeedEpoch,
  nextEpochId: string,
  nowMs?: number,
): SeedEpoch {
  // The old epoch is deliberately unused here except as a record that a
  // rotation happened. The new seed is fresh randomness, not derived
  // from the old seed — if the old seed ever leaked, the new one is
  // still safe.
  void _oldEpoch;
  return createEpoch(nextEpochId, nowMs);
}

// ---------------------------------------------------------------------------
// A tiny in-memory epoch store (server-side helper only).
// ---------------------------------------------------------------------------
//
// This keeps the current epoch and every retired epoch in memory so the
// server can look an old seed up when a player asks to verify an old
// round. It is NOT a database and NOT a safe place to keep seeds forever:
// the real server must persist seeds in secure, access-controlled
// storage and must never log them or send them to a player before reveal.

export interface SeedStore {
  current(): SeedEpoch;
  rotate(nextEpochId: string, nowMs?: number): SeedEpoch;
  // Look up any epoch, current or retired, by id. Returns undefined
  // when the epoch is unknown.
  getEpoch(epochId: string): SeedEpoch | undefined;
  // Ids of every epoch this store knows about, oldest first.
  epochIds(): string[];
}

export function createSeedStore(firstEpochId: string, nowMs?: number): SeedStore {
  const epochs = new Map<string, SeedEpoch>();
  let currentEpoch = createEpoch(firstEpochId, nowMs);
  epochs.set(currentEpoch.epochId, currentEpoch);

  return {
    current(): SeedEpoch {
      return currentEpoch;
    },
    rotate(nextEpochId: string, rotateNowMs?: number): SeedEpoch {
      const next = rotateEpoch(currentEpoch, nextEpochId, rotateNowMs);
      currentEpoch = next;
      epochs.set(next.epochId, next);
      return next;
    },
    getEpoch(epochId: string): SeedEpoch | undefined {
      return epochs.get(epochId);
    },
    epochIds(): string[] {
      return [...epochs.keys()];
    },
  };
}
