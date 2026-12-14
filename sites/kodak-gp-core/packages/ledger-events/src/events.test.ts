// packages/ledger-events/src/events.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeMoney } from "../../money/src/money.ts";
import { GENESIS_HASH, InMemoryLedgerStore, signedAmount, verifyChain } from "./events.ts";
import type { NewLedgerEvent } from "./events.ts";

function draft(overrides: Partial<NewLedgerEvent> = {}): NewLedgerEvent {
  return {
    type: "credit",
    accountId: "acct-1",
    amount: makeMoney(100n, "GP"),
    actor: "system",
    reason: "deposit",
    correlationId: "corr-1",
    idempotencyKey: "key-1",
    ...overrides,
  };
}

test("appending links each event to the previous one with a hash chain", () => {
  const store = new InMemoryLedgerStore();
  const first = store.append(draft());
  const second = store.append(draft({ type: "debit", idempotencyKey: "key-2", correlationId: "corr-2" }));
  assert.equal(first.prevHash, GENESIS_HASH);
  assert.equal(second.prevHash, first.hash);
  assert.notEqual(first.hash, second.hash);
  assert.equal(verifyChain(store.all()).ok, true);
});

test("duplicate idempotency key returns the original and applies nothing twice", () => {
  const store = new InMemoryLedgerStore();
  const first = store.append(draft());
  // Same key, but a different amount and reason: a retry must NOT apply it.
  const retry = store.append(draft({ amount: makeMoney(999n, "GP"), reason: "sneaky-double-spend" }));
  assert.equal(retry.id, first.id, "retry returns the original event");
  assert.equal(retry.amount.amount, 100n, "original amount kept, double-spend ignored");
  assert.equal(store.all().length, 1, "only one event in the ledger");
  assert.equal(signedAmount(retry), 100n);
});

test("hash-chain tamper detection: changing one event breaks the chain", () => {
  const store = new InMemoryLedgerStore();
  store.append(draft());
  store.append(draft({ type: "debit", idempotencyKey: "key-2", correlationId: "corr-2" }));
  store.append(draft({ type: "credit", idempotencyKey: "key-3", correlationId: "corr-3" }));
  assert.equal(verifyChain(store.all()).ok, true);

  // Tamper with the middle event's amount, as an attacker would.
  const tampered = store.all().map((event, i) =>
    i === 1 ? { ...event, amount: makeMoney(1n, "GP") } : event,
  );
  const result = verifyChain(tampered);
  assert.equal(result.ok, false);
  assert.equal(result.brokenAtIndex, 1, "the chain breaks exactly at the tampered event");
  assert.match(result.reason ?? "", /hash does not match/);
});

test("tampering with the link (prevHash) is also caught", () => {
  const store = new InMemoryLedgerStore();
  store.append(draft());
  store.append(draft({ idempotencyKey: "key-2", correlationId: "corr-2" }));
  const tampered = store.all().map((event, i) =>
    i === 1 ? { ...event, prevHash: "forged" } : event,
  );
  const result = verifyChain(tampered);
  assert.equal(result.ok, false);
  assert.equal(result.brokenAtIndex, 1);
});

test("signed amounts: credits add, debits subtract, rejected moves nothing", () => {
  const store = new InMemoryLedgerStore();
  const credit = store.append(draft());
  const debit = store.append(draft({ type: "debit", idempotencyKey: "key-2", correlationId: "corr-2" }));
  const rejected = store.append(draft({ type: "rejected", idempotencyKey: "key-3", correlationId: "corr-3" }));
  assert.equal(signedAmount(credit), 100n);
  assert.equal(signedAmount(debit), -100n);
  assert.equal(signedAmount(rejected), 0n);
  assert.equal(store.listByAccount("acct-1").length, 3);
  assert.equal(store.listByAccount("someone-else").length, 0);
  assert.equal(store.getByIdempotencyKey("key-2")?.id, debit.id);
  assert.equal(store.getByIdempotencyKey("nope"), null);
});

test("an empty chain verifies clean", () => {
  assert.deepEqual(verifyChain([]), { ok: true, brokenAtIndex: null, reason: null });
});
