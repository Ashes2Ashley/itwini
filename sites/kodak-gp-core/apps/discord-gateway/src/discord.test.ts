// Tests for apps/discord-gateway.
// Run: node --test apps/discord-gateway/src
// No network, no secrets, no live Discord connection.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { handleCommand, isAllowedCommand, ALLOWED_COMMANDS, DENIED_COMMANDS } from "./commands.ts";

test("allowlisted commands are allowed: status, support-link, ticket-create", () => {
  for (const command of ["status", "support-link", "ticket-create"]) {
    const result = handleCommand(command);
    assert.equal(result.allowed, true, command);
    assert.ok(result.reply.length > 0);
    assert.equal(isAllowedCommand(command), true);
  }
  assert.deepEqual([...ALLOWED_COMMANDS], ["status", "support-link", "ticket-create"]);
});

test("denied commands are refused, never executed", () => {
  for (const command of ["balance", "payout", "credit", "rain", "ban", "tip", "withdraw", "deposit", "settle", "refund"]) {
    const result = handleCommand(command);
    assert.equal(result.allowed, false, command);
    assert.ok(result.reply.includes("can't do that"), command);
    assert.equal(isAllowedCommand(command), false);
  }
  assert.ok((DENIED_COMMANDS as readonly string[]).includes("balance"));
  assert.ok((DENIED_COMMANDS as readonly string[]).includes("payout"));
  assert.ok((DENIED_COMMANDS as readonly string[]).includes("credit"));
  assert.ok((DENIED_COMMANDS as readonly string[]).includes("rain"));
  assert.ok((DENIED_COMMANDS as readonly string[]).includes("ban"));
  assert.ok((DENIED_COMMANDS as readonly string[]).includes("tip"));
});

test("unknown commands are refused safely", () => {
  const result = handleCommand("do-something-secret");
  assert.equal(result.allowed, false);
  assert.ok(result.reply.includes("don't recognise"));
});

test("command matching ignores case, whitespace, and a leading ! or /", () => {
  assert.equal(handleCommand("  STATUS ").allowed, true);
  assert.equal(handleCommand("!balance").allowed, false);
  assert.equal(handleCommand("/payout").allowed, false);
});

test("no balance function exists in this package", () => {
  const srcDir = dirname(fileURLToPath(import.meta.url));
  const forbiddenNames = [
    "getBalance",
    "checkBalance",
    "fetchBalance",
    "sendPayout",
    "issueCredit",
    "giveRain",
    "sendTip",
    "banUser",
    "updateBalance",
  ];
  for (const file of ["commands.ts", "index.ts"]) {
    const text = readFileSync(join(srcDir, file), "utf8");
    for (const name of forbiddenNames) {
      assert.ok(!text.includes(name), `${file} must not contain ${name}`);
    }
    // No plugin loader, no dynamic code loading, no eval.
    assert.ok(!text.includes("import("), `${file} must not use dynamic import`);
    assert.ok(!text.includes("eval("), `${file} must not use eval`);
    assert.ok(!text.includes("Function("), `${file} must not use the Function constructor`);
  }
  // The exported surface has no money function either.
  const exported = ["handleCommand", "isAllowedCommand", "ALLOWED_COMMANDS", "DENIED_COMMANDS"];
  for (const name of exported) {
    assert.ok(!/balance|payout|credit|rain|tip|ban/i.test(name), `${name} must not be a money function`);
  }
});
