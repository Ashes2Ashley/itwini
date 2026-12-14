// apps/play-runtime/src/payouts.ts
//
// Payouts: money leaving the platform, with every gate in front of it.
//
// Plain-English flow:
//   request -> policy checks -> approval by a named person -> execution -> settlement event
//
// The gates, in order:
// 1. Kill switch: when it is on, nothing new can be requested and nothing
//    approved can execute. This beats every other setting.
// 2. payoutsEnabled: when off (the default), requests are refused.
// 3. Policy checks: a per-request cap, an identity/compliance check, and
//    any other rule the policy carries. ALL policy is config, and the
//    default policy DENIES everything — a payout is only possible after a
//    human has deliberately configured a policy that allows it.
// 4. Approval: a named approver must approve before execution (unless the
//    config explicitly turns that off).
// 5. Execution: the money leaves through the ledger (a debit event) and the
//    executor. The executor here is a SANDBOX: it only LOGS what it would
//    send. It never moves funds, never calls a provider, never touches a
//    real wallet.
//
// Idempotency: every payout carries an idempotency key. Requesting the
// same key twice returns the SAME payout record — one payout, one debit,
// never two.

import { randomUUID } from "node:crypto";
import { makeMoney } from "../../../packages/money/src/money.ts";
import type { Money } from "../../../packages/money/src/money.ts";
import type { LedgerStore } from "../../../packages/ledger-events/src/events.ts";
import { AccountBook } from "./accounts.ts";
import type { PlayRuntimeConfig } from "./config.ts";
import { isPayoutsAllowed } from "./config.ts";
import { InMemoryOutbox } from "./outbox.ts";

export type PayoutStatus = "requested" | "approved" | "executed" | "policy_denied" | "failed";

export type PayoutApproval = {
  readonly actor: string;
  readonly reason: string;
  readonly at: string;
};

export type PayoutExecution = {
  readonly receiptId: string;
  readonly at: string;
  /** Always false in this sandbox executor. It never sends funds. */
  readonly sent: false;
};

export type PayoutRecord = {
  readonly id: string;
  readonly accountId: string;
  readonly amount: Money;
  readonly destination: string; // Where the money would go. Never a secret: no keys or passwords here.
  readonly idempotencyKey: string;
  readonly correlationId: string;
  readonly status: PayoutStatus;
  readonly denialReason: string | null;
  readonly approval: PayoutApproval | null;
  readonly execution: PayoutExecution | null;
  readonly createdAt: string;
};

export type PayoutRequestInput = {
  readonly accountId: string;
  readonly amount: Money;
  readonly destination: string;
  readonly idempotencyKey: string;
  readonly correlationId: string;
  /** Has this account passed the identity/compliance checks? Caller supplies; policy decides. */
  readonly identityVerified: boolean;
  readonly actor: string;
};

/**
 * The payout policy. All of it is config — there are no hard-coded
 * "trusted" accounts or destinations anywhere in this file.
 * Default policy (defaultDenyPolicy): cap of zero, identity required.
 * That denies every payout until a human deliberately configures otherwise.
 */
export type PayoutPolicy = {
  /** Largest single payout allowed. A zero cap denies everything. */
  readonly maxPayout: Money;
  /** When true, identityVerified must be true or the payout is denied. */
  readonly requireIdentityVerified: boolean;
};

/** The default policy denies everything. Deliberately. */
export function defaultDenyPolicy(unit: string): PayoutPolicy {
  return Object.freeze({ maxPayout: makeMoney(0n, unit), requireIdentityVerified: true });
}

/** Check one payout request against the policy. Returns the denial reason, or null when it passes. */
export function checkPolicy(policy: PayoutPolicy, input: PayoutRequestInput): string | null {
  if (input.amount.unit !== policy.maxPayout.unit) {
    return `payout unit "${input.amount.unit}" does not match policy unit "${policy.maxPayout.unit}"`;
  }
  if (input.amount.amount <= 0n) {
    return "payout amount must be positive";
  }
  if (input.amount.amount > policy.maxPayout.amount) {
    return "payout exceeds the configured maximum";
  }
  if (policy.requireIdentityVerified && !input.identityVerified) {
    return "identity/compliance check not passed";
  }
  return null;
}

/**
 * SANDBOX executor. It ONLY LOGS what it would send and returns a receipt
 * marked sent:false. It never moves funds, never calls a provider, never
 * touches a real wallet, and makes no network calls. A real executor is a
 * separate, gated piece of work — it does not belong in this file.
 */
export type SandboxExecutionLog = {
  readonly receiptId: string;
  readonly payoutId: string;
  readonly accountId: string;
  readonly amount: Money;
  readonly destination: string;
  readonly at: string;
  readonly sent: false;
};

export class SandboxPayoutExecutor {
  private readonly log: SandboxExecutionLog[] = [];

  execute(payout: PayoutRecord): { sent: false; sandbox: true; receiptId: string } {
    const entry: SandboxExecutionLog = Object.freeze({
      receiptId: `sandbox-${randomUUID()}`,
      payoutId: payout.id,
      accountId: payout.accountId,
      amount: payout.amount,
      destination: payout.destination,
      at: new Date().toISOString(),
      sent: false,
    });
    this.log.push(entry);
    // LOG ONLY. No funds move here. No provider is called. No wallet is touched.
    return { sent: false, sandbox: true, receiptId: entry.receiptId };
  }

  /** The log of what WOULD have been sent. Inspect it in tests; never treat it as money moved. */
  entries(): SandboxExecutionLog[] {
    return [...this.log];
  }
}

export type PayoutRequestResult =
  | { readonly ok: true; readonly payout: PayoutRecord; readonly duplicate: boolean }
  | { readonly ok: false; readonly blocked: true; readonly reason: string }
  | { readonly ok: false; readonly blocked: false; readonly payout: PayoutRecord; readonly reason: string };

export type PayoutServiceDeps = {
  readonly config: PlayRuntimeConfig;
  readonly policy: PayoutPolicy;
  readonly accounts: AccountBook;
  readonly store: LedgerStore;
  readonly executor: SandboxPayoutExecutor;
  readonly outbox: InMemoryOutbox;
};

/**
 * The payout workflow. One service, one order of operations, no shortcuts:
 * request -> policy -> approval -> execution -> settlement (ledger debit).
 */
export class PayoutService {
  private readonly config: PlayRuntimeConfig;
  private readonly policy: PayoutPolicy;
  private readonly accounts: AccountBook;
  private readonly store: LedgerStore;
  private readonly executor: SandboxPayoutExecutor;
  private readonly outbox: InMemoryOutbox;
  private readonly payouts = new Map<string, PayoutRecord>();
  private readonly byKey = new Map<string, PayoutRecord>();

  constructor(deps: PayoutServiceDeps) {
    this.config = deps.config;
    this.policy = deps.policy;
    this.accounts = deps.accounts;
    this.store = deps.store;
    this.executor = deps.executor;
    this.outbox = deps.outbox;
  }

  /** Request a payout. Same idempotency key twice = the same payout, once. */
  requestPayout(input: PayoutRequestInput): PayoutRequestResult {
    const existing = this.byKey.get(input.idempotencyKey);
    if (existing !== undefined) {
      return { ok: true, payout: existing, duplicate: true };
    }
    if (this.config.killSwitch) {
      return { ok: false, blocked: true, reason: "kill-switch-active" };
    }
    if (!isPayoutsAllowed(this.config)) {
      return { ok: false, blocked: true, reason: "payouts-disabled" };
    }
    const denial = checkPolicy(this.policy, input);
    const record: PayoutRecord = Object.freeze({
      id: randomUUID(),
      accountId: input.accountId,
      amount: input.amount,
      destination: input.destination,
      idempotencyKey: input.idempotencyKey,
      correlationId: input.correlationId,
      status: denial === null ? "requested" : "policy_denied",
      denialReason: denial,
      approval: null,
      execution: null,
      createdAt: new Date().toISOString(),
    });
    this.payouts.set(record.id, record);
    this.byKey.set(input.idempotencyKey, record);
    if (denial !== null) {
      // Denied, but on the permanent record: a rejected ledger event.
      this.store.append({
        type: "rejected",
        accountId: input.accountId,
        amount: input.amount,
        actor: input.actor,
        reason: `payout-denied:${denial}`,
        correlationId: input.correlationId,
        idempotencyKey: `payout-denied:${input.idempotencyKey}`,
      });
      return { ok: false, blocked: false, payout: record, reason: denial };
    }
    return { ok: true, payout: record, duplicate: false };
  }

  getPayout(id: string): PayoutRecord | null {
    return this.payouts.get(id) ?? null;
  }

  /** A named person approves. Only a "requested" payout can be approved. */
  approvePayout(id: string, actor: string, reason: string): PayoutRecord {
    const payout = this.requirePayout(id);
    if (payout.status !== "requested") {
      throw new Error(`Payout ${id} is ${payout.status} and cannot be approved.`);
    }
    const updated: PayoutRecord = Object.freeze({
      ...payout,
      status: "approved",
      approval: Object.freeze({ actor, reason, at: new Date().toISOString() }),
    });
    this.payouts.set(id, updated);
    this.byKey.set(updated.idempotencyKey, updated);
    return updated;
  }

  /**
   * Execute an approved payout. The kill switch is checked AGAIN here, so
   * pulling it stops even payouts that were already approved. The money
   * leaves through the ledger (a debit event with the payout's own
   * idempotency key, so a retried execution can never debit twice), and
   * the sandbox executor only logs what it would have sent.
   */
  executePayout(id: string, actor: string): PayoutRecord {
    const payout = this.requirePayout(id);
    if (payout.status !== "approved") {
      throw new Error(`Payout ${id} is ${payout.status}. Only an approved payout can execute.`);
    }
    if (this.config.killSwitch) {
      throw new Error("Kill switch is on. Approved payouts cannot execute while it is on.");
    }
    if (!this.config.sandboxMode) {
      throw new Error(
        "Live payout execution is not built. sandboxMode must stay true until the release gates + legal/compliance approval are met.",
      );
    }
    const debit = this.accounts.debit({
      accountId: payout.accountId,
      amount: payout.amount,
      actor,
      reason: `payout-executed:${payout.id}`,
      correlationId: payout.correlationId,
      idempotencyKey: `payout:${payout.idempotencyKey}`,
    });
    if (!debit.ok) {
      const failed: PayoutRecord = Object.freeze({ ...payout, status: "failed", denialReason: debit.reason });
      this.payouts.set(id, failed);
      this.byKey.set(failed.idempotencyKey, failed);
      return failed;
    }
    const result = this.executor.execute(payout);
    const executed: PayoutRecord = Object.freeze({
      ...payout,
      status: "executed",
      execution: Object.freeze({ receiptId: result.receiptId, at: new Date().toISOString(), sent: false }),
    });
    this.payouts.set(id, executed);
    this.byKey.set(executed.idempotencyKey, executed);
    this.store.append({
      type: "settlement",
      accountId: payout.accountId,
      amount: payout.amount,
      actor,
      reason: `payout-settled:${payout.id}`,
      correlationId: payout.correlationId,
      idempotencyKey: `payout-settlement:${payout.idempotencyKey}`,
    });
    this.outbox.record({
      kind: "payout-executed",
      payload: JSON.stringify({ payoutId: payout.id, receiptId: result.receiptId, sandbox: true }),
      correlationId: payout.correlationId,
      idempotencyKey: `outbox:payout:${payout.idempotencyKey}`,
    });
    return executed;
  }

  private requirePayout(id: string): PayoutRecord {
    const payout = this.payouts.get(id);
    if (payout === undefined) throw new Error(`Payout "${id}" does not exist.`);
    return payout;
  }
}
