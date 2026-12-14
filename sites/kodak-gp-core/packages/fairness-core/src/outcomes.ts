// outcomes.ts — turning a committed seed into a game outcome.
//
// Plain English: once the server seed is locked in (committed) and the
// player has supplied their own seed, the outcome is worked out by a
// fixed recipe that anyone can repeat: HMAC-SHA256 over the two seeds
// plus the round number. Nobody — not the server, not an operator, not
// the player — can change the result after the commit without breaking
// the proof. The recipe is the same every time for the same inputs, so
// a player can recompute their round at home and get the same number.
//
// Rules enforced here (architecture law, audit doc 2026-11-28):
// - Server-authoritative only. Outcomes come from the server seed.
// - Domain separation: every game has its own label ("kodak/crash/v1",
//   "kodak/dice/v1", ...). The same seeds in two games give DIFFERENT
//   outcomes, so a result can never be copied from one game to another.
// - INTEGERS ONLY. No floats anywhere in this file. Money and
//   multipliers are whole numbers (multipliers in thousandths: 1500
//   means 1.500x). Floats round silently and rounding is where money
//   quietly disappears.
// - Unbiased mapping: when a range does not divide evenly into the
//   random bytes, we throw the biased leftovers away (rejection
//   sampling) instead of bending the result. See bytesToIntRange.
// - No outcome is ever altered after commitment. There is no function
//   in this file that can substitute a different result.

import { createHmac } from "node:crypto";

// ---------------------------------------------------------------------------
// Domain separation — one label per game, never shared between games.
// ---------------------------------------------------------------------------

// Each game gets its own fixed label, baked into the HMAC message. Change
// the label and you change every outcome, so labels are versioned ("/v1"):
// if a game's recipe ever has to change, it gets a new version label and
// old rounds still verify under the old one.
export const DOMAINS = {
  crash: "kodak/crash/v1",
  dice: "kodak/dice/v1",
  limbo: "kodak/limbo/v1",
  slots: "kodak/slots/v1",
  blackjack: "kodak/blackjack/v1",
  keno: "kodak/keno/v1",
  mines: "kodak/mines/v1",
  poker: "kodak/poker/v1",
} as const;

export type GameName = keyof typeof DOMAINS;
export type Domain = (typeof DOMAINS)[GameName];

// The separator between fields inside the HMAC message. We use the
// "unit separator" character (code 31), which cannot appear in a normal
// seed or domain string, so "ab" + "c" can never be confused with
// "a" + "bc" — the fields cannot blur into each other.
const FIELD_SEPARATOR = "\u001f";

// ---------------------------------------------------------------------------
// HMAC: the one recipe that turns seeds into random-looking bytes.
// ---------------------------------------------------------------------------

// hmacForRound: HMAC-SHA256(serverSeed, domain || clientSeed || nonce).
// - Key: the server seed (the secret committed before the round).
// - Message: domain, then the player's seed, then the round number
//   (nonce), joined with the separator above.
// - Result: 32 bytes. These bytes are the ONLY source of randomness for
//   the outcome. The same four inputs always give the same 32 bytes.
export function hmacForRound(
  serverSeed: string,
  domain: string,
  clientSeed: string,
  nonce: number,
): Buffer {
  if (!Number.isInteger(nonce) || nonce < 0) {
    throw new Error("nonce must be a whole number, zero or more");
  }
  const message = [domain, clientSeed, String(nonce)].join(FIELD_SEPARATOR);
  return createHmac("sha256", serverSeed).update(message, "utf8").digest();
}

// ---------------------------------------------------------------------------
// Unbiased mapping: random bytes -> a whole number in a range.
// ---------------------------------------------------------------------------

// bytesToIntRange: turn random bytes into a whole number from 0 up to
// (but not including) `range`, with every value equally likely.
//
// How: read the bytes 8 at a time as one big unsigned number (0 to
// 2^64 - 1) and take the remainder when divided by `range`. Problem:
// 2^64 is almost never an exact multiple of `range`, so the smallest
// remainders would come up slightly more often — a bias. Fix: work out
// the largest multiple of `range` that fits in 2^64, and REJECT any
// number at or above it, moving on to the next 8 bytes instead. That
// is "rejection sampling". The leftover chance of running out of bytes
// is far smaller than one in a billion billion, and if it ever happens
// we throw an error rather than return a biased number.
export function bytesToIntRange(bytes: Uint8Array, range: number): number {
  if (!Number.isInteger(range) || range < 2) {
    throw new Error("range must be a whole number, 2 or more");
  }
  if (bytes.length < 8) {
    throw new Error("need at least 8 random bytes");
  }
  const rangeBig = BigInt(range);
  const space = 2n ** 64n; // every value 8 bytes can hold
  // Largest multiple of `range` that fits in the space. Values at or
  // above this line are rejected (see above).
  const limit = (space / rangeBig) * rangeBig;
  for (let offset = 0; offset + 8 <= bytes.length; offset += 8) {
    let value = 0n;
    for (let i = 0; i < 8; i++) {
      // The loop bounds guarantee offset + i is inside the array, but the
      // checked-index rule types every index read as possibly undefined,
      // so say so out loud instead of pretending it cannot happen.
      const byte = bytes[offset + i];
      if (byte === undefined) {
        throw new Error("unreachable: byte index out of range");
      }
      value = (value << 8n) | BigInt(byte);
    }
    if (value < limit) {
      return Number(value % rangeBig);
    }
    // Value was in the biased leftover zone: discard it and try the
    // next 8 bytes.
  }
  throw new Error(
    "ran out of random bytes while mapping to a range (rejection sampling exhausted)",
  );
}

// ---------------------------------------------------------------------------
// Per-game outcomes — pure functions, integers only.
// ---------------------------------------------------------------------------
//
// Each function takes the 32 HMAC bytes for a round and returns one
// whole number. Same bytes in, same number out, every time. None of
// these functions knows anything about money, balances, or who won —
// they only say what the round's number was. Payouts are worked out
// separately by calculatePayout below.

// deriveDiceRoll: a dice roll from 1 to 100 (inclusive).
// The first 8 HMAC bytes give a number 0-99, then we add 1.
export function deriveDiceRoll(hmacBytes: Uint8Array): number {
  return bytesToIntRange(hmacBytes, 100) + 1;
}

// Crash and Limbo share one shape of result: a multiplier in
// thousandths. 1000 = 1.000x, 1500 = 1.500x, 100000 = 100.000x.
// Formula (whole-number maths only, no floats):
//   roll = a uniform whole number from 0 to 99,999 (from the HMAC bytes)
//   multiplierMilli = floor(1000 * 100000 / (100000 - roll))
//   then capped at a maximum (see each game).
// Why this shape: a roll of 0 gives exactly 1.000x; as the roll grows
// the multiplier grows, and a very high roll gives a very high
// multiplier. Every roll is equally likely, so the multiplier curve is
// fixed and public — the house cannot bend it per player or per round.
const CRASH_ROLL_RANGE = 100_000;
const CRASH_MAX_MILLI = 100_000; // 100.000x cap
const LIMBO_MAX_MILLI = 1_000_000; // 1000.000x cap

function multiplierFromRoll(roll: number, maxMilli: number): number {
  // All BigInt: (1000 * 100000) / (100000 - roll), rounded down.
  const value =
    (1000n * BigInt(CRASH_ROLL_RANGE)) /
    BigInt(CRASH_ROLL_RANGE - roll);
  const capped = value > BigInt(maxMilli) ? BigInt(maxMilli) : value;
  return Number(capped);
}

// deriveCrashPoint: the crash multiplier in thousandths (1000 = 1.000x).
// Minimum 1000 (the rocket crashes instantly at 1.000x), maximum
// 100000 (100.000x cap).
export function deriveCrashPoint(hmacBytes: Uint8Array): number {
  const roll = bytesToIntRange(hmacBytes, CRASH_ROLL_RANGE);
  return multiplierFromRoll(roll, CRASH_MAX_MILLI);
}

// deriveLimboResult: the limbo multiplier in thousandths (1000 = 1.000x).
// Same curve as crash, but the cap is higher: 1000000 (1000.000x).
// It still cannot be confused with a crash result because limbo uses
// its own domain label when the HMAC bytes are made.
export function deriveLimboResult(hmacBytes: Uint8Array): number {
  const roll = bytesToIntRange(hmacBytes, CRASH_ROLL_RANGE);
  return multiplierFromRoll(roll, LIMBO_MAX_MILLI);
}

// ---------------------------------------------------------------------------
// Integer payouts — whole-number money maths, no floats.
// ---------------------------------------------------------------------------

// calculatePayout: stake (in the smallest money unit, e.g. cents) times
// a multiplier in thousandths, rounded DOWN to a whole unit.
// Example: stake 1000 units at 1500 (1.500x) pays 1500 units.
// Uses BigInt internally so large stakes never lose a unit to float
// rounding. Throws on negative stakes, negative multipliers, or
// non-whole inputs, and on a result too large for a safe JavaScript
// number — the caller must handle that as an error, never silently
// round it.
export function calculatePayout(
  stakeUnits: number,
  multiplierMilli: number,
): number {
  if (!Number.isInteger(stakeUnits) || stakeUnits < 0) {
    throw new Error("stakeUnits must be a whole number, zero or more");
  }
  if (!Number.isInteger(multiplierMilli) || multiplierMilli < 0) {
    throw new Error("multiplierMilli must be a whole number, zero or more");
  }
  const payout =
    (BigInt(stakeUnits) * BigInt(multiplierMilli)) / 1000n;
  if (payout > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("payout is too large to represent safely");
  }
  return Number(payout);
}
