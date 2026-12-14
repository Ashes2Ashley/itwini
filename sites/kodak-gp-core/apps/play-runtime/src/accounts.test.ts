// apps/play-runtime/src/accounts.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeMoney } from "../../../packages/money/src/money.ts";
import { InMemoryLedgerStore } from "../../../packages/ledger-events/src/events.ts";
import { AccountBook } from "./accounts.ts";

function fundedBook(): AccountBook {
  const book = new AccountBook(new InMemoryLedgerStore());
  book.createAccount("player-1");
  const credited = book.credit({
    accountId: "player-1",
    amount: makeMoney(1000n, "GP"),
    actor: "system",
    reason: "deposit",
    correlationId: "dep-1",
    idempotencyKey: "dep-key-1",
  });
  assert.equal(credited.ok, true);
  return book;
}

test("balance is only the sum of ledger events, never a stored number", () => {
  const book = fundedBook();
  assert.equal(book.computeBalance("player-1", "GP").amount, 1000n);
  // The only record of the money is the ledger itself.
  assert.equal(book.ledger.all().length, 1);
  assert.equal(book.ledger.all()[0].type, "credit");
});

test("debit reduces the balance and is recorded as a ledger event", () => {
  const book = fundedBook();
  const result = book.debit({
    accountId: "player-1",
    amount: makeMoney(400n, "GP"),
    actor: "player-1",
    reason: "bet-placed",
    correlationId: "bet-1",
    idempotencyKey: "bet-key-1",
  });
  assert.equal(result.ok, true);
  assert.equal(book.computeBalance("player-1", "GP").amount, 600n);
  assert.equal(book.ledger.all().length, 2);
});

test("insufficient funds: refused AND written down as a rejected ledger event", () => {
  const book = fundedBook();
  const result = book.debit({
    accountId: "player-1",
    amount: makeMoney(1001n, "GP"),
    actor: "player-1",
    reason: "bet-placed",
    correlationId: "bet-2",
    idempotencyKey: "bet-key-2",
  });
  assert.equal(result.ok, false);
  if (result.ok) return; // TypeScript narrowing; the line above already proves it.
  assert.equal(result.reason, "insufficient-funds");
  assert.equal(result.rejectionEvent.type, "rejected");
  assert.equal(result.rejectionEvent.reason, "insufficient-funds");
  // No money moved: the balance is untouched and the rejection is on record.
  assert.equal(book.computeBalance("player-1", "GP").amount, 1000n);
  assert.equal(book.ledger.all().length, 2);
  assert.equal(book.ledger.all()[1].type, "rejected");
});

test("frozen and closed accounts cannot move money either way", () => {
  const book = fundedBook();
  book.freezeAccount("player-1");
  const debit = book.debit({
    accountId: "player-1",
    amount: makeMoney(1n, "GP"),
    actor: "player-1",
    reason: "bet-placed",
    correlationId: "bet-3",
    idempotencyKey: "bet-key-3",
  });
  assert.equal(debit.ok, false);
  if (!debit.ok) assert.equal(debit.reason, "account-frozen");
  const credit = book.credit({
    accountId: "player-1",
    amount: makeMoney(1n, "GP"),
    actor: "system",
    reason: "deposit",
    correlationId: "dep-2",
    idempotencyKey: "dep-key-2",
  });
  assert.equal(credit.ok, false);
  assert.equal(book.computeBalance("player-1", "GP").amount, 1000n);

  book.reactivateAccount("player-1");
  book.closeAccount("player-1");
  const afterClose = book.debit({
    accountId: "player-1",
    amount: makeMoney(1n, "GP"),
    actor: "player-1",
    reason: "bet-placed",
    correlationId: "bet-4",
    idempotencyKey: "bet-key-4",
  });
  assert.equal(afterClose.ok, false);
  if (!afterClose.ok) assert.equal(afterClose.reason, "account-closed");
});

test("debit-before-draw: money leaves BEFORE any draw runs, and a failed draw can be refunded", () => {
  const book = fundedBook();
  const movement = {
    accountId: "player-1",
    amount: makeMoney(100n, "GP"),
    actor: "player-1",
    reason: "bet-placed",
    correlationId: "bet-5",
    idempotencyKey: "bet-key-5",
  };
  // The debit happens first. Only now may the draw run — and the balance
  // already shows the money gone, before any draw result exists.
  const debited = book.debitBeforeDraw(movement);
  assert.equal(debited.ok, true);
  assert.equal(book.computeBalance("player-1", "GP").amount, 900n);
  const drawFailed = true; // Simulate the draw failing after the debit.
  if (drawFailed) {
    const refunded = book.refundDebit(movement);
    assert.equal(refunded.ok, true);
  }
  assert.equal(book.computeBalance("player-1", "GP").amount, 1000n);
});

test("same debit sent twice with the same key applies once", () => {
  const book = fundedBook();
  const movement = {
    accountId: "player-1",
    amount: makeMoney(100n, "GP"),
    actor: "player-1",
    reason: "bet-placed",
    correlationId: "bet-6",
    idempotencyKey: "bet-key-6",
  };
  const first = book.debit(movement);
  const second = book.debit(movement);
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  if (first.ok && second.ok) assert.equal(first.event.id, second.event.id);
  assert.equal(book.computeBalance("player-1", "GP").amount, 900n, "debited once, not twice");
});

test("moving money for an account that does not exist throws", () => {
  const book = new AccountBook(new InMemoryLedgerStore());
  assert.throws(
    () =>
      book.debit({
        accountId: "ghost",
        amount: makeMoney(1n, "GP"),
        actor: "x",
        reason: "bet",
        correlationId: "c",
        idempotencyKey: "k",
      }),
    /does not exist/,
  );
});
