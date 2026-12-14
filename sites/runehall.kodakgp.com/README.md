# RuneHall — Maximal Gated Simulation Lobby (2026-12-09)

Fresh build, extended same day with Defensive Vectors, Asset/API Explorer and
structural Real/Sim Cashier parity. **Not deployed.** Single self-contained
`index.html` (182,538 bytes, under the 250 KB KV-chunk target; no external
scripts/fonts, no network calls, works offline behind the existing gate).
Everything playable is simulated with fake balances/addresses/IDs/codes and
labelled SIM/SIMULATION. Real transactions only via handoff links to
https://runehall.com/ and https://rh420.xyz/ (Kinguin: https://www.kinguin.net/).

## Files
- `index.html` — the page (21 sections, 23 games, 13 currencies, 77 defensive
  vectors, 1,276 explorer entries)
- `test-max-build.js` — Node tests: `node test-max-build.js` (171 checks)
- `README.md` — this file

## Hard limits honoured
No credential/token/password/API-key inputs or storage · no fetch/XHR/WebSocket
or any network call (Explorer and API Console included) · no admin/Nova actions
(inventory/warning only, no buttons that call them) · no real money, addresses,
codes or secrets · no leaked player fields, usernames or Discord invite codes
(all names are SimUser-##) · chat/user text rendered via textContent/createElement
only (no innerHTML anywhere) · receipts watermarked SIMULATION · CSP
`default-src 'none'` · responsive + accessible (skip link, labels, aria-live,
focus states, reduced-motion).

## Defensive Vectors panel (`#vectors`)
77 vectors across 10 categories, each with status
(proven/candidate/untested/closed), impact, owner action and a button to the
related site section. Search + category + status filters, live counts.
Defensive only — no payloads or attack instructions. Statuses from the
consolidated Red Ops reference (2026-12-09): e.g. chat leak **proven** and not
closed, relay wildcard CORS **closed** (rh420-only since Dec 3), hardened relay
**candidate** (built, not deployed), token in browser storage **proven**,
stored-chat markup sink **candidate** (execution not demonstrated), money-logic
rechecks **untested** (staging only).

| Category | Count | | Status | Count |
|---|---|---|---|---|
| Auth/Token | 9 | | proven | 20 |
| Chat/XSS | 7 | | candidate | 21 |
| CORS/Headers | 7 | | untested | 19 |
| Admin/Nova | 9 | | closed | 17 |
| Money/Cashier | 10 | | | |
| Games/Fairness | 6 | | | |
| API/Relay/Workers | 8 | | | |
| DNS/TLS/CDN/Third Parties | 8 | | | |
| Social/Phishing | 7 | | | |
| Logging/Monitoring | 6 | | | |

## Asset/API Explorer (`#explorer`) + API Console (`#api`)
Searchable, deduplicated inventory of every known asset/API/relative
file/endpoint/Nova item/capability, max potential as-is. Filters: search,
category, host, method, risk, status; counts shown; copy-path button; safe
handoff links only for public pages/assets/games/social (GET). Admin/Nova, auth
and money items are inventory/warning only. Zero network calls. Data embedded
compactly (dictionary + pipe rows, path-prefix compression). API Console stays
allowlisted/status-oriented: 10 public page routes, copy request line, handoff
link, explicit "not probed from this page" warning.

Explorer: **1,276 entries**. By source/date (deduplicated, label kept per entry):

| Source | Entries |
|---|---|
| estate 2026-12-05 only | 207 |
| estate 2026-12-05 + endpoints 2026-12-08 (in both) | 442 |
| endpoints 2026-12-08 only | 1 |
| frontend manifest 2026-12-08 (230 text + 363 binary) | 593 |
| consolidated 2026-12-09 (capabilities) | 33 |

Source totals before dedupe: estate 77 hosts / 15 admin-Nova / 45 Workers /
490 endpoints; Dec 8 list 29 hosts / 341 endpoints (340 overlap the estate set,
491 unique endpoints in union); manifest 593 files.

By category: Asset file 623 · Games 153 · API 122 · Host 77 · Worker 67
(45 named Workers + 22 worker-typed endpoints/routes) · Money 62 · App route 42 ·
Capability 33 · Gateway 27 · Chat 20 · Admin/Nova 16 · Auth 14 · Realtime 11 ·
Social 9. By method: GET 1,073 · POST 84 · PATCH 8 · DELETE 2 · OPTIONS 1 ·
WS 3 · — 105. By risk: LOW 930 · MEDIUM 182 · HIGH 135 · UNRATED 29.

## Cashier parity (Real `#cashier` vs Sim `#simcashier`)
One shared renderer (`buildCashier(kind, mount)`) builds both, so parity is
structural: identical layout, panel order, labels, steps, states, validation
messages, order-history fields and responsive behaviour (verified by DOM smoke
test: 55 label/button/heading entries, identical sequence in both).
Differences are only where safety requires: banner/handoff vs simulation
label, sign-in target (official site link vs sim account), balance value
("—" vs fake credits, balance controls disabled on Real), deposit address
(created on runehall.com vs fake DO-NOT-SEND address), order ID prefix
(HANDOFF- vs SIM-ORD-) and status wording, real gift codes refused + cleared
instead of collected. Real Cashier collects no credentials/tokens and moves no
money; settlement hands off to runehall.com/rh420.xyz. Sim uses fake addresses
and credits/debits the fake balance.

### Parity checklist — matched to documented runehall.com cashier
Sources: games-build page + README (Bank flow), consolidated/estate docs.
- [x] Load-balance 4 steps, exact labels: 1 Sign in → 2 Pick a method →
      3 Create it → 4 Check balance; method select (Crypto deposit /
      RuneScape gold order / Kinguin gift card), Status field, per-method panels
- [x] Panel order: Load balance, Sign in, Balance (↻ Refresh balance),
      Deposit — crypto (+ My crypto orders, ↻ Refresh orders),
      Withdraw — crypto, Gold — buy / sell orders (+ ↻ Check pending order,
      My gold orders), Redeem — Kinguin gift card, Orders & history
- [x] Crypto currency order: BTC, ETH, LTC, USDT, USDC, SOL, XRP, DOGE, BCH, TRX;
      gold: OSRS Gold, RS3 Gold; redeem-into crypto list
- [x] Networks with codes: Native / Recommended (native), ERC-20 (Ethereum)
      (ERC20), TRC-20 (Tron) (TRC20), BEP-20 (BNB Chain) (BEP20), Lightning (BTC)
- [x] Button labels: Get my deposit address → / Get deposit address → /
      Create gold order → / Redeem gift card → / Redeem card → /
      Create withdrawal → / Withdraw in the Bank frame → /
      Redeem in the Bank frame → / Buy a card on Kinguin ↗ /
      ✓ Step 4 — check my balance / Play now →
- [x] Captcha fallback notes for sign-in, withdrawal and gift redeem
      (Bank frame renders the captcha on the real site)
- [x] Validation messages: "Sign in first — step 1",
      "Enter an amount and a destination address", "Enter your gift card code",
      "Enter an amount greater than 0"
- [x] Orders list + cancel (pending only) + track; order-history fields:
      id, type, currency, network, amount, fee, net, units, status, created,
      destination (masked)
- [x] States: not signed in → signed in/handoff → pending → completed/handed
      off (step 4) / cancelled; stepper + Status field track progress
- [x] Sim balance config in the Balance panel (set/add/subtract/reset/presets
      + balance history), mirrored disabled on Real

### Unverifiable without an authenticated runehall.com session / backend
- [ ] Exact live Bank layout, wording, colours and responsive breakpoints
      (matched to the locally documented flow, not a live session)
- [ ] Real fees, minimums, limits, rates/quotes and amount scale per currency
      (page shows clearly-labelled illustrative quotes only)
- [ ] Deposit confirmation counts/timers, address reuse/rotation, memo/tag rules
- [ ] Withdrawal review states, payout timing, address-book/whitelist behaviour
- [ ] Gold order fill states, trade location/instructions, price lock window
- [ ] Gift-card denominations, redeem-into currency rules, error messages
- [ ] Server validation/error text beyond the documented messages above
- [ ] Balance snapshot shape (per-currency balances vs single credit balance)
- [ ] Captcha type/trigger thresholds (reCAPTCHA vs Turnstile per action)
- [ ] Order-history field set on the real account (page fields are the
      documented superset used identically by both cashiers here)

## Completeness checklist — included (simulated, behind gate)
- [x] Lobby: hero, live-wins ticker/feed, daily chest, rain pool/timer, leaderboard
- [x] Games: all 23 catalogued with real-site routes, each a local playable
      simulation on one shared sim balance; search/filter/sort, favourites,
      recently played, auto ×10, session history; provably-fair explainer
- [x] Arena: sportsbook odds + bet slip, poker tables/chip exchange, dice
      duels, tournaments, raffles, free spins
- [x] Chat: simulated feed, send box, timestamps, upstream status, handoff
- [x] Cashier + Sim Cashier: structural parity (above)
- [x] Gift Cards/Kinguin, Bonuses/Referrals, Rewards/VIP, Giveaways, Receipts
- [x] Currencies: 13-currency table + converter (illustrative rates)
- [x] Vault, Account (fake profile, notifications, limits UI), Ads/Discord
- [x] Status/Security, Defensive Vectors, API Console, Asset/API Explorer
- [x] Help/FAQ/support handoff; Legal summaries

## Impossible without backend / payment credentials / developer access
- Real balances, deposits, withdrawals, gold trades, gift-card issuance or
  redemption, Kinguin stock/prices/codes — need the real cashier + payment rails.
- Real accounts, sign-in, persistence, notifications, referral attribution.
- Live chat/wins/leaderboards/rain/tournaments/odds/poker opponents.
- True provably-fair verification — needs house seed commitment/reveal.
- Enforceable limits/cool-off/self-exclusion — must live on the real account.
- Live rates, order tracking, upstream status — no network calls by design.
- Admin/Nova/operator functions — intentionally inventory/warning only.
- Anything requiring credentials, keys or PII — intentionally excluded.

## Verify
```
node test-max-build.js   # syntax, counts, vectors, explorer, cashier parity/validation, forbidden patterns, <250KB
```
