// apps/play-runtime/src/outbox.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { InMemoryInbox, InMemoryOutbox } from "./outbox.ts";

test("outbox: record, deliver, and the retry list empties", () => {
  const outbox = new InMemoryOutbox();
  const first = outbox.record({
    kind: "payout-executed",
    payload: JSON.stringify({ payoutId: "p-1" }),
    correlationId: "corr-1",
    idempotencyKey: "out-1",
  });
  assert.equal(first.status, "pending");
  assert.equal(first.attempts, 0);
  assert.equal(outbox.listRetry().length, 1);

  const failed = outbox.markFailed(first.id);
  assert.equal(failed.status, "failed");
  assert.equal(failed.attempts, 1);
  assert.equal(outbox.listRetry().length, 1, "failed stays in the retry list");

  const delivered = outbox.markDelivered(first.id);
  assert.equal(delivered.status, "delivered");
  assert.notEqual(delivered.deliveredAt, null);
  assert.equal(outbox.listRetry().length, 0, "delivered leaves the retry list");
  assert.equal(outbox.listPending().length, 0);
});

test("outbox: same idempotency key twice keeps one copy", () => {
  const outbox = new InMemoryOutbox();
  const entry = {
    kind: "payout-executed",
    payload: JSON.stringify({ payoutId: "p-1" }),
    correlationId: "corr-1",
    idempotencyKey: "out-dup",
  };
  const first = outbox.record(entry);
  const second = outbox.record(entry);
  assert.equal(first.id, second.id);
  assert.equal(outbox.all().length, 1);
});

test("outbox: marking an unknown record throws", () => {
  const outbox = new InMemoryOutbox();
  assert.throws(() => outbox.markDelivered("nope"), /does not exist/);
  assert.throws(() => outbox.markFailed("nope"), /does not exist/);
});

test("inbox: first sight is new, second sight is a duplicate that must not be reprocessed", () => {
  const inbox = new InMemoryInbox();
  const first = inbox.recordIfNew("in-1");
  assert.equal(first.duplicate, false);
  assert.equal(first.record.processed, false);
  const second = inbox.recordIfNew("in-1");
  assert.equal(second.duplicate, true);
  assert.equal(second.record.idempotencyKey, "in-1");
  assert.equal(inbox.has("in-1"), true);
  assert.equal(inbox.has("never-seen"), false);
  const processed = inbox.markProcessed("in-1");
  assert.equal(processed.processed, true);
  assert.throws(() => inbox.markProcessed("never-seen"), /never recorded/);
});
