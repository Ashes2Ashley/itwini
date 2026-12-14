// Tests for the redaction helper. Run with: node --test packages/observability/src
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { redact, redactToJson, REDACTED } from "./index.ts";

describe("redact", () => {
  it("replaces token, secret, password, apiKey, seed, and card values", () => {
    const input = {
      token: "should-never-appear",
      secret: "should-never-appear",
      password: "should-never-appear",
      apiKey: "should-never-appear",
      seed: "should-never-appear",
      card: "should-never-appear",
      username: "brandon",
    };
    const out = redact(input) as Record<string, unknown>;
    assert.equal(out.token, REDACTED);
    assert.equal(out.secret, REDACTED);
    assert.equal(out.password, REDACTED);
    assert.equal(out.apiKey, REDACTED);
    assert.equal(out.seed, REDACTED);
    assert.equal(out.card, REDACTED);
    assert.equal(out.username, "brandon");
  });

  it("matches sensitive keys case-insensitively and as suffixes", () => {
    const out = redact({ TOKEN: "x", clientSecret: "x", api_key: "x" }) as Record<string, unknown>;
    assert.equal(out.TOKEN, REDACTED);
    assert.equal(out.clientSecret, REDACTED);
    assert.equal(out.api_key, REDACTED);
  });

  it("redacts nested objects and arrays", () => {
    const out = redact({ order: { payment: { token: "x" } }, items: [{ secret: "x" }] }) as {
      order: { payment: { token: string } };
      items: Array<{ secret: string }>;
    };
    assert.equal(out.order.payment.token, REDACTED);
    assert.equal(out.items[0].secret, REDACTED);
  });

  it("does not change the input object", () => {
    const input = { token: "original" };
    redact(input);
    assert.equal(input.token, "original");
  });

  it("redactToJson returns JSON with no secret value in it", () => {
    const json = redactToJson({ token: "should-never-appear", ok: true });
    assert.equal(json.includes("should-never-appear"), false);
    assert.equal(json.includes(REDACTED), true);
  });
});
