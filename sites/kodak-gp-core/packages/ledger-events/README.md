# @kodak/ledger-events — the ledger tape

## The one rule

Nobody ever edits a balance number. Every change to anyone's money is
written down as one **ledger event** in a list that only ever grows.
A balance is the **sum of that account's events** — never a stored number
that code can quietly change.

## What an event carries

- `type` — `credit` / `debit` move money; `refund` returns money;
  `rejected` / `settlement` / `rollback` / `adjustment` are audit records.
- `accountId`, `amount` (a `Money` value — whole units, never a float).
- `actor` — who or what caused it. `reason` — why, in plain words.
- `correlationId` — links the events of one action (one bet, one payout).
- `idempotencyKey` — a unique key per action. Sending the same action twice
  with the same key applies it **once**: the second attempt gets the
  original event back.
- `prevHash` / `hash` — a SHA-256 hash chain. Each event's fingerprint
  covers the previous event's fingerprint, so changing any old event breaks
  the chain. `verifyChain` finds the break.

## The store contract

`LedgerStore` is the interface every store must follow. `InMemoryLedgerStore`
is the test/local version. **Production must use a durable Postgres-backed
store implementing the same interface** — that adapter is deliberately not
built here. The interface is the contract; the storage behind it is
replaceable.

## What it refuses to do

- No editing or deleting events. No direct balance writes. No floats.
- No Postgres adapter in this package (see above).
