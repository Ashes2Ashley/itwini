# @kodak/money — money in whole units only

## The one rule

Money is **never** a decimal number in this codebase. A price of 12.34 is
stored as the whole number **1234** (smallest units), and all maths uses
`bigint`, which is exact. That is what stops the classic computer mistake
where 0.1 + 0.2 comes out as 0.30000000000000004.

## What it gives you

- `makeMoney(amount, unit)` — build a value from an exact whole-unit count.
  The amount must be a `bigint`. A plain `number` is refused on purpose.
- `parseMoney("12.34", unit)` / `formatMoney(money)` — strings in and out.
  Parsing is done digit by digit and never touches a float. Parsing refuses
  text with more digits after the point than the unit allows, instead of
  silently dropping money.
- `add`, `subtract`, `compare`, `isZero`, `isNegative`, `isPositive`,
  `isEqual` — all refuse to mix units (GP + USD-minor throws).
- `requireNonNegative(money, what)` — guard for places where a negative
  amount would be nonsense (a price, a deposit, a payout request).
- `roundHalfUp` / `divideHalfUp` — the one rounding rule for the whole
  system: an exact half rounds **away from zero** (5 / 2 = 3, -5 / 2 = -3).

## Units

A unit code is 1–16 letters, digits, hyphens or underscores, e.g. `"GP"`
or `"USD-minor"`. Every `Money` value carries its unit with it, so a mix-up
is caught where it happens instead of silently corrupting a balance.

## What it refuses to do

- No floats, no `Math.random`, no network, no secrets, no dependencies.
- No rounding unless you ask for it explicitly with `divideHalfUp`.
