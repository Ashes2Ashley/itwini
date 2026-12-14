// apps/play-runtime/src/reconciliation.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeMoney } from "../../../packages/money/src/money.ts";
import { InMemoryLedgerStore } from "../../../packages/ledger-events/src/events.ts";
import { reconcile, recomputeBalances } from "./reconciliation.ts";

function buildStore(): InMemoryLedgerStore {
  const store = new InMemoryLedgerStore();
  store.append({
    type: "credit",
    accountId: "alice",
    amount: makeMoney(1000n, "GP"),
    actor: "system",
    reason: "deposit",
    correlationId: "c1",
    idempotencyKey: "k1",
  });
  store.append({
    type: "debit",
    accountId: "alice",
    amount: makeMoney(250n, "GP"),
    actor: "alice",
    reason: "bet-placed",
    correlationId: "c2",
    idempotencyKey: "k2",
  });
  store.append({
    type: "credit",
    accountId: "bob",
    amount: makeMoney(500n, "GP"),
    actor: "system",
    reason: "deposit",
    correlationId: "c3",
    idempotencyKey: "k3",
  });
  return store;
}

test("recomputeBalances rebuilds every balance from the ledger alone", () => {
  const balances = recomputeBalances(buildStore(), "GP");
  assert.equal(balances.get("alice")?.amount, 750n);
  assert.equal(balances.get("bob")?.amount, 500n);
  assert.equal(balances.size, 2);
});

test("clean books: report is clean and the mismatch list is empty", () => {
  const store = buildStore();
  const report = reconcile(
    store,
    new Map([
      ["alice", makeMoney(750n, "GP")],
      ["bob", makeMoney(500n, "GP")],
    ]),
    "GP",
  );
  assert.equal(report.clean, true);
  assert.deepEqual(report.mismatches, []);
  assert.equal(report.checkedAccounts, 2);
});

test("mismatch detection: a wrong expected balance is named with the exact difference", () => {
  const store = buildStore();
  const report = reconcile(
    store,
    new Map([
      ["alice", makeMoney(700n, "GP")], // Wrong: the ledger says 750.
      ["bob", makeMoney(500n, "GP")],
    ]),
    "GP",
  );
  assert.equal(report.clean, false);
  assert.equal(report.mismatches.length, 1);
  const mismatch = report.mismatches[0];
  assert.equal(mismatch.accountId, "alice");
  assert.equal(mismatch.expected?.amount, 700n);
  assert.equal(mismatch.actual?.amount, 750n);
  assert.equal(mismatch.difference?.amount, 50n, "actual minus expected is +50");
});

test("an account with ledger money but no expected balance is flagged", () => {
  const store = buildStore();
  const report = reconcile(store, new Map([["alice", makeMoney(750n, "GP")]]), "GP");
  assert.equal(report.clean, false);
  assert.equal(report.mismatches.length, 1);
  assert.equal(report.mismatches[0].accountId, "bob");
  assert.equal(report.mismatches[0].expected, null);
});

test("an expected balance with no ledger events at all is flagged", () => {
  const store = buildStore();
  const report = reconcile(
    store,
    new Map([
      ["alice", makeMoney(750n, "GP")],
      ["bob", makeMoney(500n, "GP")],
      ["carol", makeMoney(100n, "GP")], // No events for carol.
    ]),
    "GP",
  );
  assert.equal(report.clean, false);
  assert.equal(report.mismatches.some((m) => m.accountId === "carol"), true);
});

test("zero balances on both sides are clean, not mismatches", () => {
  const store = new InMemoryLedgerStore();
  const report = reconcile(store, new Map([["nobody", makeMoney(0n, "GP")]]), "GP");
  assert.equal(report.clean, true);
});
