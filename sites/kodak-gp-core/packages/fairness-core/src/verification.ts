// verification.ts — the proof a player can check at home.
//
// Plain English: after a round, the server hands the player a proof
// packet. It contains the fingerprint (commit) published BEFORE the
// round, the player's own seed, the round number, and the outcome —
// but NEVER the unrevealed server seed. After the server reveals the
// seed, anyone can re-run the recipe and check two things: (1) the
// revealed seed really matches the fingerprint from before the round,
// and (2) the recipe with that seed really gives the outcome the
// server claimed. Both must match, or the round fails verification.
//
// What this file REFUSES to do (architecture law, audit doc 2026-11-28):
// - It never puts an unrevealed server seed into a verification packet.
// - It never "verifies" a round by trusting the server's word — it
//   recomputes everything from the revealed seed.
// - It never changes an outcome. verifyRound only answers yes/no.
//
// This package proves fairness. It never settles money and never
// touches a balance.

import { commitSeed, verifyCommit } from "./commitReveal.ts";
import {
  DOMAINS,
  deriveCrashPoint,
  deriveDiceRoll,
  deriveLimboResult,
  hmacForRound,
} from "./outcomes.ts";
import type { GameName } from "./outcomes.ts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

// Everything the server needs to work out a round's outcome. The
// serverSeed here is SECRET — this object lives server-side only and
// must never be sent to a player or written to a player-visible log.
export interface RoundInput {
  roundId: string;
  game: GameName;
  // The secret server seed for this round's epoch (server-side only).
  serverSeed: string;
  // The player's own seed for this round (the player chose it or was
  // shown it before the round).
  clientSeed: string;
  // Round number for this player/seed pair. Must go up by 1 each round
  // and never repeat for the same seeds — a repeated nonce would
  // repeat the outcome.
  nonce: number;
}

// The proof packet handed to the player. Read it carefully: there is
// NO server seed in here. The only seed-shaped value is serverSeedHash
// — the fingerprint published before the round — and a fingerprint
// cannot be turned back into the seed.
export interface VerificationPayload {
  roundId: string;
  game: GameName;
  // The domain label used, e.g. "kodak/crash/v1". Part of the proof:
  // the player must check the outcome was derived under this label.
  domain: string;
  // SHA-256 fingerprint of the server seed, published BEFORE the round.
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
  // The outcome as a whole number. What it means depends on the game:
  // dice 1-100, crash/limbo multiplier in thousandths (1500 = 1.500x).
  outcome: number;
  // True once the server has revealed the seed for this round. A
  // packet with revealed === false cannot be fully checked yet — the
  // player can only check the fingerprint was published before the
  // round, not recompute the outcome.
  revealed: boolean;
}

// ---------------------------------------------------------------------------
// Deriving an outcome for a round (server-side).
// ---------------------------------------------------------------------------

// deriveOutcomeForRound: run the recipe for one round and return the
// outcome as a whole number. Pure function of the inputs — same inputs,
// same outcome, every time. Supports the games this package implements
// today; other games (slots, blackjack, keno, mines, poker) get their
// own derive function and domain before they can use this path.
export function deriveOutcomeForRound(input: RoundInput): number {
  const domain = DOMAINS[input.game];
  const hmac = hmacForRound(
    input.serverSeed,
    domain,
    input.clientSeed,
    input.nonce,
  );
  switch (input.game) {
    case "crash":
      return deriveCrashPoint(hmac);
    case "dice":
      return deriveDiceRoll(hmac);
    case "limbo":
      return deriveLimboResult(hmac);
    default:
      // A game with no derive function yet must FAIL LOUDLY, never
      // silently fall back to another game's outcome.
      throw new Error(
        `no outcome recipe implemented for game "${input.game}" yet`,
      );
  }
}

// ---------------------------------------------------------------------------
// Building the proof packet (server-side, safe to show the player).
// ---------------------------------------------------------------------------

// buildVerificationPayload: make the proof packet for a round.
// The server seed goes in ONLY as its fingerprint (serverSeedHash).
// The seed itself is never copied into the packet, the logs, or
// anything the player can see — until the server deliberately reveals
// it after the round, through the reveal path, not through this packet.
export function buildVerificationPayload(
  input: RoundInput,
  outcome: number,
): VerificationPayload {
  if (!Number.isInteger(outcome)) {
    throw new Error("outcome must be a whole number");
  }
  return {
    roundId: input.roundId,
    game: input.game,
    domain: DOMAINS[input.game],
    serverSeedHash: commitSeed(input.serverSeed),
    clientSeed: input.clientSeed,
    nonce: input.nonce,
    outcome,
    revealed: false,
  };
}

// ---------------------------------------------------------------------------
// Checking the proof (anyone can do this, after reveal).
// ---------------------------------------------------------------------------

// verifyRound: check a proof packet against the revealed server seed.
// Returns true ONLY if BOTH checks pass:
//   1. The revealed seed hashes to the fingerprint in the packet
//      (the seed is the one committed before the round).
//   2. Re-running the recipe with that seed gives the outcome in the
//      packet (the outcome was not swapped afterwards).
// Returns false — never throws — for a tampered seed, a swapped
// outcome, a wrong domain, or any other mismatch. A false here means
// "do not trust this round" and must be treated as a halt-and-look
// event by the operator, not silently ignored.
export function verifyRound(
  payload: VerificationPayload,
  revealedServerSeed: string,
): boolean {
  if (!verifyCommit(payload.serverSeedHash, revealedServerSeed)) {
    return false;
  }
  let expected: number;
  try {
    const hmac = hmacForRound(
      revealedServerSeed,
      payload.domain,
      payload.clientSeed,
      payload.nonce,
    );
    switch (payload.game) {
      case "crash":
        expected = deriveCrashPoint(hmac);
        break;
      case "dice":
        expected = deriveDiceRoll(hmac);
        break;
      case "limbo":
        expected = deriveLimboResult(hmac);
        break;
      default:
        return false;
    }
  } catch {
    return false;
  }
  return expected === payload.outcome;
}

// payloadContainsSecret: safety check used by tests and by the server
// before handing a packet to a player. Serialises the packet and looks
// for the secret seed as plain text. Returns true if the secret is
// found anywhere in the packet — if that ever happens, the packet must
// NEVER be sent. (A hash of the seed is expected and is not the seed.)
export function payloadContainsSecret(
  payload: VerificationPayload,
  secretServerSeed: string,
): boolean {
  if (secretServerSeed.length === 0) {
    return false;
  }
  return JSON.stringify(payload).includes(secretServerSeed);
}
