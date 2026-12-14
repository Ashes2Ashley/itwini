# runehall-kodakgp

RuneHall AIO page and Cloudflare Workers for Brandon's RuneHall estate.

Live:
- https://runehall.kodakgp.com — RuneHall AIO page (Receipts, Payments, Gift Cards, Ads & API)
- https://api.runehall.kodakgp.com — API proxy, forwards only to https://api.rh420.xyz

## Contents

- `site/runehall-aio-premium.html` — the AIO page served by the `runehall` Worker (133,626 bytes). Banners load from live CDN URLs, not inlined.
- `workers/runehall.js` — Cloudflare Worker for runehall.kodakgp.com. Serves the page from KV chunks, proxies `/api/kodakgp/health`, `/api/rh420/`, `/api/runehall/`, `/cdn/`, and `/api-proxy?url=…` (allowlisted hosts only).
- `workers/api-runehall.js` — Cloudflare Worker for api.runehall.kodakgp.com. Proxies only https://api.rh420.xyz, CORS `*`.
- `data/runehall-all-endpoints-consolidated.json` — 398 consolidated endpoints across 37 domains (runehall.com, rh420.xyz, lootwave.com, kodakgp.com, workers, CDN, etc.), as of 2026-12-02.

## Deploy notes

- The page is over the 128 KB single-upload limit, so it is deployed via KV chunking (5 chunks, `rh00`–`rh04` + `rh_count`=5, KV namespace `33f57500fb134150a31ff1ae0c038fd6`), reassembled by the Worker at request time.
- No secrets in this repo. API keys in the page's API Key Maker are in-memory practice keys only, not accepted by the real APIs.
- RuneHall is a RuneScape gambling casino (runehall.com / rh420.xyz). This repo holds the AIO page and Workers only — no real money, no live backend code.
