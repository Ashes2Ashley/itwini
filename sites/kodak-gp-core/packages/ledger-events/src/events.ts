// packages/ledger-events/src/events.ts
//
// The ledger: the one true record of every balance change.
//
// Plain-English idea: nobody ever edits a balance number directly. Every
// change to anyone's money is written down as one "ledger event" in a list
// that only ever grows — nothing is edited or deleted afterwards. A balance
// is not a stored number; it is the sum of that account's events.
//
// Each event is chained to the one before it with a SHA-256 hash (a
// fingerprint). If anyone changes an old event, its fingerprint stops
// matching and the whole chain after it breaks. That is how tampering is
// caught.
//
// Every event carries:
// - actor: who or what caused it (a player id, "system", an operator id)
// - reason: why, in plain words ("deposit", "bet-placed", "insufficient-funds")
// - correlationId: links events that belong to one action (one bet, one payout)
// - idempotencyKey: a unique key for the action. Sending the same action
//   twice with the same key applies it ONCE — the second attempt just gets
//   the original event back.
//
// NOTE FOR PRODUCTION: the in-memory store below is for tests and local
// development only. Production MUST use a durable Postgres-backed store
// that implements the same LedgerStore interface. The interface is the
// contract; the storage behind it is replaceable. Do NOT build the Postgres
// adapter in this workstream.

import { createHash, randomUUID } from "node:crypto";
import type { Money } from "../../money/src/money.ts";

/** Kinds of ledger event. Money only moves on "credit" and "debit". */
export type LedgerEventType =
  | "credit" // Money in. Adds to the balance.
  | "debit" // Money out. Subtracts from the balance.
  | "rejected" // A refused action, written down for the audit trail. Moves no money.
  | "settlement" // A bet settled. Record only; the money moved on debit/credit events.
  | "refund" // Money returned. Adds to the balance.
  | "rollback" // A cancelled action undone. Record only.
  | "adjustment"; // Operator correction. Must still go through review; never silent.

export type LedgerEvent = {
  readonly id: string;
  readonly type: LedgerEventType;
  readonly accountId: string;
  readonly amount: Money; // Always zero or positive. The type decides the direction.
  readonly actor: string;
  readonly reason: string;
  readonly correlationId: string;
  readonly idempotencyKey: string;
  readonly createdAt: string; // ISO date-time string.
  readonly prevHash: string; // Hash of the previous event, or "GENESIS" for the first.
  readonly hash: string; // SHA-256 fingerprint of this event plus prevHash.
};

/** Everything a caller supplies to append an event. Id, time, and hashes are filled in by the store. */
export type NewLedgerEvent = {
  readonly type: LedgerEventType;
  readonly accountId: string;
  readonly amount: Money;
  readonly actor: string;
  readonly reason: string;
  readonly correlationId: string;
  readonly idempotencyKey: string;
};

export const GENESIS_HASH = "GENESIS";

/** +1 for money in, -1 for money out, 0 for record-only events. */
export function signedDirection(type: LedgerEventType): 1n | -1n | 0n {
  if (type === "credit" || type === "refund") return 1n;
  if (type === "debit") return -1n;
  return 0n;
}

/** The signed whole-unit change one event makes to a balance. */
export function signedAmount(event: LedgerEvent): bigint {
  return signedDirection(event.type) * event.amount.amount;
}

/**
 * Fingerprint for one event. The fields are written out in a fixed order so
 * the same event always produces the same hash, on any machine.
 */
export function computeEventHash(prevHash: string, event: Omit<LedgerEvent, "id" | "hash" | "prevHash" | "createdAt"> & { createdAt: string }): string {
  const canonical = JSON.stringify({
    accountId: event.accountId,
    actor: event.actor,
    amount: event.amount.amount.toString(),
    correlationId: event.correlationId,
    createdAt: event.createdAt,
    idempotencyKey: event.idempotencyKey,
    prevHash,
    reason: event.reason,
    type: event.type,
    unit: event.amount.unit,
  });
  return createHash("sha256").update(canonical).digest("hex");
}

/**
 * Check a whole chain. Returns ok:true when every fingerprint matches and
 * every event points at the one before it. If anything was changed after
 * the fact, returns ok:false and the position where the chain first breaks.
 */
export function verifyChain(events: ReadonlyArray<LedgerEvent>): {
  ok: boolean;
  brokenAtIndex: number | null;
  reason: string | null;
} {
  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    const expectedPrev = i === 0 ? GENESIS_HASH : events[i - 1].hash;
    if (event.prevHash !== expectedPrev) {
      return { ok: false, brokenAtIndex: i, reason: `prevHash does not match the previous event's hash` };
    }
    const recomputed = computeEventHash(event.prevHash, {
      accountId: event.accountId,
      actor: event.actor,
      amount: event.amount,
      correlationId: event.correlationId,
      createdAt: event.createdAt,
      idempotencyKey: event.idempotencyKey,
      reason: event.reason,
      type: event.type,
    });
    if (recomputed !== event.hash) {
      return { ok: false, brokenAtIndex: i, reason: `hash does not match the event's contents` };
    }
  }
  return { ok: true, brokenAtIndex: null, reason: null };
}

/**
 * The storage contract. Any store — in-memory for tests, Postgres in
 * production — must behave exactly like this, including the idempotency
 * rule: appending with a duplicate idempotencyKey returns the ORIGINAL
 * event and applies nothing twice.
 */
export interface LedgerStore {
  append(event: NewLedgerEvent): LedgerEvent;
  listByAccount(accountId: string): LedgerEvent[];
  getByIdempotencyKey(idempotencyKey: string): LedgerEvent | null;
  all(): LedgerEvent[];
}

/**
 * In-memory store for tests and local development ONLY.
 * Production needs a durable Postgres-backed store implementing LedgerStore.
 */
export class InMemoryLedgerStore implements LedgerStore {
  private readonly events: LedgerEvent[] = [];
  private readonly byKey = new Map<string, LedgerEvent>();

  append(draft: NewLedgerEvent): LedgerEvent {
    const existing = this.byKey.get(draft.idempotencyKey);
    if (existing !== undefined) {
      // Same action sent twice: hand back the original, apply nothing twice.
      return existing;
    }
    const createdAt = new Date().toISOString();
    const prevHash = this.events.length === 0 ? GENESIS_HASH : this.events[this.events.length - 1].hash;
    const hash = computeEventHash(prevHash, { ...draft, createdAt });
    const event: LedgerEvent = Object.freeze({
      id: randomUUID(),
      ...draft,
      createdAt,
      prevHash,
      hash,
    });
    this.events.push(event);
    this.byKey.set(draft.idempotencyKey, event);
    return event;
  }

  listByAccount(accountId: string): LedgerEvent[] {
    return this.events.filter((event) => event.accountId === accountId);
  }

  getByIdempotencyKey(idempotencyKey: string): LedgerEvent | null {
    return this.byKey.get(idempotencyKey) ?? null;
  }

  all(): LedgerEvent[] {
    return [...this.events];
  }
}
