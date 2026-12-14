# How fairness works on Kodak — for the owner and the player

Plain language, no jargon. This note explains the fairness system in
`packages/fairness-core` — what it proves, and how a player checks a
round themselves.

## The idea in one paragraph

Before you play a round, the server writes down a secret word and
locks it in a sealed envelope — it shows you the envelope, not the
word. The round is then played using that secret word, your own word,
and the round number, mixed together by a fixed recipe that always
gives the same answer for the same ingredients. After the round, the
server opens the envelope and shows you the secret word. You can then
re-run the recipe yourself and check you get the same result the
server claimed. If the server had tried to change the secret word
after seeing how the round went, the word would no longer match the
envelope — and you would catch it.

## The words, in plain English

- **Server seed** — the server's secret word for a period of time.
  It changes regularly (each period is called an "epoch").
- **Commit** — the sealed envelope: the fingerprint (SHA-256 hash) of
  the server seed, shown before the round. A fingerprint cannot be
  turned back into the word, but only the true word matches it.
- **Reveal** — opening the envelope after the round: publishing the
  server seed itself.
- **Client seed** — your word. You can see it and change it.
- **Nonce** — the round number. It goes up by one each round and never
  repeats for the same seeds, so no two rounds can accidentally give
  the same result.
- **Domain** — a label naming the game, for example `kodak/crash/v1`.
  It is mixed into the recipe so a Crash result can never be copied
  into Dice or any other game.

## How a player checks a round was fair — 5 steps

1. **Before the round, save the fingerprint.** The site shows you the
   server seed's fingerprint (the commit) before you play. Write it
   down or screenshot it. This is the sealed envelope.
2. **Play the round.** Note your client seed, the round number
   (nonce), the game, and the outcome the site shows you.
3. **After the round, get the revealed seed.** The site publishes the
   server seed for that round once it is over.
4. **Check the envelope.** Hash the revealed seed (SHA-256 — any free
   online SHA-256 tool does this) and compare it with the fingerprint
   you saved in step 1. If they are not identical, the seed was
   changed after the round — do not trust that round, and report it.
5. **Re-run the recipe.** Mix the revealed server seed, the game
   label, your client seed, and the round number with HMAC-SHA256,
   then map the result to the game's number exactly as the site
   documents (Dice: 1–100; Crash and Limbo: a multiplier in
   thousandths, where 1500 means 1.500x). If your number matches the
   outcome from step 2, the round was fair. If it does not match,
   the outcome was changed after the fact — report it.

That is the whole check. No trust in the site is needed for steps
4 and 5 — the maths either matches or it does not.

## What the system guarantees — and what it does not

**It guarantees:**

- The outcome was fixed before the round started (the commit), and
  the server cannot change it afterwards without breaking the proof.
- The same seeds always give the same outcome, in every game, for
  every player — the recipe has no memory, no favourites, and no
  per-player adjustment.
- Different games give different outcomes from the same seeds,
  because each game has its own label.
- A round that never finishes gets flagged as stale and its stake is
  refunded through the ledger — the player never pays for a round
  they never got.

**It does not guarantee:**

- That you will win. Fair does not mean lucky — the odds are public
  and fixed, and losing rounds are part of a fair game.
- Anything about money movement. This package proves fairness only.
  Balances, payouts, and refunds are the financial core's job, with
  their own ledger records.
- That the site's other parts (payments, accounts, the storefront)
  are safe. Those are separate systems with their own checks.

## What the system refuses to do

- Change an outcome after it is committed, skip a win, or let an
  operator pick a result.
- Bend the odds (RTP / house edge) per player, per round, or at all.
- Trust anything the player's device claims about the result.
- Use guessable randomness. Seeds come only from the operating
  system's cryptographic randomness (`node:crypto randomBytes`).
- Put an unrevealed server seed into any proof packet, log, or page
  a player can see.
