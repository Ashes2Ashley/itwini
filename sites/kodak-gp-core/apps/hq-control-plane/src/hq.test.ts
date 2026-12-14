// Tests for apps/hq-control-plane.
// Run: node --test apps/hq-control-plane/src
// No network, no secrets, no live services. Health tests use fake fetchers.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { buildManifest } from "../../../packages/release-manifest/src/manifest.ts";
import { validateReleaseManifest, recordApproval, planRollback } from "./manifests.ts";
import { verifyRelease, type ExpectedRelease } from "./health.ts";

const SHA = "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2";
const ZERO_SHA = "0000000000000000000000000000000000000000";

function manifest(releaseId: string) {
  return buildManifest({
    healthChecks: ["https://kodakgp.com/api/health"],
    releaseId,
    services: { "play-runtime": { repository: "Ashes2Ashley/kodak-play", sha: SHA } },
  });
}

test("HQ accepts a valid manifest and rejects a zero-SHA one (shared validator)", () => {
  assert.equal(validateReleaseManifest(manifest("release-001")).valid, true);
  const zero = manifest("release-002");
  zero.services["play-runtime"].sha = ZERO_SHA;
  const result = validateReleaseManifest(zero);
  assert.equal(result.valid, false);
  assert.equal(result.deployable, false);
});

test("HQ records an approval entry for a valid manifest", () => {
  const entry = recordApproval(manifest("release-001"), "Brandon", "approved", "Staging checks passed.");
  assert.equal(entry.manifestReleaseId, "release-001");
  assert.equal(entry.approver, "Brandon");
  assert.equal(entry.decision, "approved");
  assert.ok(entry.timestamp.length > 0);
});

test("HQ refuses to record an approval for an invalid manifest", () => {
  const zero = manifest("release-002");
  zero.services["play-runtime"].sha = ZERO_SHA;
  assert.throws(() => recordApproval(zero, "Brandon", "approved"));
});

test("HQ produces a rollback PLAN but never applies a rollback", () => {
  const plan = planRollback(manifest("release-002"), manifest("release-001"));
  assert.equal(plan.planForReleaseId, "release-002");
  assert.equal(plan.previousReleaseId, "release-001");
  assert.equal(plan.executedBy, "human-operator-following-this-plan");
  assert.equal(plan.steps.length, 5);
  assert.ok(plan.steps.every((s) => s.action.length > 0 && s.verify.length > 0));
  // The plan object carries no function, handle, or flag that could apply it.
  assert.equal(typeof (plan as Record<string, unknown>)["apply"], "undefined");
  assert.equal(typeof (plan as Record<string, unknown>)["execute"], "undefined");
});

test("no function in this package performs any write to balances, auth, or settlement", () => {
  // Source-level guard: the HQ sources must not contain the write verbs
  // that would mutate app state. If a future edit adds one, this test fails.
  const srcDir = dirname(fileURLToPath(import.meta.url));
  const forbidden = [
    "updateBalance",
    "creditWallet",
    "debitWallet",
    "setBalance",
    "settlePayment",
    "sendFunds",
    "transferFunds",
    "writeBalance",
    "mutateBalance",
  ];
  for (const file of ["manifests.ts", "health.ts", "index.ts"]) {
    const text = readFileSync(join(srcDir, file), "utf8");
    for (const word of forbidden) {
      assert.ok(!text.includes(word), `${file} must not contain ${word}`);
    }
  }
  // And the exported surface offers no such function either.
  const exports = ["validateReleaseManifest", "recordApproval", "planRollback", "verifyRelease", "verifyAllHealth"];
  for (const name of exports) {
    assert.ok(!/balance|settle|credit|debit|payout/i.test(name), `${name} must not be a money function`);
  }
});

test("health verification passes on matching signed metadata (fake fetcher)", async () => {
  const expected: ExpectedRelease = { contractVersion: "v1", releaseId: "release-001", schemaVersion: 1, sha: SHA };
  const result = await verifyRelease(
    async () => ({
      body: { contractVersion: "v1", releaseId: "release-001", schemaVersion: 1, sha: SHA, signature: "sig-placeholder-in-test-only" },
      status: 200,
    }),
    "https://play.kodakgp.com/api/health",
    expected,
  );
  assert.equal(result.ok, true);
  assert.deepEqual(result.errors, []);
});

test("health verification fails closed on mismatch, missing signature, and unreachable endpoint", async () => {
  const expected: ExpectedRelease = { contractVersion: "v1", releaseId: "release-001", schemaVersion: 1, sha: SHA };
  const wrong = await verifyRelease(
    async () => ({
      body: { contractVersion: "v1", releaseId: "release-999", schemaVersion: 1, sha: SHA, signature: "sig" },
      status: 200,
    }),
    "https://play.kodakgp.com/api/health",
    expected,
  );
  assert.equal(wrong.ok, false);

  const unsigned = await verifyRelease(
    async () => ({
      body: { contractVersion: "v1", releaseId: "release-001", schemaVersion: 1, sha: SHA },
      status: 200,
    }),
    "https://play.kodakgp.com/api/health",
    expected,
  );
  assert.equal(unsigned.ok, false);

  const down = await verifyRelease(
    async () => {
      throw new Error("connection refused");
    },
    "https://play.kodakgp.com/api/health",
    expected,
  );
  assert.equal(down.ok, false);
  assert.equal(down.releaseId, null);
});
