# How money moves through Kodak — plain-language notes

Written for the owner, not the engineer. No jargon on purpose. If a
sentence here needs a dictionary, it has failed and should be rewritten.

## The one-sentence version

Money is only ever written down as a list of events ("Alice put in 100",
"Bob bet 25"), a balance is just adding that list up, and money can only
leave the platform after passing four locked doors — and right now every
door is shut.

## 1. Money is counted in whole units, never decimals

Computers are famously bad at decimals: 0.1 + 0.2 comes out as
0.30000000000000004. That kind of error in a casino is a disaster. So this
system never stores a decimal. A price of 12.34 is stored as the whole
number 1234 (smallest units). All maths is exact whole-number maths. The
code for this lives in `packages/money`.

Every amount also carries its unit with it — "GP" or "USD-minor" — so the
system refuses to add GP to dollars by accident. And there is exactly one
rounding rule for the whole platform: an exact half rounds away from zero
(2.5 becomes 3). It is written down in the code so everyone agrees.

## 2. The ledger: events in, balance out

There is no "balance" number stored anywhere that code can quietly edit.
Instead, every change to anyone's money is written as one **ledger event**
in a list that only ever grows — nothing is edited or deleted afterwards.
Each event says who caused it, why, which action it belongs to, and a
unique key so the same action can never be applied twice.

A balance is worked out by adding up that account's events: money in
minus money out. If the events and the balance ever disagree, the events
win — they are the truth.

Each event is also chained to the one before it with a fingerprint
(SHA-256 hash). Change any old event and its fingerprint stops matching,
which breaks the chain. A check called `verifyChain` finds exactly where
the chain breaks. The code lives in `packages/ledger-events`.

**Important:** the store shipped here keeps the list in memory, which is
fine for tests. Real production must use a durable database (Postgres)
behind the same interface. That adapter is a separate job, on purpose.

## 3. Accounts: active, frozen, closed

An account is either active (can move money), frozen (paused, no money
moves either way), or closed (done). Freezing is how a suspicious account
is stopped without deleting its history.

## 4. Bets: money leaves BEFORE the game draws

This ordering is the most important safety rule in the whole system. When
a player bets:

1. The money leaves their account first (a debit event).
2. Only then does the game draw happen.

If anything crashes after step 1, the worst case is a debit with no draw
— which can be refunded. Winnings can never be created out of thin air.

A bet then has exactly one ending: **settled** (paid out), **rolled back**
(cancelled, money back), **refunded** (money back for another reason), or
**rejected** (refused by policy or fraud checks). "Placed" is the only
unfinished state, and a finished bet can never move again — that is what
stops a bet being settled twice. The audit found a bug where "rejected"
was not counted as finished; it is fixed here and covered by a test that
checks that exact case.

If a player tries to bet more than they have, the attempt is refused AND
written down as a "rejected" event — the attempt is on the permanent
record, but no money moves.

## 5. Payouts: four locked doors, and the money never actually leaves yet

Money leaving the platform goes through, in order:

1. **Kill switch** — one global switch. When it is on, nothing new can be
   requested and nothing already approved can execute.
2. **Payouts enabled** — a master on/off switch. It ships off.
3. **Policy checks** — a per-payout cap, and identity/compliance checks.
   All policy is configuration, and the default policy **denies
   everything** (cap of zero). A payout is only possible after a human has
   deliberately configured a policy that allows it.
4. **Approval** — a named person must approve before anything executes.

Only then does execution happen — and even then, the executor in this
build is a **sandbox**: it only writes down what it *would* have sent. It
never moves funds, never calls a payment provider, never touches a real
wallet. Real payouts are a separate, gated piece of work.

Asking for the same payout twice with the same key returns the same
payout — one payout, one debit, never two.

## 6. Delivery and checking the books

- **Outbox:** when Play needs to tell another service something, it
  writes the message down first, then delivers it and marks it delivered.
  Failed deliveries stay on a retry list. The **inbox** does the mirror
  image: a message seen before is not processed twice.
- **Reconciliation:** a check that rebuilds every balance from the raw
  ledger events and compares it with the expected balance. Clean means an
  empty mismatch list. A mismatch names the account, the expected amount,
  the actual amount, and the exact difference.

## 7. What is switched off right now (and stays off)

- `payoutsEnabled = false` — no payouts can be requested.
- `sandboxMode = true` — the executor only logs.
- The default payout policy denies everything.

Turning any of these toward live money is a go-live decision. It needs
the release gates in `docs/release/RELEASE-GATES.md` **plus**
legal/compliance approval, staging proof, and a tested rollback — not just
a code change.

## Where things live

| Piece | Location |
| --- | --- |
| Whole-unit money | `packages/money` |
| Ledger events + hash chain | `packages/ledger-events` |
| Accounts, settlement, payouts, outbox, reconciliation, config | `apps/play-runtime` |
| This note | `docs/architecture/FINANCIAL-CORE-NOTES.md` |

## What this build deliberately does NOT do

- No live payouts, no provider calls, no real wallets.
- No Postgres adapter (interface only — the adapter is a later job).
- No storefront or release-control code. The storefront (kodakgp.com)
  and the release plane (kodakhq) are separate apps; this runtime never
  lets them write to a balance directly.
