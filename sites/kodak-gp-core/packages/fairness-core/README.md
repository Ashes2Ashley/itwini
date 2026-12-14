# fairness-core

Plain-language version first: this package is the part of Kodak that proves
a game round was fair. It does not run the games, it does not hold money,
and it does not pay anyone. It only does the maths that lets a player check
a round for themselves after it happened.

## What it does

1. **Commit / reveal (seeds).** Before a round, the server locks in a
   secret word (the "server seed") by publishing only its fingerprint —
   the SHA-256 hash of the seed. After the round, the server publishes
   the seed itself. Anyone can hash the revealed seed and check it
   matches the fingerprint from before the round. If it matches, the
   server could not have changed the seed after the round started.
   Seeds are per-epoch (one fresh seed per time window) and rotate;
   old seeds are kept only so old rounds can still be checked.
2. **Outcome derivation.** The outcome comes from one fixed recipe:
   HMAC-SHA256 over the server seed, the game label, the player's seed,
   and the round number. Same inputs, same outcome, every time — so a
   player can recompute their round at home. Every game has its own
   label (`kodak/crash/v1`, `kodak/dice/v1`, …), so the same seeds give
   different outcomes in different games.
3. **Verification.** After a round, the server hands the player a proof
   packet: fingerprint, player seed, round number, outcome. It never
   contains the unrevealed server seed. After reveal, anyone can
   re-run the recipe and check the outcome matches.
4. **Stale rounds.** A round that never settles within a set timeout
   is flagged as stale, and the paperwork for a refund is produced
   (round id, account id, stake, reason `stale-round`).

## What it refuses to do

- **Never change an outcome after commitment.** There is no function
  here that can substitute a different result, skip a win, or let an
  operator pick a result.
- **Never rig the odds.** No RTP / house-edge manipulation, no provider
  interception, no outcome tweaking per player.
- **Never trust the client.** Outcomes come from the server seed only.
  Nothing the player's device sends can decide a result.
- **Never use weak randomness.** Seeds come only from `node:crypto`
  `randomBytes`. Never `Math.random`, never `mt_rand`, never
  date-based seeds.
- **Never settle money.** This package never touches a balance. Refunds
  are data handed to the financial core, which turns them into ledger
  events. Payouts are integer maths only — no floats anywhere.

## Money maths

All money is whole numbers in the smallest unit (for example cents).
Multipliers are whole numbers in thousandths: `1500` means 1.500x.
`calculatePayout(stakeUnits, multiplierMilli)` returns
`floor(stake × multiplier / 1000)` using BigInt, so no unit is ever
lost to float rounding.

## Files

- `src/commitReveal.ts` — seed generation, commit/reveal, epoch rotation
- `src/outcomes.ts` — HMAC recipe, per-game outcomes, integer payouts
- `src/verification.ts` — proof packets and round checking
- `src/staleRounds.ts` — stale-round detection and refund paperwork
- `src/index.ts` — public exports

## Tests

```sh
node --test
```

(Run from `packages/fairness-core/`. Note: on Node v24.22.1 here,
`node --test src/` fails — Node treats the directory argument as an
entry file — while bare `node --test` discovers the `*.test.ts` files
and runs them. The glob form `node --test "src/*.test.ts"` also works.)

Zero runtime dependencies — `node:crypto` only. TypeScript with
erasable syntax only (no enums, namespaces, or parameter properties),
so Node 24 can run it directly with type stripping.
