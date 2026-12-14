// Tests for packages/contracts/src/validate.ts.
// Run: node --test packages/contracts/src
// No network, no secrets, no live services.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  validateAgainstSchema,
  validateEnvelope,
  ENVELOPE_SCHEMA,
  type SchemaObject,
} from "./validate.ts";

const dir = dirname(fileURLToPath(import.meta.url));

function loadSchema(name: string): SchemaObject {
  return JSON.parse(readFileSync(join(dir, name), "utf8")) as SchemaObject;
}

function goodEnvelope(): Record<string, unknown> {
  return {
    serviceIdentity: "gp-storefront",
    requestId: "11111111-2222-3333-4444-555555555555",
    idempotencyKey: "order-intent-0001",
    timestamp: new Date().toISOString(),
    contractVersion: "v1",
    scope: "orders:create",
  };
}

test("valid envelope + valid CreateOrderIntent passes", () => {
  const envelope = goodEnvelope();
  assert.equal(validateEnvelope(envelope).valid, true);

  const order = {
    ...envelope,
    catalogItemId: "gift-card-10-usd",
    quotedPriceMinorUnits: 1000,
    currency: "USD",
    customerReference: "customer-123",
  };
  const schema = loadSchema("create-order-intent.schema.json");
  const result = validateAgainstSchema(order, schema);
  assert.deepEqual(result.errors, []);
  assert.equal(result.valid, true);
});

test("the inline envelope schema matches envelope.schema.json", () => {
  const fileSchema = loadSchema("envelope.schema.json");
  assert.deepEqual(
    [...(ENVELOPE_SCHEMA["required"] as string[])].sort(),
    [...(fileSchema["required"] as string[])].sort(),
  );
  assert.equal(
    (ENVELOPE_SCHEMA["properties"] as Record<string, unknown>)["contractVersion"] &&
      ((ENVELOPE_SCHEMA["properties"] as Record<string, Record<string, unknown>>)["contractVersion"]["enum"] as string[])[0],
    "v1",
  );
  assert.equal(fileSchema["$id"], "https://kodakgp.com/schemas/v1/envelope.schema.json");
});

test("missing idempotencyKey fails", () => {
  const envelope = goodEnvelope();
  delete envelope["idempotencyKey"];
  const result = validateEnvelope(envelope);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes("idempotencyKey")));
});

test("wrong contractVersion fails", () => {
  const envelope = goodEnvelope();
  envelope["contractVersion"] = "v2";
  const result = validateEnvelope(envelope);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes("contractVersion")));
});

test("timestamp outside the replay window fails", () => {
  const old = goodEnvelope();
  old["timestamp"] = "2026-01-01T00:00:00Z";
  assert.equal(validateEnvelope(old).valid, false);

  const future = goodEnvelope();
  future["timestamp"] = "2027-01-01T00:00:00Z";
  assert.equal(validateEnvelope(future).valid, false);
});

test("timestamp just inside the window passes, extra fields fail", () => {
  const fresh = goodEnvelope();
  fresh["timestamp"] = new Date(Date.now() - 60_000).toISOString();
  assert.equal(validateEnvelope(fresh).valid, true);

  const extra = goodEnvelope();
  extra["surprise"] = "nope";
  const result = validateEnvelope(extra);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes("surprise")));
});

test("every v1 contract schema has a /v1/ $id and requires the envelope fields", () => {
  for (const name of [
    "create-order-intent.schema.json",
    "record-payment-observation.schema.json",
    "get-order-status.schema.json",
    "request-payout.schema.json",
    "release-fulfill.schema.json",
  ]) {
    const schema = loadSchema(name);
    assert.ok(
      String(schema["$id"]).includes("/v1/"),
      `${name} $id must contain /v1/`,
    );
    const required = schema["required"] as string[];
    for (const field of ["serviceIdentity", "requestId", "idempotencyKey", "timestamp", "contractVersion", "scope"]) {
      assert.ok(required.includes(field), `${name} must require ${field}`);
    }
  }
});

test("CreateOrderIntent rejects a zero price and an unknown currency", () => {
  const schema = loadSchema("create-order-intent.schema.json");
  const base = { ...goodEnvelope(), catalogItemId: "x", quotedPriceMinorUnits: 1000, currency: "USD", customerReference: "c-1" };
  assert.equal(validateAgainstSchema({ ...base, quotedPriceMinorUnits: 0 }, schema).valid, false);
  assert.equal(validateAgainstSchema({ ...base, currency: "EUR" }, schema).valid, false);
});
