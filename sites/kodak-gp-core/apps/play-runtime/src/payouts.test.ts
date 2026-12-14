// apps/play-runtime/src/payouts.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeMoney } from "../../../packages/money/src/money.ts";
import { InMemoryLedgerStore } from "../../../packages/ledger-events/src/events.ts";
import { AccountBook } from "./accounts.ts";
import { defaultConfig, loadConfig } from "./config.ts";
import { InMemoryOutbox } from "./outbox.ts";
import { PayoutService, SandboxPayoutExecutor, defaultDenyPolicy } from "./payouts.ts";
import type { PayoutPolicy } from "./payouts.ts";

function setup(policyOverrides?: Partial<PayoutPolicy>, configOverrides: object = {}) {
  const store = new InMemoryLedgerStore();
  const accounts = new AccountBook(store);
  accounts.createAccount("player-1");
  accounts.credit({
    accountId: "player-1",
    amount: makeMoney(1000n, "GP"),
    actor: "system",
    reason: "deposit",
    correlationId: "dep-1",
    idempotencyKey: "dep-key-1",
  });
  const policy: PayoutPolicy = {
    maxPayout: makeMoney(500n, "GP"),
    requireIdentityVerified: true,
    ...policyOverrides,
  };
  const service = new PayoutService({
    config: loadConfig({ payoutsEnabled: true, ...configOverrides }),
    policy,
    accounts,
    store,
    executor: new SandboxPayoutExecutor(),
    outbox: new InMemoryOutbox(),
  });
  return { store, accounts, service };
}

function requestInput(overrides: object = {}) {
  return {
    accountId: "player-1",
    amount: makeMoney(100n, "GP"),
    destination: "player-wallet-1",
    idempotencyKey: "pay-key-1",
    correlationId: "pay-corr-1",
    identityVerified: true,
    actor: "player-1",
    ...overrides,
  };
}

test("safe defaults: payouts are disabled unless explicitly turned on", () => {
  const config = defaultConfig();
  assert.equal(config.payoutsEnabled, false);
  assert.equal(config.sandboxMode, true);
  assert.equal(config.killSwitch, false);
  assert.equal(config.requireApprovalForPayouts, true);

  const store = new InMemoryLedgerStore();
  const service = new PayoutService({
    config, // defaults: payouts off
    policy: { maxPayout: makeMoney(500n, "GP"), requireIdentityVerified: false },
    accounts: new AccountBook(store),
    store,
    executor: new SandboxPayoutExecutor(),
    outbox: new InMemoryOutbox(),
  });
  const result = service.requestPayout(requestInput());
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.reason, "payouts-disabled");
});

test("default policy denies everything, even with payouts enabled", () => {
  const policy = defaultDenyPolicy("GP");
  assert.equal(policy.maxPayout.amount, 0n);
  const store = new InMemoryLedgerStore();
  const denying = new PayoutService({
    config: loadConfig({ payoutsEnabled: true }),
    policy,
    accounts: new AccountBook(store),
    store,
    executor: new SandboxPayoutExecutor(),
    outbox: new InMemoryOutbox(),
  });
  const result = denying.requestPayout(requestInput());
  assert.equal(result.ok, false);
  if (!result.ok && !result.blocked) assert.match(result.reason, /exceeds the configured maximum/);
});

test("kill switch blocks new requests, and blocks execution of approved payouts too", () => {
  // Part 1: requests are refused outright while the switch is on.
  const { service: killed } = setup(undefined, { killSwitch: true });
  const blocked = killed.requestPayout(requestInput({ idempotencyKey: "pay-key-2" }));
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.equal(blocked.reason, "kill-switch-active");

  // Part 2: a payout approved BEFORE the switch is pulled still cannot
  // execute after it. The config object is checked live at execute time,
  // so pulling the switch stops even already-approved payouts.
  const store = new InMemoryLedgerStore();
  const accounts = new AccountBook(store);
  accounts.createAccount("player-1");
  accounts.credit({
    accountId: "player-1",
    amount: makeMoney(1000n, "GP"),
    actor: "system",
    reason: "deposit",
    correlationId: "dep-1",
    idempotencyKey: "dep-key-1",
  });
  const config = loadConfig({ payoutsEnabled: true });
  // A plain (unfrozen) copy of the config, so the test can pull the switch
  // the way an operator would, after approval.
  const liveConfig = { ...config };
  const service = new PayoutService({
    config: liveConfig,
    policy: { maxPayout: makeMoney(500n, "GP"), requireIdentityVerified: true },
    accounts,
    store,
    executor: new SandboxPayoutExecutor(),
    outbox: new InMemoryOutbox(),
  });
  const requested = service.requestPayout(requestInput());
  assert.equal(requested.ok, true);
  if (!requested.ok || requested.duplicate) throw new Error("setup failed");
  service.approvePayout(requested.payout.id, "operator-1", "checked");
  liveConfig.killSwitch = true; // Operator pulls the kill switch.
  assert.throws(() => service.executePayout(requested.payout.id, "operator-1"), /Kill switch is on/);
  assert.equal(accounts.computeBalance("player-1", "GP").amount, 1000n, "no money moved");
});

test("policy checks: over the cap is denied, unverified identity is denied", () => {
  const { service } = setup();
  const overCap = service.requestPayout(requestInput({ amount: makeMoney(501n, "GP"), idempotencyKey: "k-cap" }));
  assert.equal(overCap.ok, false);
  if (!overCap.ok && !overCap.blocked) {
    assert.equal(overCap.payout.status, "policy_denied");
    assert.match(overCap.reason, /exceeds the configured maximum/);
  }
  const unverified = service.requestPayout(requestInput({ identityVerified: false, idempotencyKey: "k-id" }));
  assert.equal(unverified.ok, false);
  if (!unverified.ok && !unverified.blocked) {
    assert.equal(unverified.payout.status, "policy_denied");
    assert.match(unverified.reason, /identity\/compliance/);
  }
  const zero = service.requestPayout(requestInput({ amount: makeMoney(0n, "GP"), idempotencyKey: "k-zero" }));
  assert.equal(zero.ok, false);
});

test("full flow: request -> approve -> execute, and the sandbox executor never sends", () => {
  const store = new InMemoryLedgerStore();
  const accounts = new AccountBook(store);
  accounts.createAccount("player-1");
  accounts.credit({
    accountId: "player-1",
    amount: makeMoney(1000n, "GP"),
    actor: "system",
    reason: "deposit",
    correlationId: "dep-1",
    idempotencyKey: "dep-key-1",
  });
  const executor = new SandboxPayoutExecutor();
  const outbox = new InMemoryOutbox();
  const service = new PayoutService({
    config: loadConfig({ payoutsEnabled: true }),
    policy: { maxPayout: makeMoney(500n, "GP"), requireIdentityVerified: true },
    accounts,
    store,
    executor,
    outbox,
  });

  const requested = service.requestPayout(requestInput());
  assert.equal(requested.ok, true);
  if (!requested.ok || requested.duplicate) throw new Error("setup failed");
  const id = requested.payout.id;

  // Cannot execute before approval.
  assert.throws(() => service.executePayout(id, "operator-1"), /Only an approved payout/);
  // Cannot approve twice.
  const approved = service.approvePayout(id, "operator-1", "identity checked, cap ok");
  assert.equal(approved.status, "approved");
  assert.equal(approved.approval?.actor, "operator-1");
  assert.throws(() => service.approvePayout(id, "operator-1", "again"), /cannot be approved/);

  const executed = service.executePayout(id, "operator-1");
  assert.equal(executed.status, "executed");
  assert.equal(executed.execution?.sent, false, "sandbox: nothing was ever sent");
  assert.equal(accounts.computeBalance("player-1", "GP").amount, 900n, "one debit of 100 GP");
  assert.equal(executor.entries().length, 1, "executor only logged the payout");
  assert.equal(executor.entries()[0].sent, false);
  assert.equal(outbox.listPending().length, 1, "execution notice queued in the outbox");
  // Settlement + debit + deposit + settlement events are all on the ledger.
  assert.equal(store.all().some((e) => e.type === "settlement"), true);
});

test("payout idempotency: same key twice is one payout, one debit", () => {
  const { service, accounts } = setup();
  const first = service.requestPayout(requestInput());
  const second = service.requestPayout(requestInput());
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  if (!first.ok || first.duplicate || !second.ok) throw new Error("setup failed");
  assert.equal(second.duplicate, true, "second request is flagged a duplicate");
  assert.equal(first.payout.id, second.payout.id, "same payout record");
  service.approvePayout(first.payout.id, "operator-1", "ok");
  service.executePayout(first.payout.id, "operator-1");
  assert.equal(accounts.computeBalance("player-1", "GP").amount, 900n, "debited once, not twice");
});

test("execution fails cleanly when the balance no longer covers the payout", () => {
  const { service, accounts } = setup();
  const requested = service.requestPayout(requestInput());
  assert.equal(requested.ok, true);
  if (!requested.ok || requested.duplicate) throw new Error("setup failed");
  service.approvePayout(requested.payout.id, "operator-1", "ok");
  // Drain the account before execution.
  const drained = accounts.debit({
    accountId: "player-1",
    amount: makeMoney(1000n, "GP"),
    actor: "player-1",
    reason: "bet-placed",
    correlationId: "drain",
    idempotencyKey: "drain-key",
  });
  assert.equal(drained.ok, true);
  const executed = service.executePayout(requested.payout.id, "operator-1");
  assert.equal(executed.status, "failed");
  assert.equal(executed.denialReason, "insufficient-funds");
  assert.equal(accounts.computeBalance("player-1", "GP").amount, 0n);
});

test("sandboxMode off refuses execution: live payouts are not built here", () => {
  const { service } = setup(undefined, { sandboxMode: false });
  const requested = service.requestPayout(requestInput());
  assert.equal(requested.ok, true);
  if (!requested.ok || requested.duplicate) throw new Error("setup failed");
  service.approvePayout(requested.payout.id, "operator-1", "ok");
  assert.throws(() => service.executePayout(requested.payout.id, "operator-1"), /Live payout execution is not built/);
});
