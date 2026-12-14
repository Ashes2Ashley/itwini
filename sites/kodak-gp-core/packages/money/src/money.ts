// packages/money/src/money.ts
//
// Whole-unit money for Kodak Play.
//
// Plain-English idea: money is NEVER a decimal number like 12.34 in this
// codebase. It is always a whole count of the smallest unit (for example
// "minor units" of a currency, or whole GP). A price of 12.34 is stored as
// the whole number 1234. That is the only way to make sure 0.1 + 0.2 comes
// out exactly right instead of 0.30000000000000004.
//
// Rules this file enforces:
// - Amounts are bigint (exact whole numbers). Float math is impossible here
//   because bigint refuses to mix with decimals.
// - A Money value always carries its unit code with it ("GP", "USD-minor").
//   You cannot add GP to USD-minor by accident: mixing units throws.
// - Money values are frozen (read-only). Adding never changes the original;
//   it returns a new Money value.
// - No randomness anywhere in this file. Nothing here needs a random number.
//
// Rounding rule (half-up): when a division does not come out whole, a
// leftover of exactly half rounds AWAY from zero. So 5 / 2 = 3 (not 2),
// and -5 / 2 = -3. Anything less than half rounds down toward zero, and
// anything more than half rounds up. This is written down here so the
// owner, the developer, and the tests all agree on the one rule.

export type Money = {
  readonly amount: bigint; // Whole count of the smallest unit. Never a float.
  readonly unit: string; // Unit code, e.g. "GP" or "USD-minor".
};

// A unit code is short, has no spaces, and uses only letters, digits,
// hyphens, and underscores. Examples: "GP", "USD-minor".
const UNIT_PATTERN = /^[A-Za-z0-9_-]{1,16}$/;

export function isValidUnit(unit: string): boolean {
  return UNIT_PATTERN.test(unit);
}

function assertUnit(unit: string): void {
  if (!isValidUnit(unit)) {
    throw new Error(
      `Invalid unit code "${unit}". Use 1-16 letters, digits, hyphens or underscores, e.g. "GP".`,
    );
  }
}

function assertSameUnit(a: Money, b: Money): void {
  if (a.unit !== b.unit) {
    throw new Error(
      `Cannot mix units "${a.unit}" and "${b.unit}". Convert first, never add across units.`,
    );
  }
}

/** Build a Money value from an exact whole-unit count. */
export function makeMoney(amount: bigint, unit: string): Money {
  if (typeof amount !== "bigint") {
    throw new Error("Money amount must be a bigint, never a float or a Number.");
  }
  assertUnit(unit);
  return Object.freeze({ amount, unit });
}

/** Zero in the given unit. */
export function zeroMoney(unit: string): Money {
  return makeMoney(0n, unit);
}

/**
 * Read a decimal string such as "12.34" into exact whole units.
 * `minorDigits` says how many digits after the point one whole unit has
 * (2 for cents-style units, 0 for whole GP). The text is parsed by hand,
 * digit by digit — it never passes through a float, so "0.1" stays exact.
 * Throws when the text is not a plain decimal, or when it has more digits
 * after the point than the unit allows (we refuse to silently drop money).
 */
export function parseMoney(text: string, unit: string, minorDigits = 2): Money {
  assertUnit(unit);
  if (!Number.isInteger(minorDigits) || minorDigits < 0 || minorDigits > 18) {
    throw new Error("minorDigits must be a whole number between 0 and 18.");
  }
  const trimmed = text.trim();
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(trimmed);
  if (match === null) {
    throw new Error(`Cannot parse "${text}" as money. Expected a plain decimal like "12.34".`);
  }
  const negative = match[1] === "-";
  const wholePart = BigInt(match[2]);
  const fractionPart = match[3] ?? "";
  if (fractionPart.length > minorDigits) {
    throw new Error(
      `Too many digits after the point in "${text}" for ${minorDigits} minor digits. Refusing to round silently.`,
    );
  }
  const scale = 10n ** BigInt(minorDigits);
  const fractionValue = fractionPart === "" ? 0n : BigInt(fractionPart.padEnd(minorDigits, "0"));
  const total = wholePart * scale + fractionValue;
  return makeMoney(negative ? -total : total, unit);
}

/**
 * Write a Money value back out as a plain decimal string, e.g. "12.34".
 * The unit is NOT included; use formatMoneyWithUnit when you want it shown.
 */
export function formatMoney(money: Money, minorDigits = 2): string {
  if (!Number.isInteger(minorDigits) || minorDigits < 0 || minorDigits > 18) {
    throw new Error("minorDigits must be a whole number between 0 and 18.");
  }
  const scale = 10n ** BigInt(minorDigits);
  const sign = money.amount < 0n ? "-" : "";
  const abs = money.amount < 0n ? -money.amount : money.amount;
  const whole = abs / scale;
  if (minorDigits === 0) {
    return `${sign}${whole.toString()}`;
  }
  const fraction = (abs % scale).toString().padStart(minorDigits, "0");
  return `${sign}${whole.toString()}.${fraction}`;
}

/** Same as formatMoney, with the unit code on the end, e.g. "12.34 GP". */
export function formatMoneyWithUnit(money: Money, minorDigits = 2): string {
  return `${formatMoney(money, minorDigits)} ${money.unit}`;
}

/** Add two Money values. Both must use the same unit. */
export function add(a: Money, b: Money): Money {
  assertSameUnit(a, b);
  return makeMoney(a.amount + b.amount, a.unit);
}

/** Subtract b from a. Both must use the same unit. The result may be negative. */
export function subtract(a: Money, b: Money): Money {
  assertSameUnit(a, b);
  return makeMoney(a.amount - b.amount, a.unit);
}

/** Compare two Money values of the same unit: -1 if a < b, 0 if equal, 1 if a > b. */
export function compare(a: Money, b: Money): -1 | 0 | 1 {
  assertSameUnit(a, b);
  if (a.amount < b.amount) return -1;
  if (a.amount > b.amount) return 1;
  return 0;
}

export function isEqual(a: Money, b: Money): boolean {
  return compare(a, b) === 0;
}

export function isZero(money: Money): boolean {
  return money.amount === 0n;
}

export function isNegative(money: Money): boolean {
  return money.amount < 0n;
}

export function isPositive(money: Money): boolean {
  return money.amount > 0n;
}

/**
 * Guard: throw unless the amount is zero or positive. Use this anywhere a
 * negative amount would be nonsense — a price, a deposit, a payout request.
 */
export function requireNonNegative(money: Money, what: string): Money {
  if (isNegative(money)) {
    throw new Error(`${what} must not be negative, got ${formatMoneyWithUnit(money)}.`);
  }
  return money;
}

/**
 * Half-up rounding for whole numbers: divide numerator by denominator and
 * round halves AWAY from zero (5 / 2 = 3, -5 / 2 = -3). Exact when the
 * division comes out whole. Throws on a zero denominator.
 */
export function roundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) {
    throw new Error("Cannot divide by zero.");
  }
  const negative = (numerator < 0n) !== (denominator < 0n);
  const absNum = numerator < 0n ? -numerator : numerator;
  const absDen = denominator < 0n ? -denominator : denominator;
  // Add half the denominator before dividing: that is what makes an exact
  // half round up instead of down.
  const rounded = (absNum * 2n + absDen) / (absDen * 2n);
  return negative ? -rounded : rounded;
}

/** Divide a Money value by a whole number, rounding half-up. */
export function divideHalfUp(money: Money, divisor: bigint): Money {
  if (typeof divisor !== "bigint") {
    throw new Error("Divisor must be a bigint, never a float.");
  }
  return makeMoney(roundHalfUp(money.amount, divisor), money.unit);
}
