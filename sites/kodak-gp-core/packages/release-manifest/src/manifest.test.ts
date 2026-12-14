// Tests for packages/release-manifest.
// Run: node --test packages/release-manifest/src
// No network, no secrets, no live services.

import test from "node:test";
import assert from "node:assert/strict";
import { buildManifest, isZeroSha, ZERO_SHA } from "./manifest.ts";
import { validateManifest } from "./validate.ts";

const REAL_SHA = "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2";

function goodManifest() {
  return buildManifest({
    healthChecks: ["https://kodakgp.com/api/health", "https://play.kodakgp.com/api/health"],
    releaseId: "release-2026-11-29-001",
    rollbackManifest: "release-2026-11-28-001",
    services: {
      "gp-storefront": { repository: "Ashes2Ashley/kodakgp", sha: REAL_SHA },
      "play-runtime": { repository: "Ashes2Ashley/kodak-play", sha: REAL_SHA, branch: "main" },
    },
  });
}

test("a well-formed manifest builds and validates as deployable", () => {
  const manifest = goodManifest();
  assert.equal(manifest.schemaVersion, 1);
  const result = validateManifest(manifest);
  assert.deepEqual(result.errors, []);
  assert.equal(result.valid, true);
  assert.equal(result.deployable, true);
});

test("zero SHA is rejected and never deployable", () => {
  assert.equal(isZeroSha(ZERO_SHA), true);
  assert.equal(isZeroSha(REAL_SHA), false);
  const manifest = goodManifest();
  manifest.services["play-runtime"].sha = ZERO_SHA;
  const result = validateManifest(manifest);
  assert.equal(result.valid, false);
  assert.equal(result.deployable, false);
  assert.ok(result.errors.some((e) => e.includes("zero SHA")));
});

test("empty SHA is rejected", () => {
  const manifest = goodManifest();
  manifest.services["gp-storefront"].sha = "";
  const result = validateManifest(manifest);
  assert.equal(result.valid, false);
  assert.equal(result.deployable, false);
});

test("missing SHA is rejected", () => {
  const manifest = goodManifest();
  const service = manifest.services["gp-storefront"] as Record<string, unknown>;
  delete service["sha"];
  const result = validateManifest(manifest);
  assert.equal(result.valid, false);
  assert.equal(result.deployable, false);
  assert.ok(result.errors.some((e) => e.includes(".sha")));
});

test("an all-zero manifest (every service zero SHA) is rejected", () => {
  const manifest = buildManifest({
    healthChecks: ["https://kodakgp.com/api/health"],
    releaseId: "zero-release",
    services: {
      "gp-storefront": { repository: "Ashes2Ashley/kodakgp", sha: ZERO_SHA },
      "play-runtime": { repository: "Ashes2Ashley/kodak-play", sha: ZERO_SHA },
    },
  });
  const result = validateManifest(manifest);
  assert.equal(result.valid, false);
  assert.equal(result.deployable, false);
  assert.equal(result.errors.filter((e) => e.includes("zero SHA")).length, 2);
});

test("missing repository, bad releaseId, bad health check, and extra fields fail", () => {
  const missingRepo = goodManifest() as unknown as Record<string, unknown>;
  const services = missingRepo["services"] as Record<string, Record<string, unknown>>;
  delete services["gp-storefront"]["repository"];
  assert.equal(validateManifest(missingRepo).valid, false);

  const badId = goodManifest();
  badId.releaseId = "bad id with spaces!";
  assert.equal(validateManifest(badId).valid, false);

  const badHealth = goodManifest();
  badHealth.healthChecks = ["not-a-url"];
  assert.equal(validateManifest(badHealth).valid, false);

  const extra = goodManifest() as unknown as Record<string, unknown>;
  extra["surprise"] = true;
  assert.equal(validateManifest(extra).valid, false);

  const shortSha = goodManifest();
  shortSha.services["gp-storefront"].sha = "abc123";
  assert.equal(validateManifest(shortSha).valid, false);
});
