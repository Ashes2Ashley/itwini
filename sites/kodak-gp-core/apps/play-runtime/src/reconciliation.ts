// apps/play-runtime/src/reconciliation.ts
//
// Reconciliation: prove the books add up, from scratch, every time.
//
// Plain-English idea: take every account's balance and work it out again
// from the raw ledger events — never trusting a stored number — then compare
// it with the balance you expected. If everything matches, the report is
// clean and the mismatch list is empty. If anything differs, the report
// names the account, the expected amount, the actual amount, and the exact
// difference, so a human can find the problem.

import { makeMoney } from "../../../packages/money/src/money.ts";
import type { Money } from "../../../packages/money/src/money.ts";
import { subtract } from "../../../packages/money/src/money.ts";
import type { LedgerStore } from "../../../packages/ledger-events/src/events.ts";

export type BalanceMismatch = {
  readonly accountId: string;
  readonly unit: string;
  readonly expected: Money | null; // null when no balance was expected for this account.
  readonly actual: Money | null;
  readonly difference: Money | null; // actual minus expected. null when not comparable.
  readonly note: string; // Plain words about what is wrong.
};

export type ReconciliationReport = {
  readonly clean: boolean;
  readonly checkedAccounts: number;
  readonly mismatches: ReadonlyArray<BalanceMismatch>;
  readonly generatedAt: string;
};

/**
 * Work out every account's balance from scratch, from the ledger events.
 * Returns one entry per account in the given unit.
 */
export function recomputeBalances(store: LedgerStore, unit: string): Map<string, Money> {
  const totals = new Map<string, bigint>();
  for (const event of store.all()) {
    if (event.amount.unit !== unit) continue;
    const current = totals.get(event.accountId) ?? 0n;
    if (event.type === "credit" || event.type === "refund") totals.set(event.accountId, current + event.amount.amount);
    if (event.type === "debit") totals.set(event.accountId, current - event.amount.amount);
  }
  const result = new Map<string, Money>();
  for (const [accountId, total] of totals) result.set(accountId, makeMoney(total, unit));
  return result;
}

/**
 * Compare recomputed balances against the expected ones.
 * `expected` maps account id -> expected balance. An account that appears
 * in the ledger with a non-zero balance but has no expected entry is
 * reported too — an unexpected balance is a finding, not a pass.
 */
export function reconcile(
  store: LedgerStore,
  expected: ReadonlyMap<string, Money>,
  unit: string,
): ReconciliationReport {
  const actual = recomputeBalances(store, unit);
  const mismatches: BalanceMismatch[] = [];
  const checked = new Set<string>([...expected.keys(), ...actual.keys()]);

  for (const accountId of checked) {
    const expectedBalance = expected.get(accountId) ?? null;
    const actualBalance = actual.get(accountId) ?? null;
    if (expectedBalance === null && actualBalance !== null && actualBalance.amount !== 0n) {
      mismatches.push({
        accountId,
        unit,
        expected: null,
        actual: actualBalance,
        difference: actualBalance,
        note: "Account has a balance in the ledger but no expected balance was given.",
      });
      continue;
    }
    if (expectedBalance !== null && actualBalance !== null && expectedBalance.amount !== actualBalance.amount) {
      mismatches.push({
        accountId,
        unit,
        expected: expectedBalance,
        actual: actualBalance,
        difference: subtract(actualBalance, expectedBalance),
        note: "Recomputed balance does not match the expected balance.",
      });
      continue;
    }
    if (expectedBalance !== null && actualBalance === null && expectedBalance.amount !== 0n) {
      mismatches.push({
        accountId,
        unit,
        expected: expectedBalance,
        actual: null,
        difference: makeMoney(-expectedBalance.amount, unit),
        note: "Expected a balance but the account has no ledger events in this unit.",
      });
    }
  }

  return Object.freeze({
    clean: mismatches.length === 0,
    checkedAccounts: checked.size,
    mismatches: Object.freeze(mismatches),
    generatedAt: new Date().toISOString(),
  });
}
