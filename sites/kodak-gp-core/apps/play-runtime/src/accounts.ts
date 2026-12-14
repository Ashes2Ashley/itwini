// apps/play-runtime/src/accounts.ts
//
// Accounts: who may hold money, and how a balance is worked out.
//
// Plain-English idea: an account is just an id plus a state — active,
// frozen, or closed. There is NO stored balance number anywhere here.
// A balance is always worked out by adding up that account's ledger
// events (credits in, debits out). That way the balance can never drift
// away from the written record.
//
// The ordering rule that matters most: DEBIT BEFORE DRAW. When a player
// places a bet, the money leaves their account FIRST, and only then does
// the game draw happen. If anything crashes after the debit, the worst
// case is a debit with no draw — which can be refunded — never winnings
// created out of thin air.
//
// A refused debit is itself written down as a "rejected" ledger event, so
// there is a permanent record that the attempt happened and why.

import { makeMoney } from "../../../packages/money/src/money.ts";
import type { Money } from "../../../packages/money/src/money.ts";
import { InMemoryLedgerStore } from "../../../packages/ledger-events/src/events.ts";
import type { LedgerEvent, LedgerStore } from "../../../packages/ledger-events/src/events.ts";

export type AccountState = "active" | "frozen" | "closed";

export type Account = {
  readonly id: string;
  readonly state: AccountState;
  readonly createdAt: string;
};

export type DebitResult =
  | { readonly ok: true; readonly event: LedgerEvent }
  | { readonly ok: false; readonly reason: string; readonly rejectionEvent: LedgerEvent };

export type CreditResult =
  | { readonly ok: true; readonly event: LedgerEvent }
  | { readonly ok: false; readonly reason: string; readonly rejectionEvent: LedgerEvent };

export type MoneyMovement = {
  readonly accountId: string;
  readonly amount: Money;
  readonly actor: string;
  readonly reason: string;
  readonly correlationId: string;
  readonly idempotencyKey: string;
};

/**
 * The account book. It owns account states and every balance change, and
 * every change goes through the ledger store it was given. Pass a
 * Postgres-backed LedgerStore in production; the in-memory default is for
 * tests and local development only.
 */
export class AccountBook {
  private readonly accounts = new Map<string, Account>();
  private readonly store: LedgerStore;

  constructor(store: LedgerStore = new InMemoryLedgerStore()) {
    this.store = store;
  }

  get ledger(): LedgerStore {
    return this.store;
  }

  createAccount(id: string): Account {
    if (this.accounts.has(id)) {
      throw new Error(`Account "${id}" already exists.`);
    }
    const account: Account = Object.freeze({ id, state: "active", createdAt: new Date().toISOString() });
    this.accounts.set(id, account);
    return account;
  }

  getAccount(id: string): Account | null {
    return this.accounts.get(id) ?? null;
  }

  freezeAccount(id: string): Account {
    return this.setState(id, "frozen");
  }

  closeAccount(id: string): Account {
    return this.setState(id, "closed");
  }

  reactivateAccount(id: string): Account {
    return this.setState(id, "active");
  }

  private setState(id: string, state: AccountState): Account {
    const account = this.accounts.get(id);
    if (account === undefined) {
      throw new Error(`Account "${id}" does not exist.`);
    }
    const updated: Account = Object.freeze({ ...account, state });
    this.accounts.set(id, updated);
    return updated;
  }

  /**
   * The balance is ONLY the sum of this account's ledger events in the
   * given unit. There is no stored number to go stale or be edited.
   */
  computeBalance(accountId: string, unit: string): Money {
    let total = 0n;
    for (const event of this.store.listByAccount(accountId)) {
      if (event.amount.unit !== unit) continue;
      if (event.type === "credit" || event.type === "refund") total += event.amount.amount;
      if (event.type === "debit") total -= event.amount.amount;
      // "rejected", "settlement", "rollback", "adjustment" move no money.
    }
    return makeMoney(total, unit);
  }

  /** Money in. Only an active account can receive a credit. */
  credit(movement: MoneyMovement): CreditResult {
    const account = this.requireAccount(movement.accountId);
    if (account.state !== "active") {
      return this.reject(movement, `account-${account.state}`);
    }
    if (movement.amount.amount < 0n) {
      throw new Error("Cannot credit a negative amount. Use a debit for money out.");
    }
    const event = this.store.append({ ...movement, type: "credit" });
    return { ok: true, event };
  }

  /**
   * Money out. Refuses when the account is not active, or when the balance
   * does not cover the amount. A refusal is written down as a "rejected"
   * ledger event — the attempt is on the permanent record, but no money moves.
   */
  debit(movement: MoneyMovement): DebitResult {
    const account = this.requireAccount(movement.accountId);
    if (account.state !== "active") {
      return this.reject(movement, `account-${account.state}`);
    }
    if (movement.amount.amount < 0n) {
      throw new Error("Cannot debit a negative amount.");
    }
    const balance = this.computeBalance(movement.accountId, movement.amount.unit);
    if (balance.amount < movement.amount.amount) {
      return this.reject(movement, "insufficient-funds");
    }
    const event = this.store.append({ ...movement, type: "debit" });
    return { ok: true, event };
  }

  /**
   * DEBIT BEFORE DRAW. Call this before any game/fairness draw: the money
   * leaves the account first. Only after this returns ok:true may the draw
   * run. If the draw then fails or the round is cancelled, hand the money
   * back with refundDebit using the same correlationId.
   */
  debitBeforeDraw(movement: MoneyMovement): DebitResult {
    return this.debit(movement);
  }

  /** Hand a debited amount back, linked to the original debit by correlationId. */
  refundDebit(original: MoneyMovement): CreditResult {
    return this.credit({
      ...original,
      reason: `refund-of:${original.reason}`,
      idempotencyKey: `refund:${original.idempotencyKey}`,
    });
  }

  private requireAccount(accountId: string): Account {
    const account = this.accounts.get(accountId);
    if (account === undefined) {
      throw new Error(`Account "${accountId}" does not exist. Create it before moving money.`);
    }
    return account;
  }

  private reject(
    movement: MoneyMovement,
    reason: string,
  ): { ok: false; reason: string; rejectionEvent: LedgerEvent } {
    const rejectionEvent = this.store.append({ ...movement, type: "rejected", reason });
    return { ok: false, reason, rejectionEvent };
  }
}
