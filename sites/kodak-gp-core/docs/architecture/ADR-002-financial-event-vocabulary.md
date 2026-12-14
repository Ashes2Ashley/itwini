# ADR-002 — The money vocabulary: one list of event names, used everywhere

Status: Proposed (needs Brandon + developer sign-off before any integration code)
Date: 2026-11-28
Source: Kodak AIO Architecture Safe Consolidation Decision, 2026-11-28

## Why this exists

Money moves in many ways — a customer pays in, a player wins, a payout goes
out, a mistake gets refunded. If each part of the system names those moves
differently, the records stop adding up. So there is one fixed list of event
names, and every money move in the whole platform must be one of them.

## The canonical events

| Event | Plain meaning |
|---|---|
| `Deposit` | Money (or GP value) comes into a player's wallet from outside. |
| `Withdrawal` | Money (or GP value) leaves a player's wallet to outside. |
| `Debit` | Money is taken out of a wallet for a bet, a purchase, or a fee. |
| `Credit` | Money is added to a wallet — a win, a top-up, or a correction. |
| `Refund` | Money is given back because an order, round, or payment did not complete. |
| `Bonus` | Promotional value is added. It is always labelled as a bonus, never mixed in with real deposits. |
| `Settlement` | A bet or round is closed and the result is paid out (or the stake is returned). |
| `PayoutRequested` | A player asks for a payout. No money has moved yet. |
| `PayoutApproved` | A payout request passed the policy, identity, and risk checks. No money has moved yet. |
| `PayoutExecuted` | The payout actually went out. This is the only event that means money left. |
| `PayoutFailed` | A payout was attempted and did not go through. The money stays put, and the failure is recorded. |

Rules:

- A payout is a three-step story: Requested, then Approved, then Executed
  (or Failed). Skipping a step is not allowed.
- A balance never changes without one of these events. No silent top-ups,
  no direct balance edits, no "fix it in the database".
- A `Refund` is the only way to undo a `Debit`. You never delete the original
  event — you add a new event that reverses it, so the history stays complete.

## What every event must carry

Every single event carries all five of these, with no exceptions:

1. **Actor** — who or what caused it: the player, an operator, or a named
   service (never a vague "system" with no name).
2. **Reason** — why it happened, in plain words (for example "round settled,
   player won", "duplicate payment refunded").
3. **Correlation ID** — one ID shared by every event in the same story
   (the order, the round, the payout), so the whole story can be traced.
4. **Idempotency key** — a unique key for this one event. If the same request
   arrives twice (a retry, a double-click, a duplicate webhook), the key
   makes sure the money only moves once.
5. **Audit trail** — the event is written to the permanent ledger and cannot
   be changed or deleted afterwards. Corrections are new events, not edits.

## Money rules

- All amounts are whole-number units (the smallest unit of the currency or
  of GP). No fractions, no floating-point money, no rounding surprises.
- A debit happens before the game result is drawn (debit-before-draw), so a
  player can never bet money they do not have.
- If a round goes stale (never finishes), the stake is refunded with a
  `Refund` event.

## Out of scope for this ADR

The exact database tables and the exact code for the ledger are Phase 3 work
(see the audit doc). This ADR only fixes the names and the rules.
