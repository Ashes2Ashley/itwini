// packages/money/src/money.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  add,
  compare,
  divideHalfUp,
  formatMoney,
  formatMoneyWithUnit,
  isEqual,
  isNegative,
  isPositive,
  isZero,
  makeMoney,
  parseMoney,
  requireNonNegative,
  roundHalfUp,
  subtract,
  zeroMoney,
} from "./money.ts";

test("the classic float trap: 0.1 + 0.2 is exact here, and broken as floats", () => {
  // Plain JavaScript floats get this wrong. That is the whole reason this
  // package exists, so the test proves the float version fails first.
  assert.notEqual(0.1 + 0.2, 0.3, "floats really do get 0.1 + 0.2 wrong");
  const a = parseMoney("0.10", "USD-minor");
  const b = parseMoney("0.20", "USD-minor");
  assert.equal(formatMoney(add(a, b)), "0.30");
  assert.equal(formatMoney(add(a, b)), "0.30");
  assert.ok(isEqual(add(a, b), parseMoney("0.30", "USD-minor")));
});

test("add and subtract keep whole units exact, even for huge amounts", () => {
  const big = parseMoney("9007199254740993.00", "USD-minor"); // Bigger than a float can count exactly.
  const one = parseMoney("0.01", "USD-minor");
  assert.equal(formatMoney(add(big, one)), "9007199254740993.01");
  assert.equal(formatMoney(subtract(big, one)), "9007199254740992.99");
  assert.equal(formatMoney(add(makeMoney(1000n, "GP"), makeMoney(2500n, "GP"))), "35.00");
});

test("mixing units throws instead of silently corrupting a balance", () => {
  assert.throws(() => add(makeMoney(1n, "GP"), makeMoney(1n, "USD-minor")), /mix units/);
  assert.throws(() => subtract(makeMoney(1n, "GP"), makeMoney(1n, "USD-minor")), /mix units/);
  assert.throws(() => compare(makeMoney(1n, "GP"), makeMoney(1n, "USD-minor")), /mix units/);
});

test("compare, isZero, isNegative, isPositive", () => {
  assert.equal(compare(makeMoney(2n, "GP"), makeMoney(3n, "GP")), -1);
  assert.equal(compare(makeMoney(3n, "GP"), makeMoney(3n, "GP")), 0);
  assert.equal(compare(makeMoney(4n, "GP"), makeMoney(3n, "GP")), 1);
  assert.ok(isZero(zeroMoney("GP")));
  assert.ok(!isZero(makeMoney(1n, "GP")));
  assert.ok(isNegative(makeMoney(-5n, "GP")));
  assert.ok(!isNegative(makeMoney(0n, "GP")));
  assert.ok(isPositive(makeMoney(5n, "GP")));
});

test("negative guard throws where a negative amount makes no sense", () => {
  assert.throws(() => requireNonNegative(makeMoney(-1n, "GP"), "a deposit"), /must not be negative/);
  assert.doesNotThrow(() => requireNonNegative(makeMoney(0n, "GP"), "a deposit"));
  assert.doesNotThrow(() => requireNonNegative(makeMoney(1n, "GP"), "a deposit"));
});

test("parse and format round-trip, including whole GP with zero minor digits", () => {
  assert.equal(formatMoney(parseMoney("12.34", "USD-minor")), "12.34");
  assert.equal(formatMoney(parseMoney("12", "USD-minor")), "12.00");
  assert.equal(formatMoney(parseMoney("0.01", "USD-minor")), "0.01");
  assert.equal(formatMoneyWithUnit(parseMoney("12.34", "USD-minor")), "12.34 USD-minor");
  assert.equal(formatMoney(parseMoney("42", "GP", 0), 0), "42");
  assert.equal(formatMoney(parseMoney("-5.50", "USD-minor")), "-5.50");
});

test("parse refuses bad text and refuses to silently drop money", () => {
  assert.throws(() => parseMoney("abc", "GP"), /Cannot parse/);
  assert.throws(() => parseMoney("1.234", "USD-minor"), /Too many digits/);
  assert.throws(() => parseMoney("12.34.56", "GP"), /Cannot parse/);
  assert.throws(() => parseMoney("", "GP"), /Cannot parse/);
  assert.throws(() => parseMoney("12.34", "bad unit!"), /Invalid unit/);
});

test("half-up rounding: exact halves round away from zero", () => {
  assert.equal(roundHalfUp(5n, 2n), 3n); // 2.5 -> 3
  assert.equal(roundHalfUp(-5n, 2n), -3n); // -2.5 -> -3
  assert.equal(roundHalfUp(3n, 2n), 2n); // 1.5 -> 2
  assert.equal(roundHalfUp(4n, 2n), 2n); // exact, no rounding
  assert.equal(roundHalfUp(1n, 3n), 0n); // 0.33 -> 0
  assert.equal(roundHalfUp(2n, 3n), 1n); // 0.67 -> 1
  assert.throws(() => roundHalfUp(1n, 0n), /divide by zero/);
  assert.equal(formatMoney(divideHalfUp(parseMoney("10.00", "USD-minor"), 4n)), "2.50");
  assert.equal(formatMoney(divideHalfUp(parseMoney("10.01", "USD-minor"), 2n)), "5.01"); // 5.005 -> 5.01
});

test("money values are frozen: adding never changes the original", () => {
  const original = makeMoney(10n, "GP");
  const sum = add(original, makeMoney(5n, "GP"));
  assert.equal(original.amount, 10n);
  assert.equal(sum.amount, 15n);
  assert.ok(Object.isFrozen(original));
});
