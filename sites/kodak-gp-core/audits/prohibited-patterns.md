# Prohibited patterns — the banned list

Date: 2026-11-28
Source: Kodak AIO Architecture Safe Consolidation Decision, 2026-11-28

Plain-English checklist. Every item below is banned from the codebase and the
deployment pipeline. The automated scanner is `scripts/prohibited-patterns.py`;
this file is the human-readable version. If this file and the scanner ever
disagree, the stricter one wins until the difference is fixed and recorded.

## Outcome and fairness — banned

- [ ] Any code that changes a provider's response, re-spins a result, skips a
      win, or makes an outcome depend on what an operator wants after the
      result is already decided.
- [ ] Changing the payout rate, house edge, or return-to-player after a bet
      is committed.
- [ ] Weak or non-cryptographic randomness for game results. In practice:
      the standard library's basic random function (and its equivalents in
      other languages) must never decide a game outcome.
- [ ] Letting the customer's browser decide a bet, a limit, or a result
      instead of the server checking it and writing a ledger event.
- [ ] Any operator override that can change a game outcome.

## Money — banned

- [ ] Changing a balance directly, without a ledger event (no silent
      top-ups, no "fix it in the database").
- [ ] Credits that are not logged.
- [ ] Negative or duplicate settlement (paying the same win twice).
- [ ] Callbacks or webhooks that change money without an idempotency key
      and a named actor.
- [ ] Floating-point maths for money (money is whole-number units only).

## Credentials and secrets — banned

- [ ] Tracked environment files (any real secrets file committed to git).
- [ ] Default passwords or default credentials of any kind.
- [ ] One master key, bot token, webhook, payment credential, tunnel
      credential, database password, or session cookie shared across
      repositories or services.
- [ ] Secrets in code, config, tests, logs, manifests, CI output, or Discord.
- [ ] Long-lived broad tokens in install scripts.

## Services and deployment — banned

- [ ] Running the Discord bot or any application as root.
- [ ] Loading plugins or code dynamically while the service is running.
- [ ] Arbitrary outbound URLs (services may only call an explicit allowlist).
- [ ] Turning off TLS certificate checks.
- [ ] Wide-open (wildcard) CORS on production.
- [ ] Destructive reset scripts in deployment (for example dropping the
      whole database schema as an operational shortcut).
- [ ] Restoring a financial database casually, without a tested procedure.

## Content and assets — banned

- [ ] Game or platform assets taken from another game or private server
      without documented ownership and distribution rights.
- [ ] Casino-provider assets, branding, or content without a licence.
- [ ] Voice models of a real person without documented consent and provenance.
- [ ] Unfinished customer-facing copy: TODO / FIXME markers, placeholder
      text, demo/mock/stub wording, or AI/developer/debug language in any
      page a customer can see (enforced by `scripts/audit-public-copy.py`).

## How this is enforced

- `make check` runs `scripts/prohibited-patterns.py`. It must pass.
- Secret scanning runs in pre-commit and CI.
- A pull request touching money, auth, fairness, payouts, webhooks, or
  deployment needs an elevated review (see `docs/repo-rules.md`).
- If a banned pattern is found in an old import, the import is stopped and
  the pattern is removed in a clean-room rewrite — never patched in place
  and shipped.
