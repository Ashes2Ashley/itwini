// apps/play-runtime/src/outbox.ts
//
// Outbox and inbox: reliable delivery, without sending anything twice.
//
// Plain-English idea: when Play needs to tell another service something
// (for example "this payout finished"), it does not just fire off a message
// and hope. It writes the message down in the OUTBOX first, then a sender
// delivers it and marks it delivered. If delivery fails, the message stays
// in the retry list until it succeeds. If the same message is recorded
// twice with the same idempotency key, only one copy is kept.
//
// The INBOX is the mirror image for messages coming IN: when a message
// arrives, its idempotency key is checked first. A key seen before means
// "already handled" — the message is not processed a second time.

import { randomUUID } from "node:crypto";

export type OutboxStatus = "pending" | "delivered" | "failed";

export type OutboxRecord = {
  readonly id: string;
  readonly kind: string;
  readonly payload: string; // JSON text. Never put secrets in a payload.
  readonly correlationId: string;
  readonly idempotencyKey: string;
  readonly status: OutboxStatus;
  readonly attempts: number;
  readonly createdAt: string;
  readonly deliveredAt: string | null;
};

export type NewOutboxRecord = {
  readonly kind: string;
  readonly payload: string;
  readonly correlationId: string;
  readonly idempotencyKey: string;
};

/** In-memory outbox for tests and local development. Production needs a durable store. */
export class InMemoryOutbox {
  private readonly records: OutboxRecord[] = [];
  private readonly byKey = new Map<string, OutboxRecord>();

  /** Record a message for delivery. Same idempotency key twice = the original record back, one copy only. */
  record(entry: NewOutboxRecord): OutboxRecord {
    const existing = this.byKey.get(entry.idempotencyKey);
    if (existing !== undefined) return existing;
    const record: OutboxRecord = Object.freeze({
      id: randomUUID(),
      ...entry,
      status: "pending",
      attempts: 0,
      createdAt: new Date().toISOString(),
      deliveredAt: null,
    });
    this.records.push(record);
    this.byKey.set(entry.idempotencyKey, record);
    return record;
  }

  markDelivered(id: string): OutboxRecord {
    return this.update(id, { status: "delivered", deliveredAt: new Date().toISOString() });
  }

  /** Delivery failed: count the attempt and keep the record in the retry list. */
  markFailed(id: string): OutboxRecord {
    const record = this.get(id);
    return this.update(id, { status: "failed", attempts: record.attempts + 1 });
  }

  /** Everything still waiting: pending plus failed. This is the retry list. */
  listRetry(): OutboxRecord[] {
    return this.records.filter((r) => r.status === "pending" || r.status === "failed");
  }

  listPending(): OutboxRecord[] {
    return this.records.filter((r) => r.status === "pending");
  }

  get(id: string): OutboxRecord {
    const record = this.records.find((r) => r.id === id);
    if (record === undefined) throw new Error(`Outbox record "${id}" does not exist.`);
    return record;
  }

  all(): OutboxRecord[] {
    return [...this.records];
  }

  private update(id: string, patch: Partial<OutboxRecord>): OutboxRecord {
    const index = this.records.findIndex((r) => r.id === id);
    if (index === -1) throw new Error(`Outbox record "${id}" does not exist.`);
    const updated: OutboxRecord = Object.freeze({ ...this.records[index], ...patch });
    this.records[index] = updated;
    this.byKey.set(updated.idempotencyKey, updated);
    return updated;
  }
}

export type InboxRecord = {
  readonly idempotencyKey: string;
  readonly receivedAt: string;
  readonly processed: boolean;
};

/** In-memory inbox for tests and local development. Production needs a durable store. */
export class InMemoryInbox {
  private readonly records = new Map<string, InboxRecord>();

  /**
   * Record an incoming message key. Returns duplicate:true when this key
   * was already seen — the caller must NOT process the message again.
   */
  recordIfNew(idempotencyKey: string): { duplicate: boolean; record: InboxRecord } {
    const existing = this.records.get(idempotencyKey);
    if (existing !== undefined) return { duplicate: true, record: existing };
    const record: InboxRecord = Object.freeze({
      idempotencyKey,
      receivedAt: new Date().toISOString(),
      processed: false,
    });
    this.records.set(idempotencyKey, record);
    return { duplicate: false, record };
  }

  markProcessed(idempotencyKey: string): InboxRecord {
    const record = this.records.get(idempotencyKey);
    if (record === undefined) throw new Error(`Inbox key "${idempotencyKey}" was never recorded.`);
    const updated: InboxRecord = Object.freeze({ ...record, processed: true });
    this.records.set(idempotencyKey, updated);
    return updated;
  }

  has(idempotencyKey: string): boolean {
    return this.records.has(idempotencyKey);
  }
}
