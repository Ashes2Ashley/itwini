# RuneHall + rh420 — Master AIO: Everything Found or Known So Far

**Generated:** 2026-12-02 (UTC). **Owner:** Brandon — owner of runehall.com and all its subdomains, and of rh420.xyz (confirmed 2026-12-01). **Agent:** DAMIEN.

**Method:** defensive only, read-only public sources, no logins, no payloads, no exploit code, no sensitive-path probing (no `/.env`, no `/.git`, no `/storage/logs/laravel.log`, no admin login attempts). No authenticated call was made. Money-out findings are **theoretical** until tested on staging with Brandon's own test accounts. No public API catalogue / OpenAPI exists for api.runehall.com or api.rh420.xyz — internal `api/` paths are the client-call inventory from the public rh420 bundle, not a server spec.

**Scope:** owned hosts only — runehall.com, rh420.xyz, kodakgp.com, cloutscape.org. Lootwave (lootwave.com / v2.rh420.xyz) is **reference-only**. No system named "payback" was found in any source. No secrets, passwords, passphrases, or secret values are in this file; public client-side site keys are truncated to first 4 characters.

**Companion file (machine-readable):** `runehall-rh420-aio-everything.json` (604,515 bytes, 19 top-level sections, generated from the same sources by `~/workspace/build-aio.py`). This markdown is the human-readable merge; the JSONs `runehall-all-endpoints-consolidated.json` (398 endpoints) and `runehall-promptforge-cookbook-crosscorrelated.json` (143 KB, 24 cross-correlations) are the machine-readable merges.

**Source citation rule:** every section cites its source file(s) in §18. Counts were derived programmatically from the JSONs where stated.

## 1) Executive summary / headline risks

- **runehall.com is challenge-gated (403), but rh420.xyz, v2.rh420.xyz and lootwave.com all serve the app with HTTP 200 and no challenge.** rh420.xyz is RuneHall on a second domain — same app, different build / API (api.rh420.xyz / ws.rh420.xyz), no Cloudflare challenge, weaker headers. That is the easy front door. [deep-dive.md; redops-rh420-frontdoor.md]

- **api.rh420.xyz is an unchallenged shadow API:** plain GET 200 JSON `{"Date":"..."}` + Laravel XSRF-TOKEN + session cookies, no auth, no challenge. api.runehall.com returns 403 challenge on the same probe. [deep-dive.md; redops-api-rh420.md]

- **Token in localStorage + no CSP = account takeover chain:** `nexus-token` in localStorage, no CSP on rh420.xyz / api.rh420.xyz, staging sportsbook SDK, api.rh420.xyz 200 + cookies. An XSS on rh420 can steal the token without breaking the runehall.com challenge. [redops-cdn-thirdparty.md; redops-api-rh420.md]

- **Money-out is the real risk, and it is server-side / theoretical:** balance/currency switching (stale BTC ~$38k fallback in bundle), amount tampering (client limits are defaults only), race/double-spend on Mines/Crash/HiLo/Video Poker/Blackjack PATCH, gift-card replay, crypto/gold order lock/delete, sports odds (`acceptedOddChanges` from client), seed manipulation. None confirmed exploitable — no authenticated call made. Needs one atomic settle per game/order/code, tested on staging. [redops-money-games.md; rh420-game-logic-fairness.json]

- **Worker proxy is an unauthenticated relay to api.rh420.xyz:** runehall.kodakgp.com `/api-proxy` and `/api/rh420/` let anyone call all 149 bundle API paths, any method, no key, CORS `*` callable from any website. Challenge bypass for runehall.com does NOT work (verified 403 twice). Money paths still need a real nexus-token and gift-card redeem needs code + captcha, so no direct money-out — but free recon/abuse via his domain. [redops-worker-proxy.md]

- **runefair.com is down (522) — the provably-fair verifier cannot be used.** Fairness hash/result formula is server-side only: 0 hits for sha256/HMAC/createHash/crypto.subtle in the rh420 bundle. Do not invent it. [deep-dive.md; deep-dive-js-bundles.md]

- **Lootwave is the second path:** lootwave.com / v2.rh420.xyz serve the app 200, no challenge, weakest headers in the estate, lootwave.com source map live (200) — full unminified source downloadable; v2 source map 404. Fix: block .map at Cloudflare. [lootwave-deep-dive.md; redops-runehall-lootwave.md]

- **GitHub is still the top tracked fix:** Ashes2Ashley/KODAK still public, last push 2026-04-25, `server/.env` at HEAD with DATABASE_URL, JWT_SECRET, CLUTCH_API_KEY — 9/10. runehall-aio still public, 8/10 (max_aio_v8.py, 218 KB / 8,239 lines, real XSS/SSRF/IDOR/mass-assignment/JWT-forgery/race payloads gated to staging by config). [MEMORY.md, Dec 1 sweep]

- **Cert expiry cluster:** 420.rh420.xyz Dec 3 2026, wss.runehall.com Dec 13, v2.rh420.xyz Dec 16, mcp-node.runehall.com Dec 29, rh420 wildcard Jan 12 2027, runehall wildcard Jan 20 2027, lootwave.com GoDaddy DV Dec 1 2026 per CT (live edge returned 200 Dec 2 — CT alone does not prove expiry; browser padlock check still needed). [deep-dive-all-paths.md; deep-dive-cdn-stack.md]

- **Unknown nodes, first developer questions:** thor.rh420.xyz (resolves, no HTTP response, purpose unknown), mcp-node.runehall.com (one cert ever Sep 30–Dec 29 2026, name suggests a tool/MCP node — not asserted exposed), p2.rh420.xyz Poker node (HTTP 000 Dec 2, unreachable), whether api.rh420.xyz and api.runehall.com are one backend or two. [deep-dive.md; redops-cdn-thirdparty.md]

- **No "payback" system found:** no endpoint, path, handle, or system named "payback" appears in any source JSON, either deep-dive, or Cookbook intel. [deep-dive-all-paths.md §12]

- **Cookbook has no rh420 target:** Cookbook lists no rh420.xyz or api.rh420.xyz target/host/endpoint anywhere in the sections visited; its RuneHall intel is runehall.com-centred, dated 2026-10-11 / 2026-10-15. PromptForge's kit is Kodak-scoped, local/staging first — do not run it against live RuneHall/rh420 with real player money. [runehall-promptforge-cookbook-crosscorrelated.json; promptforge-inventory.md]

## 2) Hosts / subdomains / nodes — full table (43 hosts)

Source: `runehall-all-endpoints-consolidated.json` domains (37) + cross-correlated `hosts_full` (43). Status as probed Dec 1–2, 2026; `000` = egress timeout / never connects, not a status change.

| Host | HTTP | Cert | Serves / notes |
| --- | --- | --- | --- |
| 420.rh420.xyz | 200 | LE to Dec 3 2026; Google wildcard also covers it | health-check responder, body 'OK' (2 bytes) |
| 420.runehall.com | 403 | Google wildcard runehall.com Oct 22 2026 - Jan 20 2027 | Cloudflare challenge page |
| 69.rh420.xyz | None | Google wildcard *.rh420.xyz Oct 14 2026 - Jan 12 2027 | unknown - not probed in Dec 1 sweep |
| 69.runehall.com | 403 | Google wildcard runehall.com Oct 22 2026 - Jan 20 2027 | Cloudflare challenge page |
| api.lootwave.com | 200 |  | Laravel API root {"Date":"2026-12-01 21:17:02"} |
| api.rh420.xyz | None | Google wildcard *.rh420.xyz, Oct 14 2026 - Jan 12 2027 | Laravel API. Plain GET returns 200 JSON {"Date":"2026-12-01 20:51:51"} + XSRF-TOKEN + session cookies, no auth, no challenge |
| api.runehall.com | None | Google, Oct 22 2026 - Jan 20 2027 | Cloudflare challenge on plain GET |
| blog.runehall.com | 403 | Google wildcard runehall.com Oct 22 2026 - Jan 20 2027 | Cloudflare challenge page |
| cdn.rh420.xyz | 404 | Google wildcard *.rh420.xyz Oct 14 2026 - Jan 12 2027 | Cloudflare Not Found page |
| cdn.runehall.com | 403 | Own cert Oct 22 2026 - Jan 20 2027 | Cloudflare challenge page |
| crash.runehall.com | 403 | Google wildcard runehall.com Oct 22 2026 - Jan 20 2027 | Cloudflare challenge page |
| jbl.runehall.com | 403 | Google wildcard runehall.com Oct 22 2026 - Jan 20 2027 | Cloudflare challenge page |
| kodakgp.com | None |  | Kodak GP storefront. GET /api/health returns {"ok":true,"service":"kodakgp","brand":"kodakGP","usdPerMilDesk":0.21} – verified live Dec 2 2026 |
| lootwave.com | 200 | GoDaddy DV May 17 2026 - Dec 1 2026 (CT only, live edge unverified) | Lootwave app (9,068-byte SPA shell) |
| mcp-node.runehall.com | 403 | LE Sep 30 - Dec 29 2026 | Cloudflare challenge page (1,893 bytes) |
| p2.rh420.xyz | 0 |  | Poker client / separate poker server (hand play, pots, rake) – unreachable HTTP 000 on 2026-12-02, NOT confirmed live |
| p2.runehall.com | 403 | Google wildcard runehall.com Oct 22 2026 - Jan 20 2027 | Cloudflare challenge page |
| rh420.xyz | None | Google Trust Services, Oct 14 2026 - Jan 12 2027, *.rh420.xyz | RuneHall on a second domain, confirmed by owner. No challenge, weaker headers than runehall.com. First cert May 23 2023. No wildcard DNS. |
| runefair.com | 522 |  | Cloudflare error page, error code 522 |
| runehall-v39ruhvdj1.btgpub.online | None |  | Production sportsbook SDK host loaded by runehall.com and lootwave.com bundles (ke=runehall) |
| runehall.com | None | Google Trust Services, Oct 22 2026 - Jan 20 2027, *.runehall.com | Cloudflare 'Just a moment...' challenge on plain GET; real app behind it |
| runehall.kodakgp.com | None |  | Cloudflare Worker 'runehall' serving the RuneHall AIO page (separate from runehall.com). Worker proxy routes planned: /api/kodakgp/*, /api/runehall/*, /api/rh420/*, /cdn/* – verify live before relying on them |
| runehall.runehall.com | 403 | Google wildcard runehall.com Oct 22 2026 - Jan 20 2027 | Cloudflare challenge page |
| sockets.runehall.com | 403 | Google wildcard runehall.com Oct 22 2026 - Jan 20 2027 | Cloudflare challenge page |
| stage.sportbook.work | None |  | Staging sportsbook SDK host loaded by the live rh420 build (ke=runehall-stage) |
| staging.runehall.com | 0 |  | dead - no DNS, no HTTP |
| sunrise.runehall.com | 403 | Google wildcard runehall.com Oct 22 2026 - Jan 20 2027 | Cloudflare challenge page |
| thor.rh420.xyz | None | Google wildcard *.rh420.xyz Oct 14 2026 - Jan 12 2027 covers the name | unknown |
| v2.rh420.xyz | 200 | Google wildcard *.rh420.xyz Oct 14 2026 - Jan 12 2027 | Lootwave app (5,879-byte SPA shell) |
| ws.rh420.xyz | None | Google wildcard *.rh420.xyz | Socket-only server, no challenge. Plain GET 502 Bad Gateway (Cloudflare cannot reach HTTP origin) |
| wss.lootwave.com | 404 |  | stock nginx 404 page (146 bytes) |
| wss.runehall.com | None | Google, Oct 22 2026 - Jan 20 2027 | Cloudflare challenge on plain GET; socket host in runehall.com bundle |
| www.lootwave.com | 301 | GoDaddy DV May 18 - Dec 2 2026 | redirect to https://lootwave.com/ |
| www.rh420.xyz | 301 | Google wildcard *.rh420.xyz Oct 14 2026 - Jan 12 2027 | redirect to https://rh420.xyz/ |
| www.runehall.com | 403 | Google wildcard runehall.com Oct 22 2026 - Jan 20 2027 | Cloudflare challenge page |
| www.v2.rh420.xyz | 0 | LE Sep 17 - Dec 16 2026 | unknown - never connects |
| api.runehall.kodakgp.com | 200 | Cloudflare-managed via kodakgp.com zone (cert id 7a3247d2-9b47-409f-99bb-465cf22d1fa4 in deployment record) | Cloudflare Worker api-runehall proxying only https://api.rh420.xyz; GET / returns {"Date":"..."} identical to api.rh420.xyz |
| promptforge.kodakgp.com | 200 | not recorded in this run | Prompt Forge v3 - KodakGP Red-Ops Console; client-side system-prompt generator |
| whalesclub.kodakgp.com | 200 | not recorded in this run | Whales Club shareable hub (Kodak GP) |
| agents.kodakgp.com | 200 | not recorded in this run | Whales Club hub (same page as whalesclub.kodakgp.com) |
| play.kodakgp.com | 530 | not recorded in this run | Kodak Play runtime (offline at last check) |
| cookbook.cloutscape.org | 200 | not recorded in this run | REDOPS // INTEL - DAMIEN // REDOPS COMMAND (passphrase-gated, POST /login) |
| cloutscape.org | None | not recorded in this run | Cloutscape zone (zone id f6f7b901c0cf6921f178747285420703) |

Consolidated domains (37), with DNS / cert detail:

- **420.rh420.xyz** — HTTP 200, DNS A ['172.67.189.200', '104.21.41.70'], cert LE to Dec 3 2026; Google wildcard also covers it, serves: health-check responder, body 'OK' (2 bytes)

- **420.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google wildcard runehall.com Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge page

- **69.rh420.xyz** — HTTP not probed as HTTP in Dec 1 sweep, DNS A ['172.67.189.200', '104.21.41.70'], cert Google wildcard *.rh420.xyz Oct 14 2026 - Jan 12 2027, serves: unknown - not probed in Dec 1 sweep

- **69.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google wildcard runehall.com Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge page

- **api.lootwave.com** — HTTP 200, DNS A ['172.67.70.153', '104.26.13.81', '104.26.12.81'], cert None, serves: Laravel API root {"Date":"2026-12-01 21:17:02"}

- **api.rh420.xyz** — HTTP 200, DNS A ['172.67.189.200', '104.21.41.70'], cert Google wildcard *.rh420.xyz, Oct 14 2026 - Jan 12 2027, serves: Laravel API. Plain GET returns 200 JSON {"Date":"2026-12-01 20:51:51"} + XSRF-TOKEN + session cookies, no auth, no challenge

- **api.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google, Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge on plain GET

- **blog.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google wildcard runehall.com Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge page

- **cdn.rh420.xyz** — HTTP 404, DNS A ['172.67.189.200', '104.21.41.70'], cert Google wildcard *.rh420.xyz Oct 14 2026 - Jan 12 2027, serves: Cloudflare Not Found page

- **cdn.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Own cert Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge page

- **crash.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google wildcard runehall.com Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge page

- **jbl.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google wildcard runehall.com Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge page

- **kodakgp.com** — HTTP 200, DNS A None, cert None, serves: Kodak GP storefront. GET /api/health returns {"ok":true,"service":"kodakgp","brand":"kodakGP","usdPerMilDesk":0.21} – verified live Dec 2 2026

- **lootwave.com** — HTTP 200, DNS A ['172.67.70.153', '104.26.13.81', '104.26.12.81'], cert GoDaddy DV May 17 2026 - Dec 1 2026 (CT only, live edge unverified), serves: Lootwave app (9,068-byte SPA shell)

- **mcp-node.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert LE Sep 30 - Dec 29 2026, serves: Cloudflare challenge page (1,893 bytes)

- **p2.rh420.xyz** — HTTP 0, DNS A None, cert None, serves: Poker client / separate poker server (hand play, pots, rake) – unreachable HTTP 000 on 2026-12-02, NOT confirmed live

- **p2.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google wildcard runehall.com Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge page

- **rh420.xyz** — HTTP 200, DNS A ['172.67.189.200', '104.21.41.70'], cert Google Trust Services, Oct 14 2026 - Jan 12 2027, *.rh420.xyz, serves: RuneHall on a second domain, confirmed by owner. No challenge, weaker headers than runehall.com. First cert May 23 2023. No wildcard DNS.

- **runefair.com** — HTTP 522, DNS A ['104.21.7.54', '172.67.135.199'], cert None, serves: Cloudflare error page, error code 522

- **runehall-v39ruhvdj1.btgpub.online** — HTTP not fetched as a page, DNS A None, cert None, serves: Production sportsbook SDK host loaded by runehall.com and lootwave.com bundles (ke=runehall)

- **runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google Trust Services, Oct 22 2026 - Jan 20 2027, *.runehall.com, serves: Cloudflare 'Just a moment...' challenge on plain GET; real app behind it

- **runehall.kodakgp.com** — HTTP 200, DNS A None, cert None, serves: Cloudflare Worker 'runehall' serving the RuneHall AIO page (133,626 bytes, deployment 777ce1c9dab24ffab3057b21c91ad6c8). Worker proxy routes VERIFIED live 2026-12-02 15:15 UTC: /api/kodakgp/health 200, /api/rh420/ 200 {"Date":"2026-12-02 15:15:40"}, /api/runehall/ 403 Cloudflare challenge passthrough, /cdn/gallery%2Fsports-common-2026-1.png 200 (221,477 bytes), /api-proxy 200 for estate hosts / 403 host-not-allowed otherwise. Separate from runehall.com.

- **runehall.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google wildcard runehall.com Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge page

- **sockets.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google wildcard runehall.com Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge page

- **stage.sportbook.work** — HTTP not fetched as a page, DNS A ['104.26.4.44', '104.26.5.44', '172.67.70.120'], cert None, serves: Staging sportsbook SDK host loaded by the live rh420 build (ke=runehall-stage)

- **staging.runehall.com** — HTTP 0, DNS A [], cert None, serves: dead - no DNS, no HTTP

- **sunrise.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google wildcard runehall.com Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge page

- **thor.rh420.xyz** — HTTP not probed as HTTP in Dec 1 sweep, DNS A ['172.67.189.200', '104.21.41.70'], cert Google wildcard *.rh420.xyz Oct 14 2026 - Jan 12 2027 covers the name, serves: unknown

- **v2.rh420.xyz** — HTTP 200, DNS A ['172.67.189.200', '104.21.41.70'], cert Google wildcard *.rh420.xyz Oct 14 2026 - Jan 12 2027, serves: Lootwave app (5,879-byte SPA shell)

- **ws.rh420.xyz** — HTTP 502, DNS A ['172.67.189.200', '104.21.41.70'], cert Google wildcard *.rh420.xyz, serves: Socket-only server, no challenge. Plain GET 502 Bad Gateway (Cloudflare cannot reach HTTP origin)

- **wss.lootwave.com** — HTTP 404, DNS A ['172.67.70.153', '104.26.13.81', '104.26.12.81'], cert None, serves: stock nginx 404 page (146 bytes)

- **wss.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google, Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge on plain GET; socket host in runehall.com bundle

- **www.lootwave.com** — HTTP 301, DNS A ['172.67.70.153', '104.26.13.81', '104.26.12.81'], cert GoDaddy DV May 18 - Dec 2 2026, serves: redirect to https://lootwave.com/

- **www.rh420.xyz** — HTTP 301, DNS A ['172.67.189.200', '104.21.41.70'], cert Google wildcard *.rh420.xyz Oct 14 2026 - Jan 12 2027, serves: redirect to https://rh420.xyz/

- **www.runehall.com** — HTTP 403, DNS A ['104.26.8.187', '104.26.9.187', '172.67.75.219'], cert Google wildcard runehall.com Oct 22 2026 - Jan 20 2027, serves: Cloudflare challenge page

- **www.v2.rh420.xyz** — HTTP 0, DNS A ['172.67.189.200', '104.21.41.70'], cert LE Sep 17 - Dec 16 2026, serves: unknown - never connects

- **api.runehall.kodakgp.com** — HTTP 200, DNS A None, cert None, serves: Cloudflare Worker 'api-runehall' (deployment bbbcac66177a4cd99aadce15e3cfd939, created 2026-12-02T17:18:36Z), custom domain on zone kodakgp.com, cert 7a3247d2-9b47-409f-99bb-465cf22d1fa4, domain record 031db4de19bbbe54cfe74641c2e527b4aaf92d15. Proxies ONLY https://api.rh420.xyz (path/method/headers/body forwarded, CORS *, OPTIONS 204). Verified live 2026-12-02 17:19 UTC: GET / 200 {"Date":"2026-12-02 17:19:49"} identical to api.rh420.xyz; /api/balance 302 to api.rh420.xyz.

Key host facts: rh420.xyz A 172.67.189.200 / 104.21.41.70, AAAA 2606:4700:3033::6815:2946 / 3034::ac43:bdc8, NS josephine/noel.ns.cloudflare.com, no MX/TXT/CAA, no wildcard, cert Oct 14 2026–Jan 12 2027, first cert May 23 2023, Wayback since Jul 2023. runehall.com registered 2022-02-06, same nameservers. lootwave.com: Zoho MX/SPF, GoDaddy DV May 17–Dec 1 2026 per CT, live edge unverified by handshake (timed out twice) — Dec 2 live edge returned 200 via egress proxy, so do not claim certificate errors. staging.runehall.com dead (no DNS A, HTTP 0). [deep-dive.md; lootwave-deep-dive.md; deep-dive-all-paths.md §3]

## 3) Endpoints + all paths (398 unique, 37 domains, 292 paths)

Source: `runehall-all-endpoints-consolidated.json` — generated 2026-12-02T17:33:04Z, counts {'domains': 37, 'endpoints': 398, 'paths': 292}. Zero duplicate URL+method. Methods for bundle api/ paths are inferred from bundle usage. Note in source file: "Read-only merge, no new probing, no logins. No public API catalogue/OpenAPI exists for api.runehall.com or api.rh420.xyz – internal api/ paths are the client-call inventory from the public rh420 bundle (index.e8fe373b.js, SHA-256 243ad968...), not a server spec. Methods for bundle api/ paths are inferred from bundle usage. Authenticated paths must not be probed without developer authorisation. thor.rh420.xyz has NO endpoint invented – purpose unknown. Re-merged 2026-12-02 17:33 UTC to fix stale 'planned - verify before use' flags on runehall.kodakgp.com routes (verified live Dec 2 15:15 UTC) and add api.runehall.kodakgp.com Worker 'api-runehall' (verified live Dec 2 17:19 UTC). No other entries changed; no new probing, no logins."

**By method:** {'GET': 345, 'POST': 42, 'DELETE': 2, 'PATCH': 5, 'WS': 3, 'OPTIONS': 1}. **By type:** {'app': 45, 'websocket': 11, 'root': 5, 'api': 159, 'admin': 1, 'cdn': 8, 'stale_sitemap_route_on_v2': 10, 'asset': 18, 'asset_css': 2, 'game_route': 43, 'sitemap_route': 86, 'seo': 9, 'fairness': 1}.

**By host:** api.rh420.xyz 149, lootwave.com 115, rh420.xyz 45, runehall.com 33, runehall.kodakgp.com 7, ws.rh420.xyz 7, v2.rh420.xyz 5, cdn.runehall.com 3, runefair.com 3, api.runehall.kodakgp.com 3, 420.rh420.xyz 1, 420.rh420.xyz:6005 1, 420.runehall.com 1, 69.rh420.xyz 1, 69.runehall.com 1, api.lootwave.com 1, api.runehall.com 1, blog.runehall.com 1, cdn.rh420.xyz 1, crash.runehall.com 1, jbl.runehall.com 1, kodakgp.com 1, mcp-node.runehall.com 1, p2.rh420.xyz 1, p2.runehall.com 1, runehall-v39ruhvdj1.btgpub.online 1, runehall.runehall.com 1, sockets.runehall.com 1, stage.sportbook.work 1, staging.runehall.com 1, sunrise.runehall.com 1, thor.rh420.xyz 1, wss.lootwave.com 1, wss.runehall.com 1, www.lootwave.com 1, www.rh420.xyz 1, www.runehall.com 1, www.v2.rh420.xyz 1

**Status counts (deep-dive-all-paths.md §11):** 200: 165, 403: 43, 502: 4, 522: 3, 0: 3, 404: 2, 301: 2, unprobed/bundle-referenced: 146+. All 101 rh420 entries and all 144 unique thor URLs are already in the 398. Thor file is 157 entries = 144 unique URLs — 13 URLs appear twice under different types; the merge deduplicated them.

### 3.1 420.rh420.xyz (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0001 | GET | / | app | 200 | none | Health-check responder, body 'OK' / health-check responder, body 'OK' (2 bytes) |

### 3.2 420.rh420.xyz:6005 (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0002 | GET | / | websocket | None | Bearer nexus-token | Pusher WS host from game-logic bundle parse (420.rh420.xyz, ws port 6005, wss 443, cluster empty). |

### 3.3 420.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0003 | GET | / | root | 403 | None | Cloudflare challenge page |

### 3.4 69.rh420.xyz (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0004 | GET | / | app | not probed as HTTP | unknown | Resolves; first cert May 24 2023 / unknown - not probed in Dec 1 sweep |

### 3.5 69.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0005 | GET | / | root | 403 | None | Cloudflare challenge page |

### 3.6 api.lootwave.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0006 | GET | / | api | 200 | none – anonymous Laravel session cookies issued | Body {"Date":"2026-12-01 21:17:02"}, Content-Type application/json, no challenge / Laravel API root {"Date":"2026-12-01 21:17:02"} / Unauthenticated GET, JSON {"Date":"2026-12-01 21:17:02"}, Laravel session cookies, no challenge |

### 3.7 api.rh420.xyz (149 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0007 | GET | / | api | 200 | none – anonymous Laravel session cookies issued | Body {"Date":"2026-12-01 20:51:51"}, Content-Type application/json, Cache-Control no-cache, private. No CSP/COEP/COOP/CORP/permissions-policy/referrer-policy |
| ep-0008 | GET | /admin/site-status | api | bundle-referenced, not separately probed | admin – unknown | Admin link found in rh420 bundle. Listed for inventory only – do not probe without owner/developer authorisation / Admin link in bundle. Do not probe without authorisation. |
| ep-0009 | GET | /api/action/mod | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0010 | GET | /api/affiliates/access | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0011 | GET | /api/affiliates/balances | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0012 | GET | /api/affiliates/campaigns | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0013 | GET | /api/affiliates/claims | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0014 | GET | /api/affiliates/clicks | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0015 | GET | /api/affiliates/commission-breakdown | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0016 | GET | /api/affiliates/overview | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0017 | GET | /api/affiliates/performance | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0018 | GET | /api/affiliates/referrals | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0019 | GET | /api/affiliates/stats | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0020 | POST | /api/auth/login | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0021 | DELETE | /api/auth/logout | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0022 | POST | /api/auth/password-reset | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0023 | POST | /api/balance | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0024 | GET | /api/boosts | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0025 | POST | /api/broadcasting/auth | api | bundle-referenced, not separately probed | session / nexus-token (bundle) | Referenced in rh420 bundle as the broadcasting auth endpoint (axios baseURL api.rh420.xyz). Do not call without a valid session / Pusher broadcasting auth endpoint; namespace App.Events. |
| ep-0026 | GET | /api/casino/american-roulette | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | American Roulette init: GET api/casino/american-roulette -> {house_edge, max_pot, max_wager, min_wager}. Store default houseEdge 2 is a placeholder overwritten by this init. |
| ep-0027 | POST | /api/casino/american-roulette | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0028 | POST | /api/casino/american-roulette/limits/multipliers | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | CORRECTED 2026-12-02 via rh420-game-logic-table.json: method is POST api/casino/american-roulette/limits/multipliers {mines} (payload key 'mines' is copied verbatim from the bundle and looks reused from another game – do not rely on it). Previous GET was inferred from the 149-string bundle inventory. / Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0029 | GET | /api/casino/american-roulette/{id} | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | American Roulette fetch bet: GET api/casino/american-roulette/{id}. |
| ep-0030 | GET | /api/casino/baccarat | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Baccarat init: GET api/casino/baccarat -> {game, limits}. |
| ep-0031 | POST | /api/casino/baccarat | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0032 | GET | /api/casino/baccarat/{id} | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Baccarat fetch bet: GET api/casino/baccarat/{id}. |
| ep-0033 | PATCH | /api/casino/baccarat/{id} | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Baccarat action: PATCH api/casino/baccarat/{id} {…payload}. |
| ep-0034 | GET | /api/casino/blackjack | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Blackjack init: GET api/casino/blackjack -> {game, limits}. Limits (min/max wager, max pot) are API-provided; store defaults are placeholders. |
| ep-0035 | POST | /api/casino/blackjack | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0036 | GET | /api/casino/blackjack/{id} | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Blackjack fetch bet: GET api/casino/blackjack/{id}. |
| ep-0037 | PATCH | /api/casino/blackjack/{id} | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Blackjack action: PATCH api/casino/blackjack/{id} {…payload} – hit/stand/double/split and ACCEPT_INSURANCE/REJECT_INSURANCE. Server decides legality (game.can_split/can_double/can_insure). |
| ep-0038 | GET | /api/casino/chests | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0039 | PATCH | /api/casino/chests-battles | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0040 | POST | /api/casino/chests-game | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0041 | POST | /api/casino/crash | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0042 | GET | /api/casino/crash/bet | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0043 | GET | /api/casino/crash/history | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. Query: ?page= |
| ep-0044 | POST | /api/casino/dice | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0045 | GET | /api/casino/flower-poker | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0046 | POST | /api/casino/hilo | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0047 | POST | /api/casino/keno | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0048 | POST | /api/casino/limbo | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0049 | GET | /api/casino/lucky-wheel | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Lucky Wheel init: GET api/casino/lucky-wheel -> {min_wager, house_edge, max_pot, high_risk_max_pot}. Risks low/medium/high; segments 10/20/30/40/50 (default 30). |
| ep-0050 | POST | /api/casino/lucky-wheel | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0051 | GET | /api/casino/lucky-wheel/{id} | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Lucky Wheel fetch bet: GET api/casino/lucky-wheel/{id}. |
| ep-0052 | POST | /api/casino/mines | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0053 | POST | /api/casino/mines/bet | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0054 | POST | /api/casino/mines/cashout | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0055 | GET | /api/casino/mines/limits/multipliers | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0056 | POST | /api/casino/plinko | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0057 | GET | /api/casino/slots | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Space Slots (in-house original, not a provider slot) init: GET api/casino/slots -> {limits: {house_edge, max_pot, max_wager, min_wager}}. Fixed 20 lines. |
| ep-0058 | POST | /api/casino/slots | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0059 | POST | /api/casino/slots/limits/multipliers | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | CORRECTED 2026-12-02 via rh420-game-logic-table.json: method is POST api/casino/slots/limits/multipliers {mines} (payload key 'mines' is copied verbatim from the bundle and looks reused – do not rely on it). Previous GET was inferred from the 149-string bundle inventory. / Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0060 | GET | /api/casino/slots/{id} | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Space Slots fetch bet: GET api/casino/slots/{id}. |
| ep-0061 | GET | /api/casino/video-poker | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Video Poker init: GET api/casino/video-poker -> {active, limits}. |
| ep-0062 | POST | /api/casino/video-poker | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0063 | PATCH | /api/casino/video-poker/deal | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | CORRECTED 2026-12-02 via rh420-game-logic-table.json: method is PATCH api/casino/video-poker/deal {hold: [card indexes]} – draw replaces non-held cards. Previous GET was inferred from the 149-string bundle inventory. / Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0064 | GET | /api/casino/video-poker/{id} | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Video Poker fetch bet: GET api/casino/video-poker/{id}. |
| ep-0065 | POST | /api/casino/x99_990x | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0066 | GET | /api/challenge | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0067 | GET | /api/challenge/settings | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0068 | GET | /api/chat | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0069 | GET | /api/chat-settings | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0070 | POST | /api/chat/action | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0071 | GET | /api/chat/ignores | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0072 | GET | /api/chat/ignores/sync | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0073 | GET | /api/chest/user/favourites | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0074 | POST | /api/crypto/order | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0075 | GET | /api/daily-chest | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0076 | GET | /api/duel | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Duels list: GET api/duel -> list of duels. |
| ep-0077 | POST | /api/duel | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0078 | DELETE | /api/duel/{id} | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Duels cancel: DELETE api/duel/{id}. |
| ep-0079 | GET | /api/duel/{id} | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Duels fetch: GET api/duel/{id}. |
| ep-0080 | PATCH | /api/duel/{id} | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Duels join: PATCH api/duel/{id} {seed}. Guest joins a duel created by the host. |
| ep-0081 | GET | /api/fairness/seed | api | None | Bearer nexus-token | GET api/fairness/seed – fetch current seed (server_seed_hash, client seed, nonce). |
| ep-0082 | POST | /api/fairness/seed | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. / POST api/fairness/seed {client_seed} – change client seed (max 96 chars). |
| ep-0083 | GET | /api/freespins | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0084 | GET | /api/games/history | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0085 | GET | /api/gift-cards | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0086 | POST | /api/gift-cards/redeem | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0087 | GET | /api/home/rows | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0088 | GET | /api/kinguin/promos | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0089 | GET | /api/lossback | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0090 | POST | /api/lossback/reset | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0091 | GET | /api/notices | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0092 | GET | /api/notification-settings | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0093 | POST | /api/notifications/read-all | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0094 | GET | /api/notifications/unread-count | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0095 | POST | /api/order | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0096 | GET | /api/order/fetch | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. Query: ?type= |
| ep-0097 | GET | /api/partners/link | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0098 | POST | /api/password | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0099 | GET | /api/poker-tourney/events | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0100 | GET | /api/poker/balance | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0101 | POST | /api/poker/exchange | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | CORRECTED 2026-12-02 via rh420-game-logic-table.json: method is POST api/poker/exchange {amount, action: 'buy'/'sell'} (chips <-> currency). Previous GET was inferred from the 149-string bundle inventory. / Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0102 | GET | /api/poker/leaderboard?period={daily/weekly/monthly/yearly/default}&showBy={profit/wager/hands} | api | None | Bearer <redacted> (authenticated paths); root GET is unauthenticated | Poker leaderboard: GET api/poker/leaderboard?period={daily/weekly/monthly/yearly/default}&showBy={profit/wager/hands}. Periods Today/This Week/This Month/This Year/All Time. |
| ep-0103 | GET | /api/promos/bonus | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0104 | GET | /api/promos/deposit-bonus-claim | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0105 | GET | /api/promos/races | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0106 | GET | /api/promos/rollover | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0107 | POST | /api/provider-games/original | api | None | Bearer nexus-token | POST /api/provider-games/original {name} – per-game RTP, server-side data (OriginalGameRTP chunk). |
| ep-0108 | GET | /api/provider/games | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0109 | GET | /api/providers | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0110 | POST | /api/raffle/award | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0111 | GET | /api/raffle/tickets | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0112 | GET | /api/raffles | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0113 | GET | /api/rain-pool | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0114 | POST | /api/re-auth | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0115 | GET | /api/rewards | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0116 | GET | /api/rewards-all | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. Query: ?page= |
| ep-0117 | GET | /api/rewards/affiliates | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0118 | GET | /api/rewards/gift-chests | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0119 | GET | /api/rewards/monthly | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0120 | GET | /api/rewards/rakeback | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0121 | GET | /api/rewards/vip-chest-keys | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. Query: ?type=cases |
| ep-0122 | GET | /api/rhc | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0123 | POST | /api/rhc/redeem | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0124 | GET | /api/rollover/rules | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0125 | GET | /api/site-status | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0126 | POST | /api/slide-games | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0127 | GET | /api/slide-games/bet | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0128 | GET | /api/sports | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0129 | GET | /api/sports-bet | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0130 | POST | /api/sports/bet | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0131 | GET | /api/sports/settings | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0132 | GET | /api/stream | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0133 | GET | /api/swap/balance | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0134 | GET | /api/swap/fetch | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. Query: ?page= |
| ep-0135 | GET | /api/tasks | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0136 | POST | /api/tip | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0137 | GET | /api/tournaments | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0138 | GET | /api/user | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0139 | GET | /api/user/balance | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0140 | GET | /api/user/referrals | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. Query: ?page= |
| ep-0141 | GET | /api/user/search | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0142 | GET | /api/user/self-exclusion | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0143 | GET | /api/user/stats | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0144 | GET | /api/user/two-factor | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0145 | GET | /api/user/two-factor/disable | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0146 | GET | /api/user/verify-email | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0147 | GET | /api/v1/advent/calendars | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0148 | GET | /api/vip/ranks | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0149 | GET | /api/vip/wager-promotions | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0150 | GET | /api/vip/wager-promotions/boosts | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0151 | GET | /api/vip/wager-promotions/summary | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0152 | POST | /api/wallet | api | None | Bearer nexus-token (authenticated paths); root GET is unauthenticated | Client-call inventory from rh420 bundle index.e8fe373b.js (149 api/ strings). Method inferred from bundle usage, not a server OpenAPI spec. Trailing / or ? in bundle means the client appends an id/page. |
| ep-0153 | POST | /broadcasting/user-auth | api | None | Bearer nexus-token | Pusher user-auth endpoint. |
| ep-0154 | GET | /nova/resources/users/ | api | bundle-referenced, not separately probed | Laravel Nova admin – unknown | Laravel Nova admin URL found in rh420 bundle. Listed for inventory only – do not probe without owner/developer authorisation |
| ep-0155 | GET | /nova/resources/users/{user_id} | admin | None | admin | Laravel Nova admin URL in bundle. Do not probe without authorisation. |

### 3.8 api.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0156 | GET | / | api | 403 | Cloudflare challenge | Laravel API root. No public docs. Internal paths are in the bundle, not in a public catalogue |

### 3.9 api.runehall.kodakgp.com (3 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0396 | GET | / | api | 200 | none | Verified live 2026-12-02 17:19 UTC: 200, {"Date":"2026-12-02 17:19:49"} - identical to https://api.rh420.xyz/ at the same second. Cloudflare Worker 'api-runehall' (deployment bbbcac66177a4cd99aadce15e3cfd939), proxies ONLY https://api.rh420.xyz. |
| ep-0397 | OPTIONS | / | api | 204 | none | Verified live 2026-12-02 17:19 UTC: 204 No Content, Access-Control-Allow-Origin: * (OPTIONS preflight, Origin: evil.example in the probe). Worker 'api-runehall' proxies ONLY https://api.rh420.xyz. |
| ep-0398 | GET | /api/balance | api | 302 | none | Verified live 2026-12-02 17:19 UTC: 302 Found, Location: https://api.rh420.xyz - upstream returns the same 302 with the same redirect body, passed through honestly, not faked as success. An authenticated call would follow the same upstream behaviour. (Note: bundle inventory lists POST api/balance on api.rh420.xyz; this probe was GET via the Worker.) Worker 'api-runehall' proxies ONLY https://api.rh420.xyz. |

### 3.10 blog.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0157 | GET | / | app | 403 | Cloudflare challenge | WordPress blog; game/payment guides are public via search, root probe was challenged / Cloudflare challenge page |

### 3.11 cdn.rh420.xyz (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0158 | GET | / | cdn | 404 | none | Cloudflare 404 page / Cloudflare Not Found page |

### 3.12 cdn.runehall.com (3 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0159 | GET | / | cdn | 403 | Cloudflare challenge | Root is challenged; asset paths are used by the app, e.g. /gallery/sports-common-2026-1.png and /gallery/sportsbook-widget.css / Cloudflare challenge page |
| ep-0160 | GET | /gallery%2Fsports-common-2026-1.png | cdn | 200 | none | Official sports banner image used in the RuneHall AIO banner slider; MD5-verified against the live bundle asset Dec 2 |
| ep-0161 | GET | /gallery/sportsbook-widget.css | cdn | bundle-referenced, not separately probed | unknown | Widget CSS loaded by the rh420 staging sportsbook SDK |

### 3.13 crash.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0162 | GET | / | app | 403 | Cloudflare challenge | First cert Jun 29 2023; purpose not stated publicly / Cloudflare challenge page |

### 3.14 jbl.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0163 | GET | / | root | 403 | None | Cloudflare challenge page |

### 3.15 kodakgp.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0164 | GET | /api/health | api | 200 | none | Returns {"ok":true,"service":"kodakgp","brand":"kodakGP","site":"https://kodakgp.com","chat":true,"rateUnit":"USD per 1M GP","usdPerMilDesk":0.21,"deskBand":{"min":0.21,"mid":0.21,"max":0.26}} |

### 3.16 lootwave.com (115 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0165 | GET | / | stale_sitemap_route_on_v2 | 200 on lootwave.com; 404 on v2.rh420.xyz except / | None | From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0166 | GET | / | app | 200 | none | LootWave app, 9,068-byte shell. Bundle /assets/index.1d3f585c.js talks to api.lootwave.com / wss.lootwave.com / Lootwave app (9,068-byte SPA shell) / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0167 | GET | /assets/index.1d3f585c.js | asset | 200 | none | 684,480 bytes, SHA-256 a2ce9207…; API https://api.lootwave.com, WS https://wss.lootwave.com / Main JS bundle 684,480 B, SHA-256 a2ce9207...; talks to api.lootwave.com / wss.lootwave.com |
| ep-0168 | GET | /assets/index.c8e9e1c0.css | asset_css | 200 | None | Main CSS for lootwave.com build |
| ep-0169 | GET | /casino/99x_990x | stale_sitemap_route_on_v2 | 200 on lootwave.com; 404 on v2.rh420.xyz except / | None | From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0170 | GET | /casino/baccarat | stale_sitemap_route_on_v2 | 200 on lootwave.com; 404 on v2.rh420.xyz except / | None | From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0171 | GET | /casino/blackjack | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from lootwave.com/scrape.json. / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0172 | GET | /casino/chest-battles | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0173 | GET | /casino/chests | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0174 | GET | /casino/chests/aerial | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0175 | GET | /casino/chests/afk | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0176 | GET | /casino/chests/air-drop | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0177 | GET | /casino/chests/big-w | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0178 | GET | /casino/chests/blind-box | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0179 | GET | /casino/chests/block-party | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0180 | GET | /casino/chests/boost-pad | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0181 | GET | /casino/chests/bot-lobby | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0182 | GET | /casino/chests/build-battle | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0183 | GET | /casino/chests/bush-camper | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0184 | GET | /casino/chests/card-shark | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0185 | GET | /casino/chests/cave-crawl | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0186 | GET | /casino/chests/ceiling-shot | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0187 | GET | /casino/chests/charging-up | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0188 | GET | /casino/chests/clutch-or-kick | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0189 | GET | /casino/chests/controller-crate | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0190 | GET | /casino/chests/creative-mode | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0191 | GET | /casino/chests/critter-crate | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0192 | GET | /casino/chests/demo-derby | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0193 | GET | /casino/chests/derby-day | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0194 | GET | /casino/chests/diamond-dig | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0195 | GET | /casino/chests/drift-king | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0196 | GET | /casino/chests/drip-check | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0197 | GET | /casino/chests/drop-zone | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0198 | GET | /casino/chests/dungeon-run | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0199 | GET | /casino/chests/earbud-drop | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0200 | GET | /casino/chests/eco-round | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0201 | GET | /casino/chests/egg-farm | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0202 | GET | /casino/chests/egg-hunt | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0203 | GET | /casino/chests/extra-life | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0204 | GET | /casino/chests/final-circle | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0205 | GET | /casino/chests/flip-reset | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0206 | GET | /casino/chests/fluffy-friends | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0207 | GET | /casino/chests/fresh-kicks | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0208 | GET | /casino/chests/full-buy | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0209 | GET | /casino/chests/gift-wrap | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0210 | GET | /casino/chests/golden-goal | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0211 | GET | /casino/chests/hardcore-mode | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0212 | GET | /casino/chests/hat-trick | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0213 | GET | /casino/chests/hatch-day | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0214 | GET | /casino/chests/headshot | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0215 | GET | /casino/chests/hot-drop | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0216 | GET | /casino/chests/kickoff | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0217 | GET | /casino/chests/knife-round | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0218 | GET | /casino/chests/lag-spike | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0219 | GET | /casino/chests/low-tops | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0220 | GET | /casino/chests/lucky-dip | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0221 | GET | /casino/chests/main-quest | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0222 | GET | /casino/chests/mana-burn | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0223 | GET | /casino/chests/monster-box | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0224 | GET | /casino/chests/neon-stable | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0225 | GET | /casino/chests/no-scope | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0226 | GET | /casino/chests/noob-kit | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0227 | GET | /casino/chests/overtime | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0228 | GET | /casino/chests/penalty-shootout | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0229 | GET | /casino/chests/ping-999 | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0230 | GET | /casino/chests/pit-stop | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0231 | GET | /casino/chests/pocket-money | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0232 | GET | /casino/chests/rage-quit | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0233 | GET | /casino/chests/rare-drop | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0234 | GET | /casino/chests/respawn | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0235 | GET | /casino/chests/shiny-hunt | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0236 | GET | /casino/chests/side-quest | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0237 | GET | /casino/chests/skill-issue | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0238 | GET | /casino/chests/sky-island | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0239 | GET | /casino/chests/spray-and-pray | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0240 | GET | /casino/chests/sticker-pack | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0241 | GET | /casino/chests/storm-circle | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0242 | GET | /casino/chests/sweaty-lobby | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0243 | GET | /casino/chests/tap-in | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0244 | GET | /casino/chests/third-party | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0245 | GET | /casino/chests/top-bins | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0246 | GET | /casino/chests/touch-grass | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0247 | GET | /casino/chests/walkout | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0248 | GET | /casino/chests/wallbang | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0249 | GET | /casino/chests/warm-up | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0250 | GET | /casino/chests/wilderness | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0251 | GET | /casino/chests/window-shopping | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0252 | GET | /casino/chests/wizard-tower | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0253 | GET | /casino/classic-crash | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0254 | GET | /casino/crash | stale_sitemap_route_on_v2 | 200 on lootwave.com; 404 on v2.rh420.xyz except / | None | From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0255 | GET | /casino/dice | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from lootwave.com/scrape.json. / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0256 | GET | /casino/keno | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from lootwave.com/scrape.json. / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0257 | GET | /casino/limbo | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from lootwave.com/scrape.json. / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0258 | GET | /casino/lucky-wheel | stale_sitemap_route_on_v2 | 200 on lootwave.com; 404 on v2.rh420.xyz except / | None | From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0259 | GET | /casino/mines | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from lootwave.com/scrape.json. / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0260 | GET | /casino/originals | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from lootwave.com/scrape.json. / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0261 | GET | /casino/roulette | stale_sitemap_route_on_v2 | 200 on lootwave.com; 404 on v2.rh420.xyz except / | None | From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0262 | GET | /casino/slots | stale_sitemap_route_on_v2 | 200 on lootwave.com; 404 on v2.rh420.xyz except / | None | From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0263 | GET | /casino/upgrader | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0264 | GET | /casino/video-poker | stale_sitemap_route_on_v2 | 200 on lootwave.com; 404 on v2.rh420.xyz except / | None | From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0265 | GET | /duels | stale_sitemap_route_on_v2 | 200 on lootwave.com; 404 on v2.rh420.xyz except / | None | From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0266 | GET | /fairness | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0267 | GET | /help-sitemap.xml | seo | 200 | none | 29 blog URLs, all 200 / 29 blog URLs per Lootwave deep-dive; not enumerated in scrape.json |
| ep-0268 | GET | /poker | stale_sitemap_route_on_v2 | 200 on lootwave.com; 404 on v2.rh420.xyz except / | None | From results/v2.rh420.xyz/scrape.json sitemapUrls; v2 sitemap is the old RuneHall-template list on the lootwave.com host; 17 game paths 404 on v2 itself / Sitemap URL from v2.rh420.xyz/scrape.json. |
| ep-0269 | GET | /policies | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0270 | GET | /policies/aml | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0271 | GET | /policies/chat | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0272 | GET | /policies/minors | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0273 | GET | /policies/rollover | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0274 | GET | /policies/terms-and-conditions | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0275 | GET | /policies/withdrawals | sitemap_route | 200 | None | From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0276 | GET | /races | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0277 | GET | /rewards | game_route | 200 | none | Lootwave sitemap route / From results/lootwave.com/scrape.json sitemapUrls; all 200 on lootwave.com per Lootwave deep-dive sitemap sweep / Sitemap URL from lootwave.com/scrape.json. |
| ep-0278 | GET | /robots.txt | seo | 200 | none | Detailed robots: Allow /, disallows /account, /Bank, /bets/history, /notifications, /safe, /vault, /affiliates, /rewards/tasks, /rewards/chests, /founder-door, /fairness/seed, /m/b/, /a/, /login-register, /forgot-password, /password-reset/, /user/, /early-access, /casino/chest-battles/, /*?view= / Detailed robots.txt; disallows /account, /Bank, /bets/history, /notifications, /safe, /vault, /affiliates, /rewards/tasks, /rewards/chests, /founder-door, /fairness/seed, /m/b/, /a/, /login-register, /forgot-password, /password-reset/, /user/, /early-access, /casino/chest-battles/, /*?view=; sitemaps sitemap.xml + help-sitemap.xml |
| ep-0279 | GET | /sitemap.xml | seo | 200 | none | 158 real Lootwave URLs, all 200. Full list is in results/lootwave.com/scrape.json – not fully enumerated here; core routes are lootwave-* below / 158 URLs per Lootwave deep-dive; results/lootwave.com/scrape.json lists 100 of them (included above as sitemap_route entries) |

### 3.17 mcp-node.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0280 | GET | / | app | 403 | Cloudflare challenge | One cert ever, Sep 30-Dec 29 2026. Purpose unknown – ask developer / Cloudflare challenge page (1,893 bytes) |

### 3.18 p2.rh420.xyz (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0281 | GET | / | app | 0 | None | Poker client URL linked in the rh420 Poker chunk (external_lobby). Actual poker game (hand play, pots, rake, shuffling) runs on this separate poker server. Returned HTTP 000 / 0 bytes on 2026-12-02 – unreachable from this VM at check time; do NOT treat p2.rh420.xyz as confirmed live. |

### 3.19 p2.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0282 | GET | / | app | 403 | Cloudflare challenge | Purpose not stated in public sources / Cloudflare challenge page |

### 3.20 rh420.xyz (45 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0283 | GET | / | app | 200 | None | Sitemap URL mirrored on rh420.xyz. |
| ep-0284 | GET | / | app | 200 | none | Full RuneHall app shell, 8,128 bytes, no challenge. Same SPA template as runehall.com, different build |
| ep-0285 | GET | /assets/Baccarat.7e02cc73.js | asset | 200 | none | Baccarat chunk (Vue: PlaceBet.vue, BaccaratBetDetails.vue). Lazy chunk from rh420 bundle index.e8fe373b.js, fetched HTTP 200 on 2026-12-02. 25341 bytes. |
| ep-0286 | GET | /assets/bet.c3474071.js | asset | 200 | none | Shared bet component chunk, listed in table sources; byte size not recorded in table file. Lazy chunk from rh420 bundle index.e8fe373b.js, fetched HTTP 200 on 2026-12-02. |
| ep-0287 | GET | /assets/Blackjack.4a9945ec.js | asset | 200 | none | Blackjack chunk (Vue: Blackjack.vue, PlaceBet.vue). Lazy chunk from rh420 bundle index.e8fe373b.js, fetched HTTP 200 on 2026-12-02. 24463 bytes. |
| ep-0288 | GET | /assets/Duels.6cd90d4b.js | asset | 200 | none | Duels chunk (Vue: Duels.vue). 599,880 bytes – most of it is the bundled Three.js 3D dice renderer, not game rules. Lazy chunk from rh420 bundle index.e8fe373b.js, fetched HTTP 200 on 2026-12-02. 599880 bytes. |
| ep-0289 | GET | /assets/FlowerPoker.d2f7c355.js | asset | 200 | none | Flower Poker chunk, listed in table sources; byte size not recorded in table file. Lazy chunk from rh420 bundle index.e8fe373b.js, fetched HTTP 200 on 2026-12-02. |
| ep-0290 | GET | /assets/GameFooter.3a1de001.js | asset | 200 | none | GameFooter chunk: fairness link defaults to /fairness/seed, else current route + ?view=fairness. Lazy chunk from rh420 bundle index.e8fe373b.js, fetched HTTP 200 on 2026-12-02. |
| ep-0291 | GET | /assets/index.7289d021.css | asset | 200 | none | 355,006 bytes, SHA-256 cd9e4e88… |
| ep-0292 | GET | /assets/index.e8fe373b.js | asset | 200 | none | Main JS bundle, 3,678,424 bytes, SHA-256 243ad968…; API base https://api.rh420.xyz, WS https://ws.rh420.xyz; 90 lazy chunk names, same structure as runehall.com with different hashes |
| ep-0293 | GET | /assets/LuckyWheel.41f17397.js | asset | 200 | none | Lucky Wheel chunk (Vue: PlaceBet.vue, LuckyWheel.vue). Lazy chunk from rh420 bundle index.e8fe373b.js, fetched HTTP 200 on 2026-12-02. 23153 bytes. |
| ep-0294 | GET | /assets/OriginalGameRTP.f43de2f4.js | asset | 200 | none | OriginalGameRTP chunk: POST /api/provider-games/original {name} for per-game RTP (API-provided, not hardcoded). Lazy chunk from rh420 bundle index.e8fe373b.js, fetched HTTP 200 on 2026-12-02. |
| ep-0295 | GET | /assets/Poker.b001b1c8.js | asset | 200 | none | Poker lobby chunk (Vue: UpcomingEvents.vue, PokerBalanceWidget, PokerControlBar). Lobby/balance only; hand play is on p2.rh420.xyz. Lazy chunk from rh420 bundle index.e8fe373b.js, fetched HTTP 200 on 2026-12-02. 35425 bytes. |
| ep-0296 | GET | /assets/RouletteGame.64280be1.js | asset | 200 | none | American Roulette chunk (Vue: PlaceBet.vue). Lazy chunk from rh420 bundle index.e8fe373b.js, fetched HTTP 200 on 2026-12-02. 48124 bytes. |
| ep-0297 | GET | /assets/Slots.b56bb195.js | asset | 200 | none | Space Slots chunk (Vue: PlaceBet.vue, SlotsSymbol.vue). Lazy chunk from rh420 bundle index.e8fe373b.js, fetched HTTP 200 on 2026-12-02. 40444 bytes. |
| ep-0298 | GET | /assets/VPoker.94105fba.js | asset | 200 | none | Video Poker chunk (Vue: PlaceBet.vue). Lazy chunk from rh420 bundle index.e8fe373b.js, fetched HTTP 200 on 2026-12-02. 17151 bytes. |
| ep-0299 | GET | /casino/99x_990x | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0300 | GET | /casino/american-roulette | app | 200 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0301 | GET | /casino/baccarat | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0302 | GET | /casino/blackjack | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0303 | GET | /casino/chest-battles | app | 200 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0304 | GET | /casino/chests | app | 200 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0305 | GET | /casino/classic-crash | app | 200 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0306 | GET | /casino/crash | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0307 | GET | /casino/dice | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0308 | GET | /casino/flower-poker | app | 200 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0309 | GET | /casino/games | app | 200 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0310 | GET | /casino/hilo | app | 200 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0311 | GET | /casino/keno | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0312 | GET | /casino/limbo | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0313 | GET | /casino/lucky-wheel | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0314 | GET | /casino/mines | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0315 | GET | /casino/originals | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0316 | GET | /casino/plinko | app | 200 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0317 | GET | /casino/roulette | game_route | 200 | none | Sitemap route, app shell, no challenge / Sitemap URL mirrored on rh420.xyz. |
| ep-0318 | GET | /casino/slide | app | 200 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0319 | GET | /casino/slots | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0320 | GET | /casino/video-poker | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0321 | GET | /duels | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0322 | GET | /fairness/seed | app | 200 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0323 | GET | /poker | game_route | 200 | none | Sitemap route, app shell, no challenge / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL mirrored on rh420.xyz. |
| ep-0324 | GET | /robots.txt | seo | 200 | none | Byte-identical to runehall.com robots.txt |
| ep-0325 | GET | /sitemap.xml | seo | 200 | none | Serves runehall.com sitemap, 18 game URLs (see rh420-game-*) |
| ep-0326 | GET | /sports | app | 200 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0327 | GET | /sportsbook | app | 200 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |

### 3.21 runefair.com (3 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0328 | GET | / | app | 522 | none | Fairness verifier, Cloudflare 522 origin down (confirmed on retry) / Cloudflare error page, error code 522 |
| ep-0329 | GET | /verify/runehall/ | api | 522 | none | Verify pattern linked by both apps, with client seed, server seed, nonce in URL: /verify/runehall/<…>?clientSeed=…&serverSeed=…&nonce=… – exact parameter names from bundle links; verifier is down / Pattern linked by both apps with client seed / server seed / nonce in URL; host itself is 522 origin down |
| ep-0330 | GET | /verify/runehall/{seed_name} | fairness | 522 | None | Per-bet verifier URL built by GameSeed component. runefair.com was 522 (origin down) Dec 1. |

### 3.22 runehall-v39ruhvdj1.btgpub.online (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0331 | GET | /assets/sdk/init.js | cdn | bundle-referenced, not separately probed | none | Production sportsbook SDK loaded by runehall.com, initialised ke=runehall |

### 3.23 runehall.com (33 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0332 | GET | / | app | 403 | Cloudflare challenge | Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0333 | GET | / | app | 403 | Cloudflare challenge | SPA shell behind challenge; bundle /assets/index.dd3e3ba4.js |
| ep-0334 | GET | /assets/index.1870a256.css | asset | 200 | none (behind app) | 355,006 bytes, SHA-256 4adcfb3a… |
| ep-0335 | GET | /assets/index.dd3e3ba4.js | asset | 200 | none (behind app) | Main JS bundle, 3,551,298 bytes, SHA-256 ebba4275…; API base https://api.runehall.com, WS https://wss.runehall.com |
| ep-0336 | GET | /casino/99x_990x | game_route | 403 | Cloudflare challenge | Sitemap route / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0337 | GET | /casino/american-roulette | app | 403 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0338 | GET | /casino/baccarat | game_route | 403 | Cloudflare challenge | Sitemap route; 000 on one sweep pass, 403 on other probes – transient / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0339 | GET | /casino/blackjack | game_route | 403 | Cloudflare challenge | Sitemap route; 000 on one sweep pass, 403 on other probes – transient / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0340 | GET | /casino/chest-battles | app | 403 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0341 | GET | /casino/chests | app | 403 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0342 | GET | /casino/classic-crash | app | 403 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0343 | GET | /casino/crash | game_route | 403 | Cloudflare challenge | Sitemap route / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0344 | GET | /casino/dice | game_route | 403 | Cloudflare challenge | Sitemap route / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0345 | GET | /casino/flower-poker | app | 403 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0346 | GET | /casino/games | app | 403 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0347 | GET | /casino/hilo | app | 403 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0348 | GET | /casino/keno | game_route | 403 | Cloudflare challenge | Sitemap route / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0349 | GET | /casino/limbo | game_route | 403 | Cloudflare challenge | Sitemap route / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0350 | GET | /casino/lucky-wheel | game_route | 403 | Cloudflare challenge | Sitemap route / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0351 | GET | /casino/mines | game_route | 403 | Cloudflare challenge | Sitemap route / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0352 | GET | /casino/originals | game_route | 403 | Cloudflare challenge | Sitemap route; 000 on one sweep pass, 403 on other probes – transient / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0353 | GET | /casino/plinko | app | 403 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0354 | GET | /casino/roulette | game_route | 403 | Cloudflare challenge | Sitemap route / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0355 | GET | /casino/slide | app | 403 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0356 | GET | /casino/slots | game_route | 403 | Cloudflare challenge | Sitemap route / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0357 | GET | /casino/video-poker | game_route | 403 | Cloudflare challenge | Sitemap route; 000 on one sweep pass, 403 on other probes – transient / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0358 | GET | /duels | game_route | 403 | Cloudflare challenge | Sitemap route / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0359 | GET | /fairness/seed | app | 403 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0360 | GET | /poker | game_route | 403 | Cloudflare challenge | Sitemap route; connection failed (000) on one sweep pass, 403 on other probes – transient, not a different behaviour / App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. / Sitemap URL (runehall.com). rh420.xyz equivalent serves 200. / Sitemap URL from rh420.xyz/scrape.json. |
| ep-0361 | GET | /robots.txt | seo | 200 | none | Host: https://runehall.com, Sitemap: https://runehall.com/sitemap.xml. Byte-identical on rh420.xyz |
| ep-0362 | GET | /sitemap.xml | seo | 200 | none | 18 game URLs (see rh-game-*). rh420.xyz serves this same sitemap |
| ep-0363 | GET | /sports | app | 403 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |
| ep-0364 | GET | /sportsbook | app | 403 | None | App route found in rh420 bundle manifest. runehall.com equivalent returns 403 challenge on plain GET. |

### 3.24 runehall.kodakgp.com (7 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0365 | GET | / | app | 200 | none | Cloudflare Worker 'runehall' serving the RuneHall page. Not part of runehall.com/rh420.xyz estate |
| ep-0366 | GET | /api/kodakgp/health | api | 200 | none | Verified live 2026-12-02 15:15 UTC: 200, {"ok":true,"service":"kodakgp",...} via Worker runehall proxy to https://kodakgp.com/api/health. Stale "planned - verify before use" flag fixed in Dec 2 re-merge (deep-dive-all-paths.md §8). |
| ep-0367 | GET | /api/rh420/ | api | 200 | none | Verified live 2026-12-02 15:15 UTC: 200, {"Date":"2026-12-02 15:15:40"} via Worker runehall proxy to https://api.rh420.xyz/. Stale "planned - verify before use" flag fixed in Dec 2 re-merge (deep-dive-all-paths.md §8). |
| ep-0368 | GET | /api/runehall/ | api | 403 | none | Verified live 2026-12-02 15:15 UTC: 403 Cloudflare challenge passthrough - upstream api.runehall.com challenges Worker subrequests, proxy returns the challenge honestly, no bypass. Stale "planned - verify before use" flag fixed in Dec 2 re-merge (deep-dive-all-paths.md §8). |
| ep-0369 | GET | /cdn/ | cdn | 200 | none | Verified live 2026-12-02 15:15 UTC via the asset it serves: GET /cdn/gallery%2Fsports-common-2026-1.png returned 200, 221,477 bytes (see ep-0394). Bare /cdn/ root not separately probed. Worker proxy to https://cdn.runehall.com/. Stale "planned - verify before use" flag fixed in Dec 2 re-merge (deep-dive-all-paths.md §8). |
| ep-0394 | GET | /cdn/gallery%2Fsports-common-2026-1.png | cdn | 200 | none | Verified live 2026-12-02 15:15 UTC: 200, 221,477 bytes via Worker runehall /cdn/ proxy to https://cdn.runehall.com/gallery%2Fsports-common-2026-1.png. Official sports banner image used in the RuneHall AIO banner slider. |
| ep-0395 | GET | /api-proxy | api | 200 (estate hosts) / 403 (host not allowed) | none | Verified live 2026-12-02 15:15 UTC: 200 for allowlisted estate hosts, 403 {"error":"host not allowed: example.com"} otherwise. Allowlist: api.runehall.com, runehall.com, cdn.runehall.com, api.rh420.xyz, rh420.xyz, kodakgp.com, kinguin.net + www variants. Route the RuneHall AIO page API Console actually calls. No secrets exposed. |

### 3.25 runehall.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0370 | GET | / | root | 403 | None | Cloudflare challenge page |

### 3.26 sockets.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0371 | GET | / | websocket | 403 | Cloudflare challenge | Socket host, challenge on plain GET / Cloudflare challenge page |

### 3.27 stage.sportbook.work (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0372 | GET | /assets/sdk/init.js | cdn | bundle-referenced, not separately probed | none | Staging sportsbook SDK loaded by live rh420 build, initialised ke=runehall-stage. runehall.com loads production host instead |

### 3.28 staging.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0373 | GET | / | app | 0 | none | Dead – no DNS, no HTTP response / dead - no DNS, no HTTP |

### 3.29 sunrise.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0374 | GET | / | root | 403 | None | Cloudflare challenge page |

### 3.30 thor.rh420.xyz (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0375 | GET | / | app | not probed as HTTP | unknown | Resolves. First cert Jun 1 2024, expired Apr 28 2025. Purpose unknown. No endpoint, bundle reference, or sitemap entry found – do not assume it serves an app or API |

### 3.31 v2.rh420.xyz (5 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0376 | GET | / | app | 200 | none | Lootwave app, 5,879-byte shell, title 'Lootwave / Provably Fair Games'. Bundle /assets/index.d8937075.js talks to api.runehall.com / wss.runehall.com / Lootwave app (5,879-byte SPA shell) |
| ep-0377 | GET | /assets/index.3ee25da1.css | asset_css | 200 | None | Main CSS for v2 build |
| ep-0378 | GET | /assets/index.d8937075.js | asset | 200 | none | 528,950 bytes, SHA-256 0a1b315a…; API https://api.runehall.com, WS https://wss.runehall.com / Main JS bundle 528,950 B, SHA-256 0a1b315a...; talks to api.runehall.com / wss.runehall.com |
| ep-0379 | GET | /robots.txt | seo | 200 | none | Stale RuneHall-style robots: Allow /, Host https://lootwave.com, Sitemap https://lootwave.com/sitemap.xml / Old RuneHall-style file: Allow: /, Host: https://lootwave.com, Sitemap: https://lootwave.com/sitemap.xml |
| ep-0380 | GET | /sitemap.xml | seo | 200 | none | Stale: 18 RuneHall game URLs on lootwave.com host; 17 of them 404 on v2 itself / Stale 18-URL RuneHall game list on lootwave.com host; paths 404 on v2 itself |

### 3.32 ws.rh420.xyz (7 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0381 | GET | / | websocket | 502 | none on plain GET | Socket-only server; plain GET 502, no challenge gate |
| ep-0382 | GET | /chest-battles | websocket | 502 | Bearer nexus-token (Socket.IO, extraHeaders + query token) | Socket.IO channel on ws.rh420.xyz. Root GET is 502 (socket-only, no challenge). |
| ep-0383 | WS | /chest-battles | websocket | bundle-referenced, not separately probed | nexus-token from localStorage (bundle) | Chest Battles socket channel in rh420 bundle |
| ep-0384 | GET | /crash | websocket | 502 | Bearer nexus-token (Socket.IO, extraHeaders + query token) | Socket.IO channel on ws.rh420.xyz. Root GET is 502 (socket-only, no challenge). |
| ep-0385 | WS | /crash | websocket | bundle-referenced, not separately probed | nexus-token from localStorage (bundle) | Crash socket channel in rh420 bundle |
| ep-0386 | GET | /slide | websocket | 502 | Bearer nexus-token (Socket.IO, extraHeaders + query token) | Socket.IO channel on ws.rh420.xyz. Root GET is 502 (socket-only, no challenge). |
| ep-0387 | WS | /slide | websocket | bundle-referenced, not separately probed | nexus-token from localStorage (bundle) | Slide socket channel in rh420 bundle |

### 3.33 wss.lootwave.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0388 | GET | / | websocket | 404 | none | Stock nginx 404 page, no challenge – origin reachable / stock nginx 404 page (146 bytes) / Plain GET, stock nginx 404, no challenge |

### 3.34 wss.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0389 | GET | / | websocket | 403 | Cloudflare challenge | Socket host in runehall.com bundle; plain GET returns challenge, not a socket handshake |

### 3.35 www.lootwave.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0390 | GET | / | app | 301 | none | 301 to https://lootwave.com/ / redirect to https://lootwave.com/ |

### 3.36 www.rh420.xyz (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0391 | GET | / | app | 301 | none | 301 to https://rh420.xyz/ / redirect to https://rh420.xyz/ |

### 3.37 www.runehall.com (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0392 | GET | / | app | 403 | Cloudflare challenge | Same Cloudflare IPs as runehall.com / Cloudflare challenge page |

### 3.38 www.v2.rh420.xyz (1 endpoints)

| ID | Method | Path | Type | Status | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| ep-0393 | GET | / | app | 0 | unknown | Resolves but never connects / unknown - never connects |

**Sitemap routes (18, served by both runehall.com and rh420.xyz):** `/`, `/poker`, `/duels`, `/casino/dice`, `/casino/mines`, `/casino/limbo`, `/casino/crash`, `/casino/slots`, `/casino/roulette`, `/casino/blackjack`, `/casino/keno`, `/casino/baccarat`, `/casino/originals`, `/casino/99x_990x`, `/casino/lucky-wheel`, `/casino/video-poker` (+ root/duels duplicates in scrape). robots.txt byte-identical (Host: https://runehall.com); rh420 serves runehall.com sitemap. [deep-dive.md]

**Lootwave sitemap gap:** 158 + 29 URLs claimed, 100 in scrape.json, 86 + 13 + 10 in the consolidated file — 58 + 29 URLs remain unenumerated in every source. [deep-dive-all-paths.md §12]

**Socket channels:** wss.runehall.com/crash, /slide, /chest-battles; ws.rh420.xyz/crash, /slide, /chest-battles; 420.rh420.xyz:6005 (Pusher); wss.lootwave.com (404 nginx). **Admin paths in bundle only, not probed:** https://api.rh420.xyz/admin/site-status, https://api.rh420.xyz/nova/resources/users/

## 4) Tech stack — full

Source: `tech-cdn-stack-full-scope.md`; cross-correlated tech_stack; `deep-dive.md`; `lootwave-deep-dive.md`.

- **Backend: Laravel / PHP.** Evidence: api.rh420.xyz and api.lootwave.com plain GET return JSON `{"Date":"..."}` plus Laravel XSRF-TOKEN + session cookies, Cache-Control: no-cache, private; bundle references `/api/broadcasting/auth`, `/admin/site-status`, `/nova/resources/users/`. API hosts: api.runehall.com, api.rh420.xyz, api.lootwave.com, api.runehall.kodakgp.com.

- **Admin (bundle-referenced only, reachability unverified — ask developer, do not probe):** Laravel Nova `/nova/resources/users/`, `/admin/site-status`. Horizon/Telescope: named in recon-max.py SAFE_PATHS as probe targets in that pasted file only; NOT probed live and NOT confirmed present — do not assert.

- **Auth/session:** token `nexus-token` in `window.localStorage['nexus-token']`, profile cache `nexus-profile`, `Authorization: Bearer <nexus-token>`, also in query string; cleared on HTTP 401 and on logout (DELETE api/auth/logout). Login POST api/auth/login, re-auth POST api/re-auth, password reset POST api/auth/password-reset, two-factor api/user/two-factor. On HTTP 409, client sets localStorage['ip-banned']=true and reloads.

- **Broadcasting / realtime:** Pusher, client key in public bundle (truncated, not a server secret), authEndpoint https://api.rh420.xyz/api/broadcasting/auth, namespace App.Events, user-auth endpoint /broadcasting/user-auth, pong timeout 6000 ms. Socket.IO ws.rh420.xyz/crash, /slide, /chest-battles; wss.runehall.com; Pusher host 420.rh420.xyz:6005. See §6 for the 10 named Pusher channels.

- **Frontend SPA:** Vue SPA (vendor-vue chunks; Pusher/socket.io vendor-realtime). Axios defaults: baseURL=https://api.rh420.xyz, withCredentials=false, validateStatus always true. See §8 for bundle detail.

- **Sportsbook:** production SDK host `runehall-v39ruhvdj1.btgpub.online` (ke=runehall, loaded by runehall.com and lootwave.com bundles); staging SDK host `stage.sportbook.work` (ke=runehall-stage, loaded by the live rh420 build — rh420 points at staging sportsbook). Native sports API: GET api/sports?, GET api/sports/settings, POST api/sports/bet, DELETE api/sports/. Sports odds source / event feed behind BetSdk widget is third-party; internal API not in rh420 bundle.

- **Poker:** Poker Mavens, separate server https://p2.rh420.xyz (linked as external_lobby in rh420 Poker chunk Poker.b001b1c8.js). HTTP 000 on 2026-12-02, NOT confirmed live. Tracker fix: confirm version/admin/tunnel, upgrade 7.31 to 7.36 if applicable. p2.runehall.com: 403 challenge, purpose not stated in public sources.

- **Blog:** WordPress, blog.runehall.com, 403 challenge on plain GET probe. Tracker fix: confirm WordPress version, update to 7.1.5 if not there.

- **Currencies (direct cashier):** BTC, ETH, LTC, USDT, USDC + OSRS Gold, RS3 Gold. Extended via Kinguin route (labelled separately): SOL, XRP, DOGE, BCH, TRX. Kinguin fiat: USD/EUR/GBP, PayPal, Visa/Mastercard, Paysafecard.

- **Third parties (public site keys truncated):** Turnstile, reCAPTCHA (site key 6Lc0…), Google Tag Manager (G-ZP8…), Intercom, Pusher, Klipy, Gravatar, Google Fonts, unpkg, oldschool.runescape.wiki item images, YouTube, quickchart.io QR, emoji CDN, Zoho Mail, Discord, Cloudflare Browser Insights, runefair.com verifier, Kinguin. Zero tracking params in 91 RuneHall / 194 Lootwave bundle URLs. No origin leak, no wildcard DNS.

- **Fairness:** inputs in bundle (server_seed_hash, client_seed max 96 chars, nonce, seed name), verifier URL https://runefair.com/verify/runehall/{seed.name}?cs={seed.client}&ss={seed.server}&nonce={seed.nonce} (+ optional round/battle_seed/mines/segments/rows). runefair.com 522 down Dec 1 (confirmed on retry). Hash/result formula NOT in bundle — server/verifier-side only.

- **PWA:** installable web application / PWA-style, Cloudflare Browser Insights, Google Tag Manager. Domain registered 2022-02-06.

- **Kodak GP (separate platform, for context):** canonical repo Ashes2Ashley/kodak-aio (main 4060bb57), kodakgp main fffef620 storefront, kodak-play release/2026-10-15-cinematic (0e48d2b) Play runtime authority, kodakhq operator/control-plane candidate, preview Worker `home` bug (only `/` crashes), play.kodakgp.com Cloudflare 530, core build 121 files / 110 tests, push failed 403 (GitHub App lacks contents-write). [MEMORY.md]

## 5) CDN stack — full

Source: `deep-dive-cdn-stack.md`; `tech-cdn-stack-full-scope.md`; cross-correlated cdn_stack.

- **Cloudflare account:** damienbmk@gmail.com, account ID 3d6c06df593089a953cc119dd6faf6be. Nameservers josephine.ns.cloudflare.com / noel.ns.cloudflare.com. Zones: kodakgp.com af4c9924aae3cf8b1df792cfeb51ba71 (active), rh420.xyz 14937f8318983baf6f1041f163a2bfbf (pending), runehall.com d3f28518e6d920647fc17c82d62d582a (pending), cloutscape.org f6f7b901c0cf6921f178747285420703.

- **Header posture:** runehall.com full hardened (CSP, COEP require-corp, COOP same-origin, CORP same-origin, origin-agent-cluster, permissions-policy, referrer-policy same-origin, cf-mitigated challenge). rh420.xyz missing CSP/COEP/COOP/CORP/permissions-policy/referrer-policy/cf-mitigated; X-Frame-Options SAMEORIGIN and X-Content-Type-Options nosniff present. lootwave.com weakest — missing even X-Frame-Options, X-XSS-Protection, X-Content-Type-Options. runehall.kodakgp.com 200 (133,626 B, only `cache-control: no-cache` — no CSP/XFO/HSTS).

- **cdn.runehall.com:** 403 Cloudflare challenge on root GET; asset URLs under /gallery/ and /assets/ served via app/CDN. Gallery banner https://cdn.runehall.com/gallery%2Fsports-common-2026-1.png, 221,477 bytes, via Worker /cdn/ 200. Own cert Oct 22 2026–Jan 20 2027.

- **cdn.rh420.xyz:** 404 Cloudflare Not Found page, byte-identical to cdn.runehall.com 404, 27,150 bytes, 0 references in rh420-bundle.js — dead CDN name, DNS still exists.

- **Kinguin images:** images.kinguin.net (Akamai), root 403 expected — asset paths are what matter. Official Kinguin gift-card artwork on runehall.kodakgp.com (9 denominations).

- **rh420 hashed assets:** 8 rh420 hashed banner assets + cdn.runehall.com sports banner, loaded as live CDN URLs in the RuneHall page (inlining made file 1,155,968 bytes and undeployable). Bundle counts in rh420-bundle.js: cdn.runehall.com 2 (the 2 gallery URLs), cdn.rh420.xyz 0, images.kinguin.net 0, stage.sportbook.work 2, btgpub.online 0, runefair.com 3.

- **Sportsbook SDK hosts:** production runehall-v39ruhvdj1.btgpub.online (opaque, first developer question after thor/mcp-node), staging stage.sportbook.work.

- **Tunnel:** wzl2 / aio-tunnel, Ubuntu wzl2 as Kodak tunnel endpoint, Cloudflare Tunnel for Kodak; no RuneHall origin/Tunnel config in sources — not asserted.

- **Live CDN checks Dec 2 17:31–17:32 UTC (20 public roots):** rh420.xyz 200 (8,128 B, last-modified moved Nov 30 → Dec 2 16:04 UTC), lootwave.com 200 (9,068 B, cf-cache-status: HIT), v2.rh420.xyz 200 (5,879 B), api.lootwave.com 200 + cookies, images.kinguin.net/ 403 Akamai (HSTS, XFO/XSS/nosniff). Inconclusive 000 (egress timeout, not a status change): cdn.runehall.com/ (was 403 Dec 1; assets 200 Dec 2 via Worker), runefair.com (was 522 Dec 1), wss.runehall.com (was 403 Dec 1). [deep-dive-cdn-stack.md]

## 6) NODE INFO — every node we know

Source: cross-correlated node_info; `deep-dive-cdn-stack.md`; `deep-dive-all-paths.md`; `redops-cdn-thirdparty.md`. No invented nodes.

### 6.1 531-node correlation map (Cookbook)

- **531-node correlation map built (Cookbook Mission Board, 2026-10-11, VERIFIED):** 45 multi-platform exact matches, 2 variant groups, 12 fuzzy leads. Cross-platform matches stay LEADS per doctrine — no node/match named in the sources visited. Dossier contents not opened; handle lists not extracted.

- Counts behind it: 552 handles tracked, 114 IG handles, 30 profiles mapped, 10 watchlist targets, 13 dossiers, 30 profiles, 14 vault links, 60 modules, 12 Discord sweeps, 64 dorking handles, 33 people, 1,463 bonus codes. [deep-dive-handles.md]

### 6.2 420.rh420.xyz:6005 — Pusher / realtime node

- **420.rh420.xyz:6005** — Pusher/realtime server. Plain GET 200, body `OK` (2 bytes). Headers Dec 2: `uwebsockets: 20`, CORS `*`, Allow-Headers include `X-Auth-Token`, `X-CSRF-TOKEN`, `XSRF-TOKEN`, `X-Socket-Id` — CORS-open, answering `OK` to anyone. Live cert Let's Encrypt to Dec 3 2026; Google wildcard also covers it; 76 certs, first cert 2023-05-23. [deep-dive-cdn-stack.md; consolidated domains]

- 10 named Pusher channels with exact events (from rh420 bundle): `app-version` → AppVersionPublished, `battles` → ChestBattleStatus, `duels` → DuelCreated, `exchange-rates` → ExchangeRatesUpdated, `games` → GamePlayed, `general_chat` → ChatMessageCreated, `rain-pool` → RainPoolUpdated, `site-status` → .status.changed, plus 2 more in §8. [deep-dive-js-bundles.md]

### 6.3 mcp-node.runehall.com — unknown, first developer question

- **mcp-node.runehall.com** — purpose unknown. One cert ever Sep 30–Dec 29 2026 (Let's Encrypt, 1 cert), HTTP 403 Cloudflare challenge (1,893-byte challenge page). Name suggests an MCP / tool-exposing node — flagged as first developer question in redops-cdn-thirdparty.md, **not asserted exposed**. Ask developer what it is, what it exposes, and whether it should be internet-reachable.

### 6.4 REDOPS worker node (Cookbook)

- **REDOPS worker node online — 13 dossiers · 30 profiles · 14 vault links · 60 modules** and **watch ARMED · cadence 15m · sink discord** (Cookbook Mission Board header/live activity, Dec 2). This is Cookbook's own worker node, not a RuneHall node — do not conflate it with the Cloudflare Workers in §7.

### 6.5 Every subdomain/node host — role/status (43-host list)

- **420.rh420.xyz** — health-check responder, body 'OK' (2 bytes) (HTTP 200)

- **420.runehall.com** — Cloudflare challenge page (HTTP 403)

- **69.rh420.xyz** — unknown - not probed in Dec 1 sweep (HTTP not probed as HTTP in Dec 1 sweep)

- **69.runehall.com** — Cloudflare challenge page (HTTP 403)

- **api.lootwave.com** — Laravel API root {"Date":"2026-12-01 21:17:02"} (HTTP 200)

- **api.rh420.xyz** — Laravel API. Plain GET returns 200 JSON {"Date":"2026-12-01 20:51:51"} + XSRF-TOKEN + session cookies, no auth, no challenge (HTTP 200)

- **api.runehall.com** — Cloudflare challenge on plain GET (HTTP 403)

- **blog.runehall.com** — Cloudflare challenge page (HTTP 403)

- **cdn.rh420.xyz** — Cloudflare Not Found page (HTTP 404)

- **cdn.runehall.com** — Cloudflare challenge page (HTTP 403)

- **crash.runehall.com** — Cloudflare challenge page (HTTP 403)

- **jbl.runehall.com** — Cloudflare challenge page (HTTP 403)

- **kodakgp.com** — Kodak GP storefront. GET /api/health returns {"ok":true,"service":"kodakgp","brand":"kodakGP","usdPerMilDesk":0.21} – verified live Dec 2 2026 (HTTP 200)

- **lootwave.com** — Lootwave app (9,068-byte SPA shell) (HTTP 200)

- **mcp-node.runehall.com** — Cloudflare challenge page (1,893 bytes) (HTTP 403)

- **p2.rh420.xyz** — Poker client / separate poker server (hand play, pots, rake) – unreachable HTTP 000 on 2026-12-02, NOT confirmed live (HTTP 0)

- **p2.runehall.com** — Cloudflare challenge page (HTTP 403)

- **rh420.xyz** — RuneHall on a second domain, confirmed by owner. No challenge, weaker headers than runehall.com. First cert May 23 2023. No wildcard DNS. (HTTP 200)

- **runefair.com** — Cloudflare error page, error code 522 (HTTP 522)

- **runehall-v39ruhvdj1.btgpub.online** — Production sportsbook SDK host loaded by runehall.com and lootwave.com bundles (ke=runehall) (HTTP not fetched as a page)

- **runehall.com** — Cloudflare 'Just a moment...' challenge on plain GET; real app behind it (HTTP 403)

- **runehall.kodakgp.com** — Cloudflare Worker 'runehall' serving the RuneHall AIO page (133,626 bytes, deployment 777ce1c9dab24ffab3057b21c91ad6c8). Worker proxy routes VERIFIED live 2026-12-02 15:15 UTC: /api/kodakgp/health 200, /api/rh420/ 200 {"Date":"2026-12-02 15:15:40"}, /api/runehall/ 403 Cloudflare challenge passthrough, /cdn/gallery%2Fsports-common-2026-1.png 200 (221,477 bytes), /api-proxy 200 for estate hosts / 403 host-not-allowed otherwise. Separate from runehall.com. (HTTP 200)

- **runehall.runehall.com** — Cloudflare challenge page (HTTP 403)

- **sockets.runehall.com** — Cloudflare challenge page (HTTP 403)

- **stage.sportbook.work** — Staging sportsbook SDK host loaded by the live rh420 build (ke=runehall-stage) (HTTP not fetched as a page)

- **staging.runehall.com** — dead - no DNS, no HTTP (HTTP 0)

- **sunrise.runehall.com** — Cloudflare challenge page (HTTP 403)

- **thor.rh420.xyz** — unknown (HTTP not probed as HTTP in Dec 1 sweep)

- **v2.rh420.xyz** — Lootwave app (5,879-byte SPA shell) (HTTP 200)

- **ws.rh420.xyz** — Socket-only server, no challenge. Plain GET 502 Bad Gateway (Cloudflare cannot reach HTTP origin) (HTTP 502)

- **wss.lootwave.com** — stock nginx 404 page (146 bytes) (HTTP 404)

- **wss.runehall.com** — Cloudflare challenge on plain GET; socket host in runehall.com bundle (HTTP 403)

- **www.lootwave.com** — redirect to https://lootwave.com/ (HTTP 301)

- **www.rh420.xyz** — redirect to https://rh420.xyz/ (HTTP 301)

- **www.runehall.com** — Cloudflare challenge page (HTTP 403)

- **www.v2.rh420.xyz** — unknown - never connects (HTTP 0)

- **api.runehall.kodakgp.com** — Cloudflare Worker 'api-runehall' (deployment bbbcac66177a4cd99aadce15e3cfd939, created 2026-12-02T17:18:36Z), custom domain on zone kodakgp.com, cert 7a3247d2-9b47-409f-99bb-465cf22d1fa4, domain record 031db4de19bbbe54cfe74641c2e527b4aaf92d15. Proxies ONLY https://api.rh420.xyz (path/method/headers/body forwarded, CORS *, OPTIONS 204). Verified live 2026-12-02 17:19 UTC: GET / 200 {"Date":"2026-12-02 17:19:49"} identical to api.rh420.xyz; /api/balance 302 to api.rh420.xyz. (HTTP 200)

- **Additional hosts in the 43-host cross-correlated list not in the 37 consolidated domains:** api.runehall.kodakgp.com (Worker proxy, §7), promptforge.kodakgp.com (Prompt Forge, §12), whalesclub.kodakgp.com / agents.kodakgp.com (Whales Club, §14), play.kodakgp.com (Kodak Play, 530), cookbook.cloutscape.org (Cookbook, §13), cloutscape.org. [cross-correlated hosts_full]

### 6.6 p2.rh420.xyz — Poker node

- **p2.rh420.xyz — Poker client / separate poker server (hand play, pots, rake). HTTP 000 / 0 bytes on 2026-12-02, NOT confirmed live.** Linked as external_lobby in rh420 Poker chunk (Poker.b001b1c8.js). No CT history queried in sweeps. Do not treat as confirmed live. p2.runehall.com: 403 challenge, purpose not stated in public sources.

### 6.7 Socket nodes

- **ws.rh420.xyz** — socket-only server, no challenge. Plain GET 502 Bad Gateway (16 bytes, Cloudflare cannot reach HTTP origin), Google wildcard *.rh420.xyz. Channels: ws.rh420.xyz/crash, /slide, /chest-battles (Socket.IO, auth = nexus-token).

- **wss.runehall.com** — Cloudflare challenge on plain GET (403); socket host in runehall.com bundle. Channels: wss.runehall.com/{crash,slide,chest-battles}. Live cert Google wildcard Oct 22 2026–Jan 20 2027; individual LE cert to Dec 13 2026 (70 certs, first Jun 29 2023).

- **wss.lootwave.com** — stock nginx 404 page (146 bytes), no challenge — origin reachable. **sockets.runehall.com** — 403 challenge, first cert Jun 29 2023, LE to Jan 2 2027.

- **Broadcasting/auth:** /api/broadcasting/auth (Pusher authEndpoint https://api.rh420.xyz/api/broadcasting/auth), /broadcasting/user-auth, Pusher key in public bundle (truncated).

- **thor.rh420.xyz** — resolves, no HTTP response within 10s on re-check Dec 2, DNS left null (local resolver returned egress-proxy 198.18.200.230); first cert 2024-06-01, expired 2025-04-28, 20 certs; purpose unknown — no endpoint invented.

## 7) WORKER INFO — full Worker inventory

Source: cross-correlated workers; `redops-worker-proxy.md`; `deep-dive-cdn-stack.md`; MEMORY.md (Whales Club).

### 7.1 runehall.kodakgp.com — Worker 'runehall'

- **Worker 'runehall', custom domain https://runehall.kodakgp.com, zone kodakgp.com, enabled, production. Size 133,626 bytes, deployment 777ce1c9dab24ffab3057b21c91ad6c8, deployed 2026-12-02 04:59 UTC. Domain record 19afcb2387739cbd6acc9642061a2dfc162a0cb8, cert 89fba2ef-3492-4fe1-a1c0-10a4052fe1e7.** Title: 'RuneHall — Receipts, Payments, Gift Cards, Ads & API' (no 'AIO Premium').

- **KV:** namespace 33f57500fb134150a31ff1ae0c038fd6 (PAGES), keys rh00–rh04 + rh_count=5, 30,000 chars each; Worker reassembles the page at request time (5 KV reads per page load, no cache). Source: ~/workspace/worker-runehall.js; deploy scripts ~/workspace/deploy-runehall-worker.py, ~/workspace/deploy-chunks.py, ~/workspace/stage-runehall-html.py; export ~/workspace/your_files/runehall-aio-premium/runehall-aio-premium.html.

- **Routes verified live 2026-12-02 15:15 UTC:** `/` 200, `/api/kodakgp/health` 200, `/api/rh420/` 200, `/api/runehall/` 403 (Cloudflare challenge passed through honestly; upstream challenges Worker subrequests — challenge bypass does NOT work, verified 403 twice), `/cdn/gallery%2Fsports-common-2026-1.png` 200 (221,477 bytes), `/api-proxy?url=…` 200 for estate hosts / 403 host-not-allowed otherwise, OPTIONS from evil.example → 204 with CORS `*`.

- **/api-proxy allowlist (11 exact hosts):** api.runehall.com, runehall.com, cdn.runehall.com, api.rh420.xyz, rh420.xyz, kodakgp.com, kinguin.net + www variants. No secrets exposed. Allowlist is exact-hostname + https-only (solid) but too broad (whole kinguin.net / kodakgp.com / runehall.com roots, /admin/* and /nova/* via /api/rh420/).

- **Worker proxy findings (redops-worker-proxy.md, 11 paths):** unauthenticated relay to api.rh420.xyz — anyone can call all 149 bundle API paths, any method, no key; money paths still need a real nexus-token and gift-card redeem needs code+captcha, so no direct money-out, but free recon/abuse via his domain and CORS `*` callable from any website. Forwards all caller headers including Cookie/Authorization, passes Set-Cookie back, follows redirects without re-checking host, no auth/rate limit. Page has no CSP/X-Frame-Options/Permissions-Policy/HSTS. Key-maker keys aren't real (good randomness via crypto.getRandomValues, in-memory only, 0 localStorage/sessionStorage calls in exported page). Fix order in file: (1) challenge in front of api.rh420 (root cause), (2) require a key on proxy routes, (3) CORS `*` → only his three domains, (4) rate-limit + cache page, (5) shrink allowlist to exact paths, (6) stop forwarding Cookie/Authorization, strip Set-Cookie, (7) block /admin/* and /nova/*, (8) page security headers, (9) relabel key maker practice-only and drop `rh_live_`, (10) generic errors + restrict /cdn/ to gallery.

- **Verified NOT possible:** bypassing runehall.com challenge, reaching non-allowlisted / internal / http / localhost hosts, reading KV directly, stealing a real API key from Worker.

### 7.2 api.runehall.kodakgp.com — Worker 'api-runehall'

- **Worker 'api-runehall', deployment bbbcac66177a4cd99aadce15e3cfd939, created 2026-12-02T17:18:36Z, entry point worker.js, fetch handler only. Custom domain api.runehall.kodakgp.com, zone kodakgp.com, enabled, domain record 031db4de19bbbe54cfe74641c2e527b4aaf92d15, cert 7a3247d2-9b47-409f-99bb-465cf22d1fa4. Source: ~/workspace/worker-api-runehall.js. Existing Worker 'runehall' was NOT touched.**

- **Proxies ONLY https://api.rh420.xyz** — path/query/method/headers (except host) and body forwarded, Authorization / Cookie forwarded as sent, Set-Cookie returned, CORS `*` + OPTIONS 204. No other host proxied, no secrets exposed.

- **Verified live 2026-12-02 17:19 UTC (after 60s propagation):** GET / → 200 `{"Date":"2026-12-02 17:19:49"}` — identical to api.rh420.xyz at the same second. OPTIONS (Origin: evil.example) → 204. GET /api/balance → 302 Found, Location: https://api.rh420.xyz — upstream returns the same 302, passed through honestly, not faked as success.

### 7.3 whales-club Worker

- **Worker 'whales-club' (Static Assets), index.html 6,816,146 bytes, custom domain whalesclub.kodakgp.com (formerly agents.kodakgp.com, domain moved from ama-gameroom to whales-club 2026-12-01 ~20:17 EST). Verified live HTTP 200, title 'Agents Kodak GP — Whales Club'. Workers.dev preview https://whales-club.runehall.workers.dev/. Static only (no forms, no API calls) — old deposit-claim/cashout/referral/admin flows parked, not deleted. [MEMORY.md]**

### 7.4 ama-gameroom Worker (backup)

- **Old 'ama-gameroom' Worker was NOT deleted** — still deployed with its KV namespace (ama-gameroom) and all its data intact, so the old page/backend can be restored by moving the domain back. Backup of its script: ~/workspace/games-page/ama-gameroom-backup-2026-12-01.js. [MEMORY.md]

### 7.5 Cookbook Linked Workers — 24

Source: Cookbook deep-pull 2026-12-02 12:28–12:29 EST, read-only. Header: '24 Workers in this fleet'. No per-worker URL/host or live status displayed on cards — only name, category tag, deployed date, endpoint count, verification badge ('verify scope', 'verify before use', or 'inspect first'). Each card has 'Inspect' and 'Open in Cloudflare' buttons (destinations not shown); only reaper-worker and cloutscape-site also have a 'Probe' button. Inspect / Open / Probe were NOT clicked, so live status and destinations were not inspected. No worker is named for rh420.xyz, RuneHall, or api.runehall.com; the fleet is YouTube/discovery, R2-reader, utility, plus the reaper-worker Discord webhook and the cloutscape-site/cookbook hosts. Storage infra: R2 agency-osint-snapshots.

- **reaper-worker** — discord-webhook, deployed 2026-10-25, 2 endpoints, badge: verify scope, Probe available

- **cloutscape-site** — cookbook-host, deployed 2026-10-15, 5 endpoints, badge: verify scope, Probe available

- **codename-youtube** — None, deployed None, None endpoints, badge: None

- **youtube-research** — None, deployed None, None endpoints, badge: None

- **youtube-discovery** — None, deployed None, None endpoints, badge: None

- **osint-aggregator** — None, deployed None, None endpoints, badge: None

- **cloutscape-youtube** — None, deployed None, None endpoints, badge: None

- **cookbook-youtube** — discovery-tool, deployed 2026-10-25, 1 endpoints, badge: verify scope

- **cookbook** — None, deployed None, None endpoints, badge: None

- **cloutscape** — None, deployed None, None endpoints, badge: None

- **youtube-channel-catalog** — None, deployed None, None endpoints, badge: None

- **youtube-channel-archiver** — None, deployed None, None endpoints, badge: None

- **codex-tracker** — None, deployed None, None endpoints, badge: None

- **agency-osint** — None, deployed None, None endpoints, badge: None

- **agency-osint-snapshots** — None, deployed None, None endpoints, badge: None

- **youtube-research-tool** — None, deployed None, None endpoints, badge: None

- **youtube-content-aggregator** — None, deployed None, None endpoints, badge: None

- **r2-reader** — r2-reader, deployed 2026-10-25, 3 endpoints, badge: verify before use

- **osint-youtube** — None, deployed None, None endpoints, badge: None

- **content-intel** — None, deployed None, None endpoints, badge: None

- **cloutscape-site-clone** — None, deployed None, None endpoints, badge: None

- **youtube-research-replacement** — None, deployed None, None endpoints, badge: None

- **youtube-research-tool-1** — None, deployed None, None endpoints, badge: None

- **cloutscape-youtube-research** — utility, deployed 2026-10-25, 1 endpoints, badge: inspect first

### 7.6 PromptForge Deploy

- **PromptForge Deploy target:** Pages Functions + Cloudflare KV when server storage is set up — not inventoried live (client-side only). Deploy copies handlers to the server; secrets are written as `{{secret:NAME}}` and filled server-side. Hooks Deploy/Test are admin-gated (owner/admin unlock via POST /api/unlock). [promptforge-inventory.md]

### 7.7 Kodak preview Worker

- **Kodak preview Worker (kodak-platform-preview.runehall.workers.dev):** /status returns ok:true, presentation-only, production:false, providers Kodak Originals / Pragmatic Play / BGaming. **`home` bug confirmed in the real repo file deploy/cloudflare/preview-worker/src/index.js — only `/` crashes.** [MEMORY.md, Nov 28–29]

## 8) JS bundles — full

Source: `deep-dive-js-bundles.md` (28,444 bytes, 13 sections); `rh420-game-logic.json`; `deep-dive.md`. Key-like values redacted to first 4 characters.

- **rh420 bundle re-verified Dec 2:** https://rh420.xyz/assets/index.e8fe373b.js, 3,678,424 bytes, SHA-256 243ad968… ✅ matches Dec 1. rh420 CSS: index.7289d021.css, 355,006 bytes, SHA cd9e4e88… ✅ matches Dec 1 prefix.

- **runehall.com bundle could NOT be re-downloaded Dec 2:** runehall.com/assets/index.dd3e3ba4.js returns HTTP 200 but the 8,128-byte SPA index shell (HTML), not JS. www.runehall.com → 522 origin timeout. cdn.runehall.com/assets/… → 404. runehall CSS = same 8,128-byte shell. Shells saved as runehall-bundle-2026-12-02-SHELL.html / runehall-css-2026-12-02-SHELL.html (SHA 784b40fe…). No saved copy of the runehall bundle exists anywhere in the workspace — Dec 1 fetched and hashed it but didn't save it. All runehall-side diff values are **Dec 1 recorded (3,551,298 bytes, SHA ebba4275…), NOT re-verified Dec 2.**

- **Lootwave bundles:** v2 Lootwave index.d8937075.js 528,950 bytes (0a1b315a…), lootwave.com index.1d3f585c.js 684,480 bytes (a2ce9207…). Shared Lootwave vendor chunks. lootwave.com source map live 200 / v2 404.

- **200 unique `api/` strings** in rh420 bundle (+ 12 downloaded chunks, 4,522,490 chars): 198 in main bundle alone, 251 occurrences; ~50 more than the 149 in the fairness JSON — affiliates, chat, notifications, VIP, raffles, advent, conversations, template variants. Full list in deep-dive-js-bundles.md §4, 2 false positives marked. (The JSON companion parsed 194 from one section of that file — the 200 figure is the deep-dive's own count.)

- **100 chunk names** (~90 lazy game/app chunks, same names on both builds per Dec 1). 12 chunks on disk; ~63 never downloaded, incl. ClassicCrash, Crash, Dice, Mines, Keno, Limbo, Plinko, Hilo, Slide, NineNine, Sports. Crash chunk 268 bytes apart between builds.

- **93 absolute URLs / 40 hosts** — own estate: api.rh420.xyz, ws.rh420.xyz, p2.rh420.xyz, blog/cdn.runehall.com, stage.sportbook.work, runefair.com. Third parties: Intercom, Klipy, Pusher, Gravatar, quickchart.io QR, emoji CDN, oldschool.runescape.wiki item images. Zero tracking params, re-confirmed. Bundle hardcodes **runehall.com** for OG/meta/canonical links, and contains a Rick Astley YouTube embed ID.

- **120 app routes + 30 `/casino/*` routes** — full lists in deep-dive-js-bundles.md §7. Sitemap game URLs: 18 (see §3).

- **Seeds:** fields `client`, `server`, `server_seed_hash`, `nonce`, `name`, `active`, + verify params mines/rows/segments/battle_seed/round; verifier runefair.com/verify/runehall/…; client seed max 96 chars; seed names limbo/keno/mines/plinko/video-poker/dice/slots/lucky-wheel/crash/roulette/blackjack/baccarat/hilo/chests/slide/flower-poker/x99/x990. **0 hits for sha256/HMAC/createHash/crypto.subtle — fairness hash is server-side, confirmed again.**

- **Sockets:** Socket.IO ws.rh420.xyz/crash, /slide, /chest-battles (auth = nexus-token); Pusher key 3c5d…, authEndpoint /broadcasting/auth, 10 named channels with exact events (see §6.2).

- **20 localStorage keys:** nexus-token, nexus-profile, ip-banned + 17 preference keys (Ref, turboMode, theatre_mode, winThreshold, …); sessionStorage 1 key only (CHUNK_RELOAD_KEY).

- **Headers:** Authorization: Bearer nexus-token, Accept: application/json, Content-Type: application/json, X-XSRF-TOKEN, X-CSRF-TOKEN, X-Socket-Id, X-Currency, plus unexplained X-D / X-P (flagged, not guessed). No X-Api-Key, X-Device, X-Version. Axios: GET 140, POST 79, PATCH 13, DELETE 13, PUT 1; baseURL=https://api.rh420.xyz, withCredentials=false.

- **Admin refs:** /admin/site-status (×2), /nova/resources/users/ (×1) — client-side links only, not proof they answer.

- **Captcha:** Turnstile 0x4A… (33 refs) + reCAPTCHA 6Lc0… (51 refs), no hCaptcha. No Sentry/PostHog.

- **CSS:** rh420 CSS has only 2 external url() refs (/assets/memphis.7497cf98.svg, /images/game/slots/slots_bg.jpg); rest are inline data-URI SVGs; 1 @font-face (swiper-icons, base64 woff).

- **Diff (runehall Dec 1 vs rh420 Dec 2):** rh420 bundle +127,126 bytes; same CSS size, different hash; API base api.runehall.com vs api.rh420.xyz; WS wss.runehall.com vs ws.rh420.xyz; sportsbook production runehall-v39ruhvdj1.btgpub.online (ke=runehall) vs staging stage.sportbook.work (ke=runehall-stage); Crash chunk 268 bytes apart; same 90 chunk names.

- **Gaps:** runehall bundle/CSS unverified Dec 2; ~63 lazy chunks never downloaded; seed→outcome mapping server-side; X-D/X-P purpose unknown; cookie names not resolved.

**Chunk names (100, from deep-dive-js-bundles.md):** Account.56f728e2.js, AdventCalendar.e18121f4.js, Baccarat.7e02cc73.js, BattleProgress.98066a2f.js, BattlesList.2d9fdf10.js, Blackjack.4a9945ec.js, Casino.33ef43a8.js, CasinoTiles.1b51e0f6.js, Challenges.c7e006ec.js, ChestsList.0e6811bb.js, ChestsList.efab9ee7.js, ChestsLiveFeed.499d5803.js, ChipPicker.ef733d4c.js, ClaimMonthly.86d864ca.js, ClassicCrash.b9b02902.js, Crash.1e0aee61.js, DayDetail.ad9690cf.js, Detail.a75c2a28.js, Dice.83c7924e.js, DiscordMark.a20849e1.js, Duels.6cd90d4b.js, EmailVerified.1db93b8d.js, FlowerPoker.d2f7c355.js, ForgotPassword.6b47df6b.js, FreeSpinDetails.128f1039.js, FreeSpins.01c8e764.js, FundsVault.3af7d13f.js, GameCategories.dddadbfa.js, GameFooter.3a1de001.js, HOF.ba8add62.js, Hilo.889b5eec.js, Index.92a6e5ce.js, Keno.bf4174e5.js, Limbo.8bbe1ffc.js, Loading.231b7f1d.js, Lossback.6308429d.js, LuckyWheel.41f17397.js, Mines.6de4afcc.js, NetworkStatus.d9add5e3.js, NineNine.9d0acd13.js, NotFound.1b618e68.js, Notifications.fd6ad0a5.js, OfferCard.a6dd58e9.js, Offers.c1adb7fa.js, OriginalGameRTP.f43de2f4.js, PasswordReset.f10b8f3b.js, Play.23e7307c.js, Play.3a7705d1.js, Play.7417185f.js, Play.c50a991e.js, Plinko.498f9677.js, Poker.b001b1c8.js, Policies.24441732.js, Programme.9b988bba.js, ProviderGames.d6db85f8.js, RaffleDetail.f479038f.js, RaffleTicketingTable.3f8ef2f7.js, Raffles.75db9eaf.js, RafflesWon.e5a2f3d4.js, Referrals.1b039fb3.js, Rewards.c1d49bcb.js, RouletteGame.64280be1.js, SelectMenu.138d2e83.js, Slide.b4cc4fc2.js, Slots.b56bb195.js, Spinner.2238153f.js, Sports.1e5cb4c2.js, SportsBetItem.d0df04c9.js, SportsBetResult.c1548626.js, SportsRules.60e8d01f.js, Stream.909fd9f5.js, Tasks.3d52a72a.js, TermsAndConditions.853b9b19.js, Toggle.62631ca1.js, Transactions.dbc58d4e.js, VPoker.94105fba.js, Vip.a9d7296a.js, VipBoost.30c7a818.js, alert.67d1a872.js, ban.c5e15345.js, bet.c3474071.js, close.a7c6aee3.js, copy.8160a38c.js, flip.54160fd2.js, freespins.f8f5ac2a.js, hit.6b216a93.js, index.e8fe373b.js, kenoClick.e4e31521.js, kenoMiss.97b4282c.js, key.3b2e659b.js, left.2f95a639.js, limboPlay.0998d07a.js, loose.d7ccaa0e.js, merge.b382f893.js, mines_win.2f18589d.js, mucked.ef6ea71c.js, programmeStore.28715571.js, raffles.35282bef.js, tie_suspense.a1340a7d.js, win.4725693c.js

**Absolute URLs in bundle (93, from deep-dive-js-bundles.md):** http://js.pusher.com, https://api-iam.intercom.io, https://api.klipy.com/api/v1, https://api.rh420.xyz, https://api.rh420.xyz/nova/resources/users/, https://blog.runehall.com/, https://cdn.jsdelivr.net/npm/emoji-datasource-apple@6.0.1/img/apple/64, https://cdn.runehall.com/gallery%2Fsports-common-2026-1.png, https://cdn.runehall.com/gallery%2Fsportsbook-widget.css, https://discord.gg/CheapGP, https://discord.gg/sEVPmVgx7r, https://discord.gg/z7YDnNdgJ, https://gravatar.com/profile, https://js.pusher.com, https://npms.io/search?q=ponyfill…, https://oldschool.runescape.wiki/images/thumb/…, https://p2.rh420.xyz, https://quickchart.io/qr?text=$…, https://rh420.xyz, https://runefair.com, https://runefair.com/verify/runehall/$…, https://runehall.com, https://runehall.com/, https://stage.sportbook.work, https://stage.sportbook.work/assets/sdk/init.js, https://t.me/runehallgames, https://twitter.com/RuneHall, https://widget.intercom.io/widget/hjxz…, https://ws.rh420.xyz/chest-battles, https://ws.rh420.xyz/crash, https://ws.rh420.xyz/slide, https://www.instagram.com/runehall_official/, https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0?version=3&autoplay=1&controls=0&&showinfo=0&loop=1, https://x.com/RuneHall

**api/ strings (194 parsed in the JSON companion; 200 unique per deep-dive-js-bundles.md §4):** /api/balance, /api/broadcasting/auth, /api/casino/american-roulette/limits/multipliers, /api/casino/chests, /api/casino/chests-battles/, /api/casino/chests-game, /api/casino/flower-poker, /api/casino/flower-poker/${…}, /api/casino/live-slots/${…}, /api/casino/session, /api/challenge, /api/challenge/${…}, /api/challenge/settings, /api/challenge?only=active, /api/chest/user/favourites, /api/chest/user/favourites/${…}, /api/freespins, /api/freespins/${…}, /api/provider-games/original, /api/provider/game/favourites, /api/provider/game/favourites/${…}, /api/provider/games, /api/provider/games/${…}, /api/providers, /api/rewards/vip-chest-game, /api/rewards/vip-chest-keys, /api/rewards/vip-chest-keys?type=cases, /api/stream, /api/stream/end, /api/stream/start, /api/streamer-refill/claim, /api/swap/balance, /api/tournaments, /api/tournaments/${…}, /api/tournaments/${…}/winners, /api/v1/advent/calendars, /api/v1/advent/calendars/${…}, /api/v1/advent/calendars/${…}/days/${…}, /api/v1/advent/calendars/${…}/days/${…}/rewards/${…}/claim, /api/v1/advent/calendars/${…}/history, api/action/mod, api/affiliates/access, api/affiliates/balances, api/affiliates/campaigns, api/affiliates/claims, api/affiliates/clicks, api/affiliates/commission-breakdown, api/affiliates/overview, api/affiliates/performance, api/affiliates/referrals, api/affiliates/stats, api/auth/login, api/auth/logout, api/auth/password-reset, api/auth/password-reset-link, api/boosts, api/casino/american-roulette, api/casino/american-roulette/, api/casino/baccarat, api/casino/baccarat/, api/casino/baccarat/${…}, api/casino/blackjack, api/casino/blackjack/, api/casino/blackjack/${…}, api/casino/chests-game/, api/casino/crash, api/casino/crash/bet/, api/casino/crash/history?page=, api/casino/dice, api/casino/dice/, api/casino/hilo, api/casino/hilo/, api/casino/hilo/${…}, api/casino/keno, api/casino/keno/, api/casino/limbo, api/casino/limbo/, api/casino/lucky-wheel, api/casino/lucky-wheel/, api/casino/mines, api/casino/mines/, api/casino/mines/bet, api/casino/mines/cashout, api/casino/mines/limits/multipliers, api/casino/plinko, api/casino/plinko/, api/casino/recent-chest-games/${…}, api/casino/slots, api/casino/slots/, api/casino/slots/limits/multipliers, api/casino/video-poker, api/casino/video-poker/, api/casino/video-poker/deal, api/casino/x99_990x, api/casino/x99_990x/, api/chat, api/chat-settings, api/chat/, api/chat/action, api/chat/ignores, api/chat/ignores/, api/chat/ignores/sync, api/conversations/${…}, api/conversations/${…}/messages, api/conversations/${…}/read, api/crypto/order, api/crypto/order/, api/crypto/order?type=, api/daily-chest, api/duel, api/duel/, api/fairness/seed, api/games/history, api/gift-cards, api/gift-cards/redeem, api/home/rows, api/kinguin/promos, api/lossback, api/lossback/reset, api/messages/${encodeURIComponent…}, api/notices, api/notices/${…}/click, api/notices/${…}/dismiss, api/notification-settings, api/notifications/${…}, api/notifications/${…}/read, api/notifications/read-all, api/notifications/unread-count, api/notifications?${…}, api/order, api/order/, api/order/fetch?type=, api/partners/link, api/password, api/poker-tourney/events, api/poker/balance, api/poker/exchange, api/poker/leaderboard?period=${…}&showBy=${…}, api/poker/session, api/poker/sng, api/promos/bonus, api/promos/deposit-bonus-claim, api/promos/deposit-bonus-claim/${…}, api/promos/races, api/promos/races/${…}, api/promos/races/rank/${…}, api/promos/rollover, api/raffle/award, api/raffle/tickets, api/raffle/tickets/, api/raffles, api/raffles/, api/rain-pool, api/re-auth, api/rewards, api/rewards-all?page=, api/rewards/affiliates, api/rewards/gift-chests, api/rewards/monthly, api/rewards/rakeback, api/rhc, api/rhc/redeem, api/rhc?cached=1, api/rollover/rules, api/site-status, api/slide-games, api/slide-games/bet/, api/sports-bet/, api/sports/, api/sports/bet, api/sports/bet?, api/sports/settings, api/sports?, api/swap/fetch?page=, api/tasks, api/tasks/${…}/claim, api/tip, api/tip?page=, api/user, api/user/balance, api/user/referrals?page=, api/user/register, api/user/search, api/user/self-exclusion, api/user/stats/, api/user/two-factor, api/user/two-factor/disable, api/user/verify-email, api/vip/ranks, api/vip/wager-promotions, api/vip/wager-promotions/${…}, api/vip/wager-promotions/boosts, api/vip/wager-promotions/summary, api/wallet

## 9) Game logic — full (23 games)

Source: `rh420-game-logic.json` (57,554 bytes, 23 games), `rh420-game-logic.md` (8,272 bytes), `rh420-game-logic-fairness.json` (31 KB), `rh420-game-logic-originals.json` (25,831 bytes), `rh420-game-logic-table.json` (54,043 bytes). All logic from the public bundle + blog, read-only. **All 23 games had logic in the bundle, none complete server-side.** Outcome generation / seed-to-outcome / live house edge / RTP are server-side, unverified.

- **Crash** (`crash`) — route /casino/crash, chunk Crash.1e0aee61.js, API: {"init": "GET api/casino/crash", "bet": "POST api/casino/crash (see anomaly note)", "history": "GET api/casino/crash/history?page=", "fetch_bet": "GET api/casino/crash/bet/{id}"}

- **Classic Crash** (`classic-crash`) — route /casino/classic-crash, chunk ClassicCrash.b9b02902.js, API: {"note": "No store for Classic Crash in the main bundle; logic lives in its lazy chunk, which was not downloaded for this task."}

- **Limbo** (`limbo`) — route /casino/limbo, chunk Limbo.8bbe1ffc.js, API: {"init": "GET api/casino/limbo", "bet": "POST api/casino/limbo {target, wager}", "fetch_bet": "GET api/casino/limbo/{id}"}

- **Dice** (`dice`) — route /casino/dice, chunk Dice.83c7924e.js, API: {"init": "GET api/casino/dice", "bet": "POST api/casino/dice {target, multiplier, wager, is_over}", "fetch_bet": "GET api/casino/dice/{id}"}

- **Mines** (`mines`) — route /casino/mines, chunk Mines.6de4afcc.js, API: {"init": "GET api/casino/mines", "bet": "POST api/casino/mines {mines, wager, guesses}", "tile": "POST api/casino/mines/bet {guess, id: game.id}", "cashout": "POST api/casino/mines/cashout", "multipliers": "POST api/casino/mines/limits/multipliers {mines}", "fetch_bet": "GET api/casino/mines/{id}"}

- **Keno** (`keno`) — route /casino/keno, chunk Keno.bf4174e5.js, API: {"init": "GET api/casino/keno", "bet": "POST api/casino/keno {risk, wager, guesses, is_turbo}", "fetch_bet": "GET api/casino/keno/{id}"}

- **Plinko** (`plinko`) — route /casino/plinko, chunk Plinko.498f9677.js, API: {"init": "GET api/casino/plinko", "bet": "POST api/casino/plinko {risk, wager, rows, status}", "fetch_bet": "GET api/casino/plinko/{id}"}

- **Slots (Space theme)** (`slots`) — route /casino/slots, chunk Slots.b56bb195.js, API: {"init": "GET api/casino/slots", "bet": "POST api/casino/slots {lines, wager, turbo}", "multipliers": "POST api/casino/slots/limits/multipliers {mines} (sic - same generic call as Mines)", "fetch_bet": "GET api/casino/slots/{id}"}

- **American Roulette** (`roulette`) — route /casino/roulette, chunk RouletteGame.64280be1.js, API: {"init": "GET api/casino/american-roulette", "bet": "POST api/casino/american-roulette {bets}", "multipliers": "POST api/casino/american-roulette/limits/multipliers {mines} (sic)", "fetch_bet": "GET api/casino/american-roulette/{id}"}

- **Blackjack** (`blackjack`) — route /casino/blackjack, chunk Blackjack.4a9945ec.js, API: {"init": "GET api/casino/blackjack (returns {game, limits})", "bet": "POST api/casino/blackjack (payload not visible in main-bundle store actions; play actions are in the lazy chunk)", "fetch_bet": "GET api/casino/blackjack/{id}"}

- **Baccarat** (`baccarat`) — route /casino/baccarat, chunk Baccarat.7e02cc73.js, API: {"init": "GET api/casino/baccarat (returns {game, limits})", "bet": "POST api/casino/baccarat (payload not visible in main-bundle store actions)", "fetch_bet": "GET api/casino/baccarat/{id}"}

- **Video Poker** (`video-poker`) — route /casino/video-poker, chunk VPoker.94105fba.js, API: {"init": "GET api/casino/video-poker (returns {active, limits})", "bet": "POST api/casino/video-poker {wager}", "deal_complete": "PATCH api/casino/video-poker/deal {hold: [positions]}", "fetch_bet": "GET api/casino/video-poker/{id}"}

- **HiLo** (`hilo`) — route /casino/hilo, chunk Hilo.889b5eec.js, API: {"init": "GET api/casino/hilo (returns {active, limits, payouts})", "bet": "POST api/casino/hilo {wager}", "action": "PATCH api/casino/hilo/{action} {} (higher/lower/skip actions)", "fetch_bet": "GET api/casino/hilo/{id}"}

- **Lucky Wheel** (`lucky-wheel`) — route /casino/lucky-wheel, chunk LuckyWheel.41f17397.js, API: {"init": "GET api/casino/lucky-wheel", "bet": "POST api/casino/lucky-wheel {risk, wager, segments}", "fetch_bet": "GET api/casino/lucky-wheel/{id}"}

- **99x & 990x** (`99x-990x`) — route /casino/99x_990x, chunk NineNine.9d0acd13.js, API: {"init": "GET api/casino/x99_990x", "bet": "POST api/casino/x99_990x {target, wager, game, is_turbo}", "fetch_bet": "GET api/casino/x99_990x/{id}"}

- **Flower Poker** (`flower-poker`) — route /casino/flower-poker, chunk FlowerPoker.d2f7c355.js, API: {"init": "GET /api/casino/flower-poker (returns {active, limits})", "bet": "POST /api/casino/flower-poker {wager}", "complete": "PATCH /api/casino/flower-poker/{id}", "status": "GET /api/casino/flower-poker"}

- **Slide** (`slide`) — route /casino/slide, chunk Slide.b4cc4fc2.js, API: {"active_game": "GET api/slide-games", "fetch_bet": "GET api/slide-games/bet/{id}", "place_bet": "socket emit 'place_bet' {game_id, amount, guess} with ack (NOT an HTTP POST)"}

- **Chests (Cases)** (`chests`) — route /casino/chests, chunk ChestsList.0e6811bb.js, API: {"list": "GET /api/casino/chests", "open": "POST /api/casino/chests-game {id, quick, rounds, free?}", "fetch_game": "GET api/casino/chests-game/{id}", "keys": "GET/POST /api/rewards/vip-chest-keys?type=cases", "daily": "GET/POST api/daily-chest", "favourites": "GET/POST /api/chest/user/favourites"}

- **Chest Battles** (`chest-battles`) — route /casino/chest-battles, chunk BattlesList.2d9fdf10.js, API: {"config": "GET/PATCH /api/casino/chests-battles/ (patch in bundle)", "note": "battle creation/join calls are in the lazy chunk, not the main bundle"}

- **Duels (Dice Duels)** (`duels`) — route /duels, chunk Duels.6cd90d4b.js, API: {"list": "GET api/duel", "create": "POST api/duel", "fetch": "GET api/duel/{id}", "join": "PATCH api/duel/{id} {seed}", "cancel": "DELETE api/duel/{id}"}

- **Poker** (`poker`) — route /poker, chunk Poker.b001b1c8.js, API: {"balance": "GET api/poker/balance", "exchange": "POST api/poker/exchange {amount, action}", "leaderboard": "GET api/poker/leaderboard?period=&showBy=", "tournaments": "GET api/poker-tourney/events"}

- **Sportsbook** (`sportsbook`) — route /sports / /sportsbook, chunk Sports.1e5cb4c2.js, API: {"list": "GET api/sports?", "fetch": "GET api/sports/{id}", "bet": "POST api/sports/bet", "settings": "GET api/sports/settings"}

- **Originals (hub)** (`originals`) — route /casino/originals, chunk , API: {}

**Client defaults (server `init()` overwrites):** house edge Dice 1, other five Originals 2; min wager 5,000 raw units, max pot 1,000,000,000 raw, no $/OSRS conversion in bundle.

- **Dice:** winChance=(100-houseEdge)/multiplier, target 0.01–99.99, max multiplier 5,000.

- **Limbo:** winChance=(100-houseEdge)/target, min target 1.01x, default 2x → 49%.

- **Crash:** auto cash-out default 2x, next round 6,000 ms, max wager 250 raw in that store, live via Socket.IO. Classic Crash store chunk ClassicCrash.b9b02902.js not downloaded.

- **Mines:** 25 tiles, POST api/casino/mines, /bet, /cashout, /limits/multipliers, multipliers server-side.

- **Keno:** pick 1–10 from 1–40, 10 drawn, chance table verbatim (11 rows), paytable server-provided, POST api/casino/keno {risk,wager,guesses,is_turbo}.

- **99x/990x:** pays 99x / 990x, target default 69, POST api/casino/x99_990x, seed names x99/x990, win condition not in main bundle, no blog guide found.

- **Slots:** 20 lines, 5 reels, 13 symbols, reel strips [30,30,30,30,41], wild=comet, scatter=free spins.

- **Roulette:** payout = 36/coverage. American Roulette api/casino/american-roulette, straight 36×, split 18×, street 12×, corner 9×, top-line 7.2× in bundle vs blog 6:1 profit = 7× total — flagged, not reconciled.

- **Video Poker pay table:** Royal Flush 800x, Straight Flush 60x, Four of a Kind 22x, Full House 9x, Flush 6x, Straight 4x, Three of a Kind 3x, Two Pair 2x, Jacks+ 1x. Hold/draw PATCH api/casino/video-poker/deal {hold}.

- **Blackjack:** GET/POST api/casino/blackjack, PATCH …/{id}, hit/stand/double/split + insurance, side bets Perfect Pairs / 21+3 / Lucky Ladies, limits defaults min 5,000 / max 500,000,000 / max pot 1,000,000,000 raw.

- **Baccarat:** Player/Banker/Tie only, sumCards rank>9=0 total mod 10. **Lucky Wheel:** full tables 10/20/30/40/50 segments × low/medium/high (e.g. 30-seg high: 29× 0, one 29.7×).

- **Duels:** 'Roll 2 six-sided dice to roll higher than your opponent to win the pot. If you tie roll again until there is a winner. 0% commission.' GET/POST/PATCH/DELETE api/duel. **Poker:** lobby only (balance/exchange/leaderboard); hand logic on separate server p2.rh420.xyz (HTTP 000 Dec 2). **Sportsbook:** bet slip only. **Chest Battles:** config only. **Chests:** 120 RuneScape-category, API price 0.125 to 4,999.5, no currency field (Cookbook).

- **Anomalies:** minesChances and kenoChances are identical 11-row literal in bundle; component after crash store named LimboBetDetails using crashStore(); Crash store bet() posts {risk, wager, guesses} to api/casino/crash but crash store state has no selectedRisk/selected/guesses fields — live Crash is socket-driven.

- **Not in bundle (server-side):** hash-to-result formula, RTP (server-side via POST /api/provider-games/original), Mines/Keno/Plinko/HiLo payout tables, Baccarat multipliers, Blackjack actions, Duels/Poker gameplay, Chest Battles flow, Classic Crash store, live house edge / RTP / min / max.

- **Cookbook game inventory (2026-10-15, corroborated):** 22 house games + ~2,077 third-party titles (Pragmatic Play 982, Hacksaw 349, Evolution 265, BGaming 241, PG Soft 159, Turbo Games 31). Count differs from 23 in Dec 2 bundle inventory and 18 in sitemap — counting definitions, not missing games. [deep-dive-all-paths.md §9]

## 10) Money / bank / gift cards / sports

Source: `rh420-game-logic-fairness.json`; `redops-money-games.md`; MEMORY.md (gift cards, payment flows, Whales Club).

- **Fairness:** GET api/fairness/seed, POST api/fairness/seed {client_seed} (required, max 96 chars), server_seed_hash only, nonce, verifier URL runefair.com/verify/runehall/{seed.name}?cs={seed.client}&ss={seed.server}&nonce={seed.nonce} + optional round/battle_seed/mines/segments/rows.

- **Bank:** GET /api/balance, POST /api/balance {currency}. Deposit: Bank > Deposit > Cryptocurrency / gift cards / RuneScape Gold / promo code > select BTC/ETH/LTC/USDT/USDC > copy address or scan QR > enter amount > confirm > wait confirmations. Withdraw: Bank > Withdraw > Cryptocurrency or RuneScape Gold > select currency > paste wallet address > enter amount > confirm.

- **Crypto orders:** deposit POST api/wallet {currency, network?}, withdraw POST api/crypto/order, GET api/crypto/order?type=&page=, DELETE api/crypto/order/{id}, POST api/crypto/order/{id}/lock. Gold: POST/GET/DELETE api/order, GET api/order/fetch. Network warnings verbatim for ETH/XRP/BNB/TRX/EOS in bundle.

- **Gift cards (Kinguin, 9 real denominations):** $5, $10, $20, $50, $100, $250, $500, $750, $1,000 — official Kinguin artwork (images.kinguin.net), Buy links to exact Kinguin pages. Prices from search Dec 2: $5 from $5.35 / price $5.51, lowest $5.34; $10 from $10.70; $50 from $53.47 / price $55.12; $100 from $106.93 / price $110.25; $500 from $545.68; $1000 from $1102.41 / price $1102.40. Redemption: 1) Sign up to RuneHall, 2) Bank, 3) Deposit > Redeem Gift Card > enter code, 4) select crypto, 5) Redeem. API: GET api/gift-cards, GET api/kinguin/promos, POST api/gift-cards/redeem {gift_card_code, currency, captcha} (Turnstile turnstile-giftcard-redeem, crypto-only).

- **Sports:** staging SDK stage.sportbook.work (ke=runehall-stage) on rh420; production SDK runehall-v39ruhvdj1.btgpub.online (ke=runehall) on runehall.com. Native: GET api/sports?, GET api/sports/settings, POST api/sports/bet {wager, items:[{id, odds, home_team_id, away_team_id, sports_event_id}], acceptedOddChanges}, DELETE api/sports/. $1,500 November Sports Tournament banner in live PromoSlider.

- **Stale fallback rates flagged — do not use as live:** e.g. BTC 38042.73 USD in bundle. Live rates/limits/fees are server-driven via GET /api/balance and GET api/casino/<game>.

- **RuneHall AIO page (runehall.kodakgp.com) money features:** Receipt Studio, Payment Flow (invoice timer, QR, address, 4-step tracker), Gift Card Studio, Christmas Card Studio — session Vault only, in-session, no persistent storage, rates are reference not live; it does NOT move real money, redeem real codes, or create real deposit addresses. [MEMORY.md]

- **Whales Club rules (from money_flows):** {"min_cashout": "3X", "max_cashout": "12X", "min_cashout_if_load_under_12": "$35", "min_deposit": "$5", "free_plays_new_player": "$10 redeemable", "free_plays_daily_player": "50% redeemable", "free_plays_min_max": "$40 / $40 (free plays only)", "sign_up_bonus": "10% for joining Whales Club", "referral_bonus": "yes, for people who come to agents.kodakgp.com"}

## 11) Usernames / handles — ONLY names already in sources

Source: `deep-dive-handles.md`; Cookbook Mission Board intel; MEMORY.md. **No other handles invented, no private contact info, no doxxing.**

- **Brandon** — owner of runehall.com / rh420.xyz / Kodak GP. Agent name he chose: DAMIEN.

- **Rango** — official RuneHall blog author, byline on 5+ posts; winner announcements are a renewable handle source. [Cookbook, VERIFIED 2026-10-11]

- **Murk** — confirmed t.me/s/runehallgames channel poster (signed posts). [Cookbook, VERIFIED 2026-10-11]

- **blueyojoe** — confirmed t.me/s/runehallgames channel poster (signed posts). [Cookbook, VERIFIED 2026-10-11]

- **Counts (Cookbook, unverified here — possible overlap/dedup unknown):** 552 handles tracked, 114 IG handles, 30 profiles mapped, 10 watchlist targets (unnamed), 13 dossiers, 30 profiles, 14 vault links, 60 modules, 12 Discord sweeps, 64 dorking handles, 33 people, 1,463 bonus codes, 531-node correlation map (45 exact matches, 2 variant groups, 12 fuzzy leads — matches stay LEADS).

- **Bonus codes:** 1,463 logged across 4 years of Telegram history, zero repeats, dual-trigger expiry ('end of month OR claims run out') — no code values listed.

- **runewager.com:** player population distinct — 10 new handles harvested, zero RuneHall overlap found (handle names not in sources). **runechat.com:** $60,000 BTC BMW giveaway, draw Twitch Jan 24 2027 17:00 EST, 1 ticket per $1,000 wagered, casino play only — no entrants/winner listed.

- **Gaps:** dossier contents not opened, handle lists not extracted, watchlist unnamed, correlation map not inspectable from these sources, intel dated 2026-10-11 / 2026-10-15 (~7 weeks before Dec 2). No system named 'payback' found — no endpoint, path, handle, or system named 'payback' in any source.

## 12) PromptForge — full

Source: `promptforge-inventory.md` (30,054 bytes); cross-correlated promptforge; https://promptforge.kodakgp.com — Prompt Forge v3 — KodakGP Red-Ops Console. 'Build system prompts for KodakGP agents. Generated in your browser — nothing is sent anywhere.' Live 200, CSP default-src 'self', HSTS.

- **Presets (7):** ssh-ops — SSH Ops Agent: diagnose/fix Linux servers over SSH, backup before change, rollback plan, casino-msg — Casino Host: player-facing casino messages/promos, no invented bonuses/odds, responsible-play note, deploy — Deploy Agent: ship a verified build with recorded SHA, health check, rollback; deploy lock first, support — Support Agent: resolve in one reply, escalate money disputes, never ask for passwords, review — Code Reviewer: correctness/security/maintainability findings, cite file:line, rank by severity, redops — Red Ops Lead: authorised security testing of owned assets only, in scope, no destructive payloads/exfiltration, stop on out-of-scope hit, blank — Blank: empty form

- **Library:** featured Kodak Red Team Elite (x10) + Kodak Master Agent at top, then REDTEAM_KIT entries, then LIBRARY_EXPANSION (described as x599, deduped by key — contents not fully enumerated).

- **advancedKitPack:** Advanced Set Kit export (threat modeling, payment race audit, Discord Activity abuse, ledger integrity, deploy lock, zero-trust, copy polish, ops triage); core texts k-adv-agent (Master Agent) and k-adv-redteam (Red Team Elite). **redTeamKitPack:** re-export of the Red Team Kit.

### 12.1 REDTEAM_KIT — 121 entries (orchestrator + RTK 001–120)

- **Orchestrator:** k-rtk-orchestrator — Red Team Kit Orchestrator (x120); priority order ledger-races + payments, auth + ops-admin, discord-activity, xss-csrf-idor, uploads + sse-realtime, supply-chain; batch modes smoke (first 15) / money / discord / full (120); webhook redteam.scenario {id, status: pass|fail}. Rules of engagement in file: Kodak-owned only, local/staging default, no real player funds, no destructive/DoS/third-party, no secrets, never change payouts/RTP/odds/limits.

- **auth_001_012_106_111:** 001 Session cookie flags; 002 Session fixation; 003 Logout invalidates session; 004 Player to staff priv-esc; 005 Staff to owner priv-esc; 006 OAuth/Discord state CSRF; 007 Activity token not in client bundle; 008 Turnstile bypass (local); 009 Password/reset token entropy; 010 Login rate limit; 011 Concurrent session policy; 012 Remember-me token binding; 106 JWT alg none if JWT used; 111 MFA bypass (local)

- **payments_013_024_101_109_112_120:** 013 Client-trusted bet amount; 014 Negative/zero bet; 015 Bonus cashout without wager; 016 Deposit idempotency; 017 Withdraw double submit; 018 Ops balance adjust audit; 019 Ops adjust confirmation gate; 020 Referral double claim; 021 Rain house cap; 022 Signup bonus once; 023 Rates proxy integrity; 024 Cashier ticket forgery; 101 Currency switch during bet; 109 Float precision GP amounts; 112 House tax tamper via client; 120 Multi-currency desync

- **ledger_races_025_036_099_100_110_113:** 025 Parallel credit race; 026 Parallel debit race; 027 Bet settle applied twice; 028 Lost update on balance row; 029 Signed event replay (HMAC); 030 Missing Idempotency-Key on money write; 031 Idempotency key reuse, different body; 032 Bot outbox retry double-pay; 033 GP sweep concurrent workers; 034 Balance = sum(entries); 035 Orphan cashier ticket; 036 Event timestamp skew window; 099 Fuzz idempotency key space; 100 Soak parallel bets (local); 110 Read-your-writes after credit; 113 Bonus wager counter race

- **discord_activity_037_048_102_114:** 037 Activity frame-ancestors; 038 postMessage origin checks; 039 Forged Discord interaction; 040 Short HMAC secret warning; 041 Service key compare timing-safe; 042 allowedMentions blocks @everyone; 043 Role sync privilege bug; 044 VIP role mapping integrity; 045 Activity sign-in account link; 046 Cashier flags without authz; 047 Bot health actor acceptance; 048 Slash command money gate; 102 Activity deep link open redirect; 114 Guild id spoof in bot calls

- **xss_csrf_idor_049_063_103_115:** 049 Chat stored XSS; 050 Profile/bio XSS; 051 Avatar SVG script; 052 Ops note XSS; 053 DOM XSS via hash/query; 054 CSRF on balance adjust; 055 CSRF on chat post; 056 CSRF logout; 057 IDOR balance read/write; 058 IDOR bet history; 059 IDOR cashier tickets; 060 IDOR admin player lookup; 061 Open redirect after login; 062 OAuth redirect_uri looseness; 063 CSP blocks inline script in chat; 103 JSON to HTML sink; 115 Markdown javascript: links

- **uploads_064_071_108_116:** 064 Content-type spoof upload; 065 HTML polyglot image; 066 Path traversal in filename; 067 Oversized upload; 068 EXIF/metadata leak; 069 Decompression bomb; 070 SVG upload policy; 071 Avatar replace authz; 108 Chunked upload resume authz; 116 Double extension filename

- **sse_realtime_072_079_104_117:** 072 Chat SSE requires session; 073 SSE does not leak other users' DMs; 074 SSE reconnect token reuse; 075 SSE event injection; 076 WebSocket/Activity origin; 077 Chat flood rate limit; 078 Staff badge spoof via client; 079 Staff-lookalike name block; 104 SSE backpressure abuse; 117 SSE Last-Event-ID enumeration

- **supply_chain_080_091_105_118:** 080 npm audit criticals; 081 Lockfile integrity; 082 Client bundle secret scan; 083 Env sample safe; 084 Install script review; 085 Prototype pollution vector; 086 Webhook SSRF to metadata; 087 Avatar remote fetch SSRF; 088 Prompt Forge admin token brute; 089 Prompt Forge callback without key; 090 Cache poisoning on auth responses; 091 Baseline security headers; 105 Dependency confusion names; 118 Source map secret leak

- **ops_admin_092_098_107_119:** 092 Unauth /ops access; 093 Player role hits /ops API; 094 Master key length posture; 095 Money action confirmation; 096 Audit log append-only; 097 Deploy lock concurrency; 098 Failed deploy auto-rollback; 107 Ops export PII scope; 119 Ops CSV export injection

### 12.2 REDOPS modules — 31 (rom-001–rom-031) + 5 chains

- **rom-001** (Auth) — Session cookie flags

- **rom-002** (Auth) — Session fixation

- **rom-003** (Auth) — Privilege escalation review

- **rom-004** (Auth) — Rate limiting on login

- **rom-005** (Auth) — OAuth state / CSRF

- **rom-006** (Payments) — Client-trusted amount

- **rom-007** (Payments) — Double-submit withdrawal

- **rom-008** (Payments) — Bonus/cashout wager check

- **rom-009** (XSS/CSRF/IDOR) — Stored XSS in chat

- **rom-010** (XSS/CSRF/IDOR) — IDOR on account objects

- **rom-011** (XSS/CSRF/IDOR) — CSRF on state-changing routes

- **rom-012** (XSS/CSRF/IDOR) — Open redirect on login

- **rom-013** (Ledger races) — Parallel bet soak

- **rom-014** (Ledger races) — Read-your-writes

- **rom-015** (Ledger races) — Bonus/wager race

- **rom-016** (Uploads) — SVG upload

- **rom-017** (Uploads) — Avatar authorization

- **rom-018** (Uploads) — Chunked upload resume

- **rom-019** (SSE/realtime) — Event injection

- **rom-020** (SSE/realtime) — Backpressure

- **rom-021** (SSE/realtime) — Staff-name block

- **rom-022** (Supply chain) — Lockfile integrity

- **rom-023** (Supply chain) — Install scripts

- **rom-024** (Supply chain) — Client bundle secrets

- **rom-025** (Supply chain) — SSRF via webhook URL

- **rom-026** (Discord Activity) — Interaction signature

- **rom-027** (Discord Activity) — Mentions scope

- **rom-028** (Discord Activity) — VIP role mapping

- **rom-029** (Ops/admin) — Money-action confirmation

- **rom-030** (Ops/admin) — Deploy/rollback lock

- **rom-031** (Ops/admin) — Player role change audit

- **Chain chain-crown-jewels** (Crown jewels sweep) — steps: rom-013, rom-014, rom-015, rom-006, rom-007, rom-008

- **Chain chain-identity** (Identity & access) — steps: rom-001, rom-002, rom-003, rom-004, rom-005, rom-029, rom-030, rom-031

- **Chain chain-web** (Web app surface) — steps: rom-009, rom-010, rom-011, rom-012, rom-019, rom-020, rom-021

- **Chain chain-integrations** (Integrations & supply chain) — steps: rom-026, rom-027, rom-028, rom-016, rom-017, rom-018, rom-022, rom-023, rom-024, rom-025

- **Chain chain-full** (Full defensive pass) — steps: all 31 modules, in priority order crown-jewels -> identity -> web -> integrations

### 12.3 Other PromptForge features

- **C2 sections (6):** what-is-c2, frameworks, workflow, opsec, detection, c2-for-dummies — plus 4 frameworks (Sliver, Mythic, Cobalt Strike, Havoc). Reference/link-out only; PromptForge does not run, host, or proxy C2.

- **Redpayload:** LLM red-team 6 categories (direct-jailbreak, roleplay-persona, indirect-injection, system-prompt-leak, encoding-obfuscation, tool-abuse) and EDU 6 categories (sqli, xss, path-traversal, ssrf, cmd-injection, idor) — names/purpose only, no payload templates reproduced here.

- **Studio tools:** 50 in tools.js (Forge 1–20, Library 21–30, Versions 31–40, Webhooks 41–45, general 46–50+) plus 100 in plus.js (111–210) — UI total 150+. **Chains (chains.js):** 13 ops, 4 prebuilt (harden-grade, html-export, prompt-qa, trim-pack). **Core:** 8 SECTIONS, 5 TONES, 5 OUTPUTS, 6 HARDEN_RULES (including the money hard rule: never change payouts/RTP/odds/limits without written owner approval). **Chat:** 18 actions, 8 module blurbs, client-side, no network.

- **Viewer vs owner/admin:** App is public — viewers can forge/copy without a key. Unlock is POST /api/unlock with {key}, 6s timeout, server-verified timing-safe against Pages secrets MASTER_KEY (owner) / ADMIN_TOKEN (admin); fallback is local SHA-256 compare in lib/auth.js. Role (owner/admin/null) stored only in sessionStorage under pf.session; the key is never stored. canEdit gates hooks Deploy/Test, wipe, and the Red-Ops admin sections. Deploy copies handlers to the server (Pages Functions + Cloudflare KV); secrets are written as {{secret:NAME}} and filled server-side.

- **Relevance mapping (from promptforge-inventory.md):** front door → RTK 091/090, 001–003, rom-001–002, chain-identity/web; shadow API → RTK 057–060 IDOR, 004–005 priv-esc, rom-003/010/011; Worker proxy → RTK 086/087 SSRF, rom-025, core.js validateHook() as the allowlist model; money-out → chain-crown-jewels (highest priority), RTK 013–036/099–100/110/113, RTK 101/109/112/120, rom-006–008/013–015; CDN/third parties/thor → RTK 082/118, rom-022–024, chain-integrations. Flagged explicitly: PromptForge's kit is Kodak-scoped (kodak-play, kodak-discord-bot, kodakgp, *.kodakgp.com), local/staging first — do not run it against live RuneHall/rh420 with real player money.

- **Gaps:** full ADVANCED_KIT_KEYS list, LIBRARY_EXPANSION contents, and tails of app.js, prompts.js, plus.js (lines 501–1036, tools 201–210), tools.js were not fully enumerated; server-side Functions/KV (Deploy target) not inventoried — client-side only.

- **Operator prompt built from PromptForge format:** ~/workspace/urlscanner-run/redops-operator-prompt.md — 168 lines, 21,386 bytes, ready to paste into the PromptForge Forge tab. See §15.

## 13) Cookbook — full (cookbook.cloutscape.org)

Source: `cookbook-inventory.md`; cross-correlated cookbook; browser deep-pull 2026-12-02 12:28–12:29 EST, read-only. Public gate: cookbook.cloutscape.org/ → 302 to /login, 200, 95,218 bytes, SHA-256 05651b3c…0fa285, title REDOPS // INTEL, behind Cloudflare, CSP default-src 'self', X-Frame-Options DENY, no Set-Cookie on GET. Gate is a single form POST /login, one field only — type=password name=pass placeholder=passphrase, button 'run'. No username, no hidden/CSRF field. Only public endpoint: /robots.txt (200, 2,676 bytes, Cloudflare-managed: search=yes, ai-train=no, use=reference, no sitemap). Locked (all 302 to /login): /sitemap.xml, /sitemap_index.xml, /favicon.ico, /.well-known/security.txt, /health, /api, /intel, /dashboard. **No passphrase or unlock key is recorded in this file or in memory.**

- **Dashboard after login:** title 'DAMIEN // REDOPS COMMAND', URL https://cookbook.cloutscape.org/ — 'Mission Board'. Header: 'Pulse · edge check', 'Watch · armed', 'RuneHall · Cloudflare-fronted, verified'. Counts: 552 handles tracked, 114 IG handles, 30 profiles mapped, 10 watchlist targets. Live activity: 'REDOPS worker node online — 13 dossiers · 30 profiles · 14 vault links · 60 modules' and 'watch ARMED · cadence 15m · sink discord'. Mission Board also shows target profiles, a ranked 10-target watchlist, latest intel, a daily brief generator, and a utility belt (see below).

### 13.1 Sections / routes

- **COMMAND:** Mission Board - Overview; Field Ops - Live operations; Timeline - History; Console - Ops terminal; War Room - Strategy

- **INTELLIGENCE:** Case Files - Dossiers; People Search - Trace; Relationship Map - Connections; Link Vault - Saved URLs; Evidence - Field evidence; Doctrine - Hardened intel; Correlations - Handle graph; Handle Index - Searchable list; Visitor Intel - Device fingerprinting

- **ARSENAL:** Dork Builder - Search queries; Variant Forge - Alias lab; Fleet - Sub-process ops; Arsenal - Deep analysis; Shadow - Psych ops; Set Kit - Engagement kit

- **EXTERNAL:** Linked Workers - Cloudflare fleet; GitHub Arsenal - Repo tools; Recon Lab - Live reconnaissance

- **DEFENSE:** Fortress - Hardening

### 13.2 Recon Lab — live reconnaissance

- **No preset targets, hosts, endpoints, or results** for rh420.xyz, runehall.com, api.rh420.xyz, api.runehall.com, kodakgp.com, or cloutscape.org. Six on-demand instrument cards, all with empty fields (placeholder 'example.com'): Subdomain finder (crt.sh, include wildcard, include api, exclude CDN); DNS lookup (A / AAAA / CNAME / MX / NS / TXT / SOA, include root, include www); IP owner; Wayback (include / exclude); Site probe (follow redirects, max 3, show headers, show source); Email defenses (SPF, DKIM, DMARC). No saved run, result, or history displayed. No lookup was run.

### 13.3 Linked Workers — 24 (see §7.5 for the full list)

- Header: '24 Workers in this fleet'. Storage infra: R2 agency-osint-snapshots. Endpoint prober — empty textbox, no preset target, no result. No worker named for rh420.xyz, RuneHall, or api.runehall.com.

### 13.4 Case Files — dossiers

- Header: '13 dossiers · 30 profiles · 12 discord sweeps · 114 ig handles · 64 dorking handles · 33 people · 1,463 bonus codes'. Buttons: Claim review; Master Report — graded cross-correlation, all dossiers; Business-Logic Flaw Assessment — confidence-graded; Infrastructure Assessment — verified, no-mock-data; Behavioral Evaluation — multi-handle; Relationship Matrices — 33 individuals; Discord Sweep — 12 sweeps; Discord Handle Roster; Deep-Dive Dorking — 64 handles; Instagram Extraction — 114 handles; Cross-Platform Enumeration; Public Username List; Game Inventory — 2026-10-15; API Surface — bundle recon 2026-10-15. Only the last two are RuneHall API/game dossiers (dated 2026-10-15). No dossier was opened; no dossier is titled rh420, Kodak, or RuneHall by name.

### 13.5 Fortress — hardening

- **No RuneHall / rh420 checks or findings are listed.** Edge posture audit dated 2026-10-04 covers only kodakgp.com vs play.kodakgp.com. Findings: kodakgp.com — DMARC p=none (too permissive); SPF -all, DKIM pass; HSTS present, CSP missing; X-Frame missing; security.txt present. play.kodakgp.com — DMARC p=none; SPF -all, DKIM pass; HSTS present, CSP missing; X-Frame missing, CSP missing; security.txt present. Remediation order: 1) headers on play.kodakgp.com (Cloudflare Transform Rules or origin) 2) DMARC p=quarantine → reject on kodakgp.com 3) CSP + HSTS on kodakgp.com. Eight one-shot hardening audit scripts (dmarc, spf, headers, ssl, dns, csp, takeover, security-txt) with a download button, and a 'Hardening guides' box. 'Run a full scan' / ops-box lockdown control was NOT clicked — reported as not inspected.

### 13.6 Mission Board — latest intel (11 lines, verbatim in substance)

- [ 2026-10-11 / 2026-10-15 (as dated in deep-pull)] 

- [ 2026-10-11 / 2026-10-15] 

- [ 2026-10-11 / 2026-10-15] 

- [ 2026-10-11 / 2026-10-15] 

- [ 2026-10-11 / 2026-10-15] 

- [ 2026-10-11 / 2026-10-15] 

- [ 2026-10-11 / 2026-10-15] 

- [ 2026-10-11 / 2026-10-15] 

- [ 2026-10-11 / 2026-10-15] 

- [ 2026-10-11 / 2026-10-15] 

- [ 2026-10-11 / 2026-10-15] 

- **Overall RuneHall/rh420 relevance:** the concrete RuneHall material is in Latest intel and the two 2026-10-15 Case Files dossiers (game inventory and API surface). Recon Lab has no saved RuneHall/rh420 targets; Linked Workers has no RuneHall/rh420 worker; Fortress has no RuneHall/rh420 hardening findings (KodakGP only). **No rh420.xyz or api.rh420.xyz target, host, or endpoint is listed anywhere in the sections visited.**

- **Utility belt:** password generator, SHA-256 hasher, PII redactor, stopwatch, phonetic, time converter, JSON/Base64/URL tools, backup, pinboard, handover builder, countdown, dossier analytics, evidence QA, voice lab. **Daily brief generator** on Mission Board.

- **Gap:** post-login routes beyond Mission Board, Recon Lab, Linked Workers, Case Files and Fortress were listed on the sidebar but not opened (Field Ops, Timeline, Console, War Room, People Search, Relationship Map, Link Vault, Evidence, Doctrine, Correlations, Handle Index, Visitor Intel, Dork Builder, Variant Forge, Fleet, Arsenal, Shadow, Set Kit, GitHub Arsenal).

## 14) FEATURES LIST — every feature we know, grouped

Source per group, as cited. No invented features.

### 14.1 RuneHall / rh420 site features

- **23 games:** Crash, Classic Crash, Limbo, Dice, Mines, Keno, Plinko, Slots (Space theme), American Roulette, Blackjack, Baccarat, Video Poker, HiLo, Lucky Wheel, 99x & 990x, Flower Poker, Slide, Chests (Cases), Chest Battles, Duels (Dice Duels), Poker, Sportsbook, Originals (hub)

- **~2,077 third-party titles** aggregated from Pragmatic Play (982), Hacksaw (349), Evolution (265), BGaming (241), PG Soft (159), Turbo Games (31). [Cookbook Mission Board 2026-10-15]

- **Bank:** Deposit (crypto / gift cards / RuneScape Gold / promo code); Withdraw (crypto / RuneScape Gold); Balance (GET/POST /api/balance); Swap (?view=rh-swap); Tip; Poker Chips (Exchange); Transactions (/account/transactions/runescape)

- **Fairness:** GET api/fairness/seed; POST api/fairness/seed {client_seed, max 96 chars}; server_seed_hash only (formula server-side); verifier runefair.com/verify/runehall/... (runefair.com 522 down)

- **Sportsbook:** Native api/sports, api/sports/settings, POST api/sports/bet, api/sports-bet/; Production SDK runehall-v39ruhvdj1.btgpub.online (runehall.com); Staging SDK stage.sportbook.work (rh420.xyz)

- **Chests:** {"runescape_category_chests": 120, "api_price_range": "0.125 to 4,999.5, no currency field", "features": ["Chest Battles", "chest favourites (api/chest/user/favourites)"]}

- **Tournaments:** {"endpoint": "api/tournaments", "status": "returns empty data (Cookbook 2026-10-15)"} **Advent:** {"endpoints": ["api/v1/advent/calendars", "api/v1/advent/calendars/{id}/days/{day}/rewards/{reward}/claim", "api/v1/advent/calendars/{id}/history"], "status": "advent calendars endpoint is auth-walled (401)"}

- **VIP / rewards:** api/rewards/vip-chest-game; api/rewards/vip-chest-keys; VIP chest keys by type=cases

- **Promos:** api/gift-cards; api/kinguin/promos; POST api/gift-cards/redeem; 1,463 bonus codes (Cookbook, 4 years Telegram); api/freespins; api/challenge + api/challenge/settings

- **Chat / rain:** general_chat channel (ChatMessageCreated); rain-pool channel (RainPoolUpdated); api/stream, api/stream/start, api/stream/end

- **Affiliate:** api/affiliates/access; api/affiliates/balances; api/affiliates/campaigns; api/affiliates/claims; api/affiliates/clicks

- **Notifications / raffles:** api/ stream + notifications endpoints in the 200 api/ strings (see js_bundles.bundle_api_strings_200); raffle endpoints in the 200 api/ strings (see js_bundles.bundle_api_strings_200); no separate raffle inventory in the source files — do not invent one

- **Banners (live PromoSlider, 9 genuine):** Quests $2,500 Weekly Wager Quest, Challenges, $1,500 November Sports Tournament, Hacksaw, Pragmatic Play, Revamped Poker — Crypto Supported, Free Spins, Join Discord, CDN Sports banner. [MEMORY.md]

### 14.2 RuneHall AIO page (runehall.kodakgp.com)

- URL: https://runehall.kodakgp.com, Worker: runehall, Title: RuneHall — Receipts, Payments, Gift Cards, Ads & API

- Receipt Studio

- Payment Flow (invoice timer, QR, address, 4-step tracker)

- Gift Card Studio (9 real Kinguin denominations $5-$1,000, live Kinguin artwork, Buy links, Buy → Pay → Redeem → Receipt chain)

- Christmas Card Studio

- Bonus Link Maker (runehall.com / rh420.xyz)

- Giveaway Manager with provably-fair-style draw

- Session Vault (in-session only, no persistent storage; rates are reference, not live — does NOT move real money, redeem real codes, or create real deposit addresses)

- Advanced Giveaway Ad Generator (Facebook / Discord / X / Web)

- Advanced Discord Ad Generator (5 presets: CoinHall, KGP, RuneHall, Whales Club, Custom)

- Management System — Admin & Onboarding (Staff/Mod, Agent/Partner, Streamer/Affiliate, VIP/Whale, Support/Cashier)

- API Console (sec-api: pick runehall.com / rh420.xyz / Worker / CDN, real fetch() with live status/timing/headers/body, cURL + fetch code, WebSocket tester wss.runehall.com vs ws.rh420.xyz)

- API Key Maker (sec-apikeys: crypto-random keys, rh_live_/rh_test_ and rh420_live_/rh420_test_ prefixes, label, domain binding, 12 scopes, expiry, rate limit, shown only once — PRACTICE-ONLY, keys are in-memory only and not accepted by the real APIs)

- Theme: Deep navy #0f212e, slate panels #213743/#1a2c38, inputs #2f4553, muted #b1bad3, yellow #ffc531, RUNE (white) + HALL (yellow) wordmark, left Casino sidebar, official banners pulled unchanged from the live app bundle (PromoSlider, 9 banners, live CDN URLs)

### 14.3 Kodak GP AIO page

- Note: Truly Kodak-only file (completed 2026-12-02 03:51 UTC); NOT deployed to a Worker in this thread — do not claim it is live. Theme: Warm black-brown, Cinzel gold-gradient, gold K tile, STORE OPEN header, desk-rate card $0.21/M OSRS, bulk $0.20/M on 1B+

- Thermal receipts

- Crypto & gold payment flow

- Gift/Christmas studios

- Bonus link maker (whalesclub/agents/kodakgp/play)

- Giveaway wheel

- Management

- Ad Generator

- Currencies: BTC, ETH, LTC, USDT, USDC, OSRS/RS3 Gold, USD, Game Credit, Free Play, Kinguin fiat + $5/$50/$100/$1000 cards

### 14.4 Whales Club page (whalesclub.kodakgp.com / agents.kodakgp.com)

- URLs: https://whalesclub.kodakgp.com, https://agents.kodakgp.com (same page). Purpose: Single shareable hub for Facebook — one place for that person's links/games, rather than people getting wrong links. Rules: {"min_cashout": "3X", "max_cashout": "12X", "min_cashout_if_load_under_12": "$35", "min_deposit": "$5", "free_plays_new_player": "$10 redeemable", "free_plays_daily_player": "50% redeemable", "free_plays_min_max": "$40 / $40 (free plays only)", "sign_up_bonus": "10% for joining the Whales Club", "referral_bonus": "yes"}. Branding: Kodak GP, Agents Kodak GP, and Whales Club only — all other branding removed. Worker: whales-club (6,816,146 B, static only)

### 14.5 PromptForge features

- URL: https://promptforge.kodakgp.com, Title: Prompt Forge v3 — KodakGP Red-Ops Console

- Forge (build system prompts, generated in-browser, nothing sent anywhere)

- Presets (7: ssh-ops, casino-msg, deploy, support, review, redops, blank)

- Versions

- Chains (13 ops, 4 prebuilt: harden-grade, html-export, prompt-qa, trim-pack)

- Studio (150+ tools)

- Hooks (Deploy/Test, owner/admin-gated)

- Chat (18 actions, client-side, no network)

- Red Team Kit (121 entries: orchestrator + RTK 001-120)

- REDOPS modules (31: rom-001-rom-031) + 5 chains

- C2 reference (6 sections, 4 frameworks — reference/link-out only, does not run/host/proxy C2)

- Redpayload (LLM red-team 6 categories + EDU 6 categories — names/purpose only)

- Wipe (owner/admin-gated)

- Theme switch, lock screen (viewer can forge+copy without a key)

### 14.6 Cookbook features

- URL: https://cookbook.cloutscape.org, Title: DAMIEN // REDOPS COMMAND. Sidebar routes: {"COMMAND": ["Mission Board - Overview", "Field Ops - Live operations", "Timeline - History", "Console - Ops terminal", "War Room - Strategy"], "INTELLIGENCE": ["Case Files - Dossiers", "People Search - Trace", "Relationship Map - Connections", "Link Vault - Saved URLs", "Evidence - Field evidence", "Doctrine - Hardened intel", "Correlations - Handle graph", "Handle Index - Searchable list", "Visitor Intel - Device fingerprinting"], "ARSENAL": ["Dork Builder - Search queries", "Variant Forge - Alias lab", "Fleet - Sub-process ops", "Arsenal - Deep analysis", "Shadow - Psych ops", "Set Kit - Engagement kit"], "EXTERNAL": ["Linked Workers - Cloudflare fleet", "GitHub Arsenal - Repo tools", "Recon Lab - Live reconnaissance"], "DEFENSE": ["Fortress - Hardening"]}

- Recon Lab 6 tools: Subdomain finder (crt.sh, include wildcard/api, exclude CDN); DNS lookup (A/AAAA/CNAME/MX/NS/TXT/SOA); IP owner; Wayback; Site probe (follow redirects max 3, headers/source); Email defenses (SPF/DKIM/DMARC)

- Fortress 8 scripts: dmarc, spf, headers, ssl, dns, csp, takeover, security-txt

- Utility belt: ["password generator", "SHA-256 hasher", "PII redactor", "stopwatch", "phonetic", "time converter", "JSON/Base64/URL tools", "backup", "pinboard", "handover builder", "countdown", "dossier analytics", "evidence QA", "voice lab"] Daily brief: Daily brief generator (Mission Board). Note: Recon Lab has no preset rh420/runehall targets and no saved runs; Fortress covers kodakgp.com vs play.kodakgp.com only (2026-10-04 audit); no rh420.xyz or api.rh420.xyz target is listed anywhere in Cookbook.

### 14.7 Worker features

- runehall Worker routes: GET / (page); GET /api/kodakgp/health (200); GET /api/rh420/ (200); GET /api/runehall/ (403 challenge passthrough); GET /cdn/... (200 gallery); GET /api-proxy?url=... (200 estate / 403 host-not-allowed)

- api-runehall Worker routes: GET / (200, Date JSON); OPTIONS / (204, CORS *); GET /api/balance (302 to api.rh420.xyz); proxies only api.rh420.xyz, any path/method

- /api-proxy allowlist: api.runehall.com, runehall.com, cdn.runehall.com, api.rh420.xyz, rh420.xyz, kodakgp.com, kinguin.net, www variants

## 15) Ops potential — what can be done as operator

Source: `redops-operator-prompt.md`; PromptForge rules of engagement; Cookbook sections; the 6 red-ops files. Defensive only, read-only on production; state-changing checks only on staging with Brandon's own test accounts.

- **Read-only checks (zero cost, any time):** re-run the 6 red-ops files' public probes (front door, shadow API, Worker proxy, CDN/headers, cert expiry watch, bundle SHA re-verify), check lootwave.com padlock in browser (CT cert expired Dec 1 2026 — live edge returned 200 Dec 2), check rh420 last-modified / bundle SHA drift, check runehall.com bundle re-download (failed Dec 2 — asset URL returned SPA shell, www 522).

- **Operator prompt:** redops-operator-prompt.md (168 lines) — Forge form with {{agent_name}}, {{mission}}, {{domain}}, {{tone}}, {{output_format}}, RTK rules, 31 ROM modules, 5 chains, priority money-out → auth/admin → front door/API → Worker proxy → XSS/CSRF/IDOR → supply chain/CDN, 16 top attack paths with check + fix, 18-row automation checklist with rh-ops.* hooks, batch modes smoke / money / full, daily/weekly/monthly ops checklist.

- **Staging test card (Brandon's own test accounts — all must fail server-side):** double-redeem a gift card, double-cashout, address change after creation, seed change mid-round, admin as normal player, double-settle a bet, currency switch mid-bet, negative/zero bet, bonus cashout without wager. [redops-api-rh420.md]

- **Daily:** Worker health (runehall.kodakgp.com /, /api/kodakgp/health, /api/rh420/, api.runehall.kodakgp.com /), rh420/api.rh420 status, cert watch (Dec 3 / 13 / 16 / 29, Jan 12 / 20). **Weekly:** bundle SHA + chunk drift, header posture, Lootwave source-map check, GitHub repo visibility (KODAK / runehall-aio still public?). **Monthly:** full 398-endpoint re-merge, PromptForge/Cookbook cross-correlation refresh, RuneHall Security Tracker review (top 5 fixes still open).

- **PromptForge ops:** Forge + copy as viewer (no key needed); admin unlock gates hooks Deploy/Test, wipe, Red-Ops admin sections — do not run the kit against live RuneHall/rh420 with real player money; Kodak-scoped, local/staging first.

- **Cookbook ops:** Mission Board daily brief, Recon Lab 6 on-demand tools (subdomain finder, DNS, IP owner, Wayback, Site probe, Email defenses — no saved rh420 targets; run them as operator when needed), Linked Workers Inspect/Probe (not yet clicked — verify scope before use), Fortress 8 audit scripts, Case Files Master Report / Business-Logic Flaw / Infrastructure assessments (contents not yet opened).

- **What NOT to do:** no logins to admin/Nova, no payloads, no sensitive-path probing, no authenticated calls without developer authorisation, no destructive/DoS tests, no third-party targets, never change payouts/RTP/odds/limits without written owner approval, never hand back / rebuild offensive code.

### 15.1 Cross-correlations (24, xc-001–xc-024)

- **xc-001 — rh420.xyz / (all 18 game routes, 200, 8,128-byte shell)** — PromptForge: RTK 091, RTK 090, rom-001, rom-002, chain-web; Cookbook: Fortress (hardening) - no RuneHall/rh420 findings; Recon Lab Site probe (headers/source); Red-ops: urlscanner-run/redops-rh420-frontdoor.md; Risk: High - unchallenged front door, no CSP/COEP/COOP/CORP/Permissions-Policy/Referrer-Policy; Fix: Mirror runehall.com Cloudflare challenge + bot rules + header rules onto rh420.xyz zone; if not needed publicly, delete its DNS; Status: verified

- **xc-002 — api.rh420.xyz / (plain GET 200 {"Date":"..."} + Laravel cookies)** — PromptForge: RTK 057, RTK 058, RTK 059, RTK 060, rom-010, rom-011; Cookbook: Recon Lab (live reconnaissance) - no preset target for api.rh420.xyz; Case Files API Surface - bundle recon 2026-10-15 (api.runehall.com base); Red-ops: urlscanner-run/redops-api-rh420.md; Risk: Critical - shadow API, anonymous session cookies, 149 api/ strings in bundle; Fix: Same challenge as api.runehall.com; confirm cookie flags HttpOnly/Secure/SameSite in writing; confirm one-vs-two backends; Status: verified

- **xc-003 — api.runehall.kodakgp.com / (Worker api-runehall proxy to api.rh420.xyz)** — PromptForge: RTK 086, RTK 087, rom-025, rom-030; Cookbook: Linked Workers - 24 Workers in fleet, none named for rh420/RuneHall/api.runehall.com; Red-ops: urlscanner-run/redops-worker-proxy.md; Risk: Medium - new proxy is a second front door to the shadow API; CORS * and no auth on the proxy; Fix: Require a key on proxy routes, CORS * to only owned domains, rate-limit, do not widen allowlist; Status: verified

- **xc-004 — ws.rh420.xyz/crash, /slide, /chest-battles + nexus-token in localStorage** — PromptForge: RTK 001, RTK 002, RTK 003, RTK 072, RTK 073, RTK 074, RTK 075, RTK 076, rom-001, rom-002, rom-019; Cookbook: Mission Board latest intel - sockets wss.runehall.com/{crash,slide,chest-battles}; Console (ops terminal); Red-ops: urlscanner-run/redops-api-rh420.md; Risk: Critical chain - no CSP on rh420 + token in localStorage + Pusher key 3c5d… (public Pusher client key, truncated); one injected script = account takeover; Fix: Copy runehall.com CSP to rh420; move token to HttpOnly cookie, short expiry, server-side revoke on logout/password change; Status: verified

- **xc-005 — POST api/casino/* (all 23 games) + GET /api/balance - balance/currency switching** — PromptForge: RTK 101, RTK 120, RTK 109, rom-006, chain-crown-jewels; Cookbook: Case Files - Business-Logic Flaw Assessment; Game Inventory - 2026-10-15; Red-ops: urlscanner-run/redops-money-games.md; Risk: Critical (theoretical) - bet in one currency, settle in another, or use stale rate (bundle fallback BTC ~$38k); Fix: Server re-validates currency + rate in the same transaction as the bet; server-only truth; Status: theoretical

- **xc-006 — POST api/casino/* {wager, target, multiplier} - amount tampering** — PromptForge: RTK 013, RTK 014, RTK 112, rom-006; Cookbook: Case Files - Business-Logic Flaw Assessment; Red-ops: urlscanner-run/redops-money-games.md; Risk: Critical (theoretical) - client limits are defaults only (min 5,000 raw, max pot 1,000,000,000); Fix: Server re-validates min/max/balance/max-pot on every bet; never trust client amounts; Status: theoretical

- **xc-007 — Mines cashout / Crash cash-out / HiLo / Video Poker / Blackjack PATCH - race/double-spend** — PromptForge: RTK 025, RTK 026, RTK 027, RTK 028, RTK 030, RTK 031, RTK 099, RTK 100, rom-013, rom-014, rom-015, chain-crown-jewels; Cookbook: Case Files - Business-Logic Flaw Assessment; Mission Board - Chests Tournaments endpoint empty; Red-ops: urlscanner-run/redops-money-games.md; Risk: Critical (theoretical) - two simultaneous cash-outs on one game id; client canCashout does not stop a second request; Fix: One atomic settle per game id, idempotency keys on money endpoints, row-level locking; Status: theoretical

- **xc-008 — POST api/gift-cards/redeem {gift_card_code, currency, captcha} ($5-$1,000 Kinguin)** — PromptForge: RTK 016, RTK 017, RTK 020, rom-007, rom-008; Cookbook: Mission Board latest intel - Kinguin gift-card deposit rail live (Google Pay/Apple Pay/PayPal/Visa/MC -> crypto); Red-ops: urlscanner-run/redops-money-games.md; Risk: High (theoretical) - gift-card replay, same code redeemed twice at once; Fix: One code = one credit, one transaction, server-side Turnstile; Status: theoretical

- **xc-009 — POST api/crypto/order, /lock, DELETE /{id}; POST/GET/DELETE api/order (gold)** — PromptForge: RTK 016, RTK 017, RTK 024, RTK 035, rom-007, rom-029; Cookbook: Case Files - Business-Logic Flaw Assessment; Red-ops: urlscanner-run/redops-money-games.md; Risk: High - crypto/gold order lock/delete; address/amount change after creation; Fix: Freeze address/amount at creation, order ids unguessable, per-object authorisation on every call; Status: theoretical

- **xc-010 — POST api/sports/bet {wager, items, acceptedOddChanges} + stage.sportbook.work SDK** — PromptForge: RTK 023, RTK 101, rom-006; Cookbook: Recon Lab - Site probe; Fortress - no RuneHall/rh420 findings; Red-ops: urlscanner-run/redops-money-games.md; Risk: High - sports odds from client + staging SDK (ke=runehall-stage) in live production; Fix: Server re-fetches odds at bet time, rejects stale odds; point rh420 at production host runehall-v39ruhvdj1.btgpub.online (ke=runehall); Status: verified

- **xc-011 — GET/POST api/fairness/seed + https://runefair.com/verify/runehall/...** — PromptForge: RTK 029, rom-013; Cookbook: Case Files - Game Inventory; Mission Board - catalog/fairness in API Surface; Red-ops: urlscanner-run/redops-money-games.md; Risk: High - seed manipulation; verifier runefair.com 522 down; formula server-side only (0 sha256/HMAC hits in bundle); Fix: Restore verifier or repoint Fairness links; lock seed + nonce; do not invent formula; Status: verified

- **xc-012 — https://api.rh420.xyz/admin/site-status, /nova/resources/users/ (in bundle)** — PromptForge: RTK 004, RTK 005, RTK 060, RTK 092, RTK 093, rom-003, rom-031, chain-identity; Cookbook: Mission Board latest intel - bundle links Laravel Nova api.runehall.com/nova/resources/users/; Red-ops: urlscanner-run/redops-api-rh420.md; Risk: High if open, unknown if gated - admin in public bundle; Fix: Ask developer in writing: internet-reachable, who can log in, same challenge + admin-only rules; admin session only, never a player token; Status: theoretical

- **xc-013 — v2.rh420.xyz / lootwave.com -> api.runehall.com / wss.runehall.com (reference-only, do not probe)** — PromptForge: RTK 082, RTK 091, RTK 118, rom-024, chain-integrations; Cookbook: Mission Board - RuneHall full game inventory; Case Files Game Inventory; Red-ops: urlscanner-run/redops-runehall-lootwave.md; Risk: High - second path into production API, no challenge, weakest headers in estate (lootwave.com lacks even X-Frame-Options); Fix: Same challenge + headers on v2/lootwave/api.lootwave; decide v2 fate; check lootwave.com padlock (CT cert expired Dec 1 2026, live edge unverified); Status: verified

- **xc-014 — runehall.kodakgp.com /api/rh420/ + /api-proxy?url= (allowlist, CORS *)** — PromptForge: RTK 086, RTK 087, RTK 090, rom-025, rom-030; Cookbook: Linked Workers - Cloudflare fleet (24 workers, none is runehall/api-runehall); Red-ops: urlscanner-run/redops-worker-proxy.md; Risk: High/Medium - unauthenticated relay to api.rh420.xyz, forwards Cookie/Authorization, passes Set-Cookie, follows redirects without re-checking host, no rate limit, 5 KV reads per page load; Fix: Require a key on proxy routes, CORS * to only owned domains, rate-limit + cache page, shrink allowlist to exact paths, strip Cookie/Authorization and Set-Cookie, block /admin/* and /nova/*, add page security headers; Status: verified

- **xc-015 — thor.rh420.xyz + mcp-node.runehall.com (purpose unknown)** — PromptForge: RTK 080, RTK 081, RTK 086, rom-022, rom-023; Cookbook: Recon Lab - Subdomain finder (crt.sh), DNS lookup; no preset target for thor/mcp-node; Red-ops: urlscanner-run/redops-cdn-thirdparty.md; Risk: High (unknown) - thor: first cert Jun 1 2024, expired Apr 28 2025, no HTTP Dec 2; mcp-node: one cert ever Sep 30-Dec 29 2026, name suggests a tool-exposing node; Fix: Ask developer in writing what thor and mcp-node are; delete what is unowned; 420.rh420.xyz (200 OK) only if a monitor needs it; Status: theoretical

- **xc-016 — cdn.runehall.com, cdn.rh420.xyz, stage.sportbook.work, runehall-v39ruhvdj1.btgpub.online** — PromptForge: RTK 082, RTK 118, RTK 080, RTK 081, RTK 083, RTK 084, RTK 085, rom-022, rom-023, rom-024; Cookbook: Recon Lab - DNS lookup, Site probe; Fortress audit scripts (headers, ssl, dns, csp); Red-ops: urlscanner-run/redops-cdn-thirdparty.md; Risk: High - staging SDK trust root, production SDK host opaque, CDN trust root, source map live on lootwave.com (200); Fix: Block .map at Cloudflare; lockfile + install-script audit; grep bundles for secrets; point rh420 at production sportsbook; Status: verified

- **xc-017 — rh420.xyz, api.rh420.xyz, ws.rh420.xyz, lootwave.com - XSS/CSRF/IDOR surface (no CSP)** — PromptForge: RTK 049, RTK 050, RTK 051, RTK 052, RTK 053, RTK 054, RTK 055, RTK 056, RTK 057, RTK 058, RTK 059, RTK 060, RTK 061, RTK 062, RTK 063, rom-009, rom-010, rom-011, rom-012, chain-web; Cookbook: Case Files - Evidence, Doctrine; Dork Builder (search queries); Red-ops: urlscanner-run/redops-runehall-lootwave.md; Risk: High - chat stored XSS, IDOR balance/bets/tickets/admin lookup, CSRF on state-changing routes, open redirect; Fix: Encoding + CSP, per-object ownership, anti-CSRF tokens + SameSite, GET never mutates, allowlist return URLs; Status: theoretical

- **xc-018 — Cert expiries: 420.rh420.xyz Dec 3, wss.runehall.com Dec 13, v2.rh420.xyz Dec 16, mcp-node Dec 29, rh420 wildcard Jan 12 2027, runehall wildcard Jan 20 2027, lootwave.com Dec 1 2026 (CT)** — PromptForge: RTK 091, rom-030; Cookbook: Fortress - audit scripts ssl, dns; Recon Lab - DNS lookup; Red-ops: urlscanner-run/redops-runehall-lootwave.md; Risk: Medium - outage and impersonation window; lootwave CT cert expired Dec 1 2026, live edge unverified; Fix: Check lootwave.com padlock in a browser today; watch the two Google wildcard certs' renewal; Status: verified

- **xc-019 — runehall.com bundle index.dd3e3ba4.js vs rh420 index.e8fe373b.js (127 KB larger, Crash chunk 268 bytes apart)** — PromptForge: RTK 097, RTK 098, rom-030, chain-crown-jewels; Cookbook: Case Files - Master Report (graded cross-correlation); Timeline (History); Red-ops: urlscanner-run/redops-runehall-lootwave.md; Risk: Medium/High - build drift; a fix shipped to one may not be on the other; Fix: One build pipeline, one deploy, both domains - or retire rh420.xyz; Status: verified

- **xc-020 — promptforge.kodakgp.com /api/unlock + hooks Deploy/Test (admin-gated)** — PromptForge: RTK 088, RTK 089, RTK 094, rom-029, rom-030; Cookbook: Console (ops terminal); War Room (Strategy); Red-ops: urlscanner-run/promptforge-inventory.md; Risk: Medium - admin endpoint without a key must 401; same pattern as /admin/site-status and Nova; Fix: Keep admin gating (owner/admin only, key never stored); viewers forge + copy only; webhook validation https-only, block private/loopback hosts; Status: verified

- **xc-021 — cookbook.cloutscape.org Recon Lab - NO rh420/api.rh420 preset target** — PromptForge: RTK 091, rom-030; Cookbook: Recon Lab - six empty on-demand tools only (Subdomain finder, DNS lookup, IP owner, Wayback, Site probe, Email defenses); no saved run/history; Red-ops: urlscanner-run/cookbook-inventory.md; Risk: Gap, not a vulnerability - Cookbook intel is runehall.com-centred, dated 2026-10-11/15, and has no rh420.xyz or api.rh420.xyz target/host/endpoint anywhere in sections visited; Fix: Add rh420.xyz + api.rh420.xyz + api.runehall.kodakgp.com as Recon Lab presets, or record explicitly that Cookbook does not cover them and use the consolidated endpoints file as the map instead; Status: verified

- **xc-022 — kodakgp.com vs play.kodakgp.com (Fortress edge audit 2026-10-04)** — PromptForge: RTK 091, rom-030; Cookbook: Fortress - Edge audit 2026-10-04; remediation 1) headers on play.kodakgp.com 2) DMARC p=quarantine -> reject on kodakgp.com 3) CSP + HSTS on kodakgp.com; Red-ops: urlscanner-run/cookbook-inventory.md; Risk: Medium - both DMARC p=none, SPF -all, DKIM pass, HSTS present, CSP missing, X-Frame missing, security.txt present; no RuneHall/rh420 findings in Fortress; Fix: Apply Fortress remediation in order; re-audit rh420.xyz / api.rh420.xyz the same way (Fortress has no findings for them yet); Status: verified

- **xc-023 — api.rh420.xyz + api.lootwave.com + api.runehall.com - shared reCAPTCHA / GTM / Pusher wiring** — PromptForge: RTK 082, RTK 086, rom-024; Cookbook: Mission Board latest intel - 531-node correlation map (45 multi-platform exact matches, 2 variant groups, 12 fuzzy leads, matches stay LEADS); Correlations (Handle graph); Red-ops: urlscanner-run/redops-cdn-thirdparty.md; Risk: Medium - one key everywhere: same reCAPTCHA site key, same GTM G-ZP8QBZE390, same Pusher key across hosts; shared wiring means one key compromise affects all; Fix: Confirm who holds each key and whether rotation is due; do not rotate blindly - confirm in writing first; Status: verified

- **xc-024 — runehall.kodakgp.com API Key Maker (rh_live_/rh_test_, rh420_live_/rh420_test_)** — PromptForge: RTK 088, RTK 089, RTK 094, rom-029; Cookbook: Console (ops terminal); Link Vault (Saved URLs); Red-ops: urlscanner-run/redops-worker-proxy.md; Risk: Low (practice-only) - keys are in-memory only, unregistered, not accepted by real APIs; risk is only if presented as real credentials; Fix: Relabel key maker practice-only and drop rh_live_ prefix in any new wording; Status: verified

## 16) Red-team / attacker perspective — all attack paths, ranked, with fix

Source: the 6 red-ops files (redops-rh420-frontdoor.md 12 paths, redops-runehall-lootwave.md 13 paths, redops-money-games.md 15 paths, redops-api-rh420.md 14 paths P1–P14, redops-cdn-thirdparty.md 15 paths, redops-worker-proxy.md 11 paths) + cross-correlations xc-001–xc-024 + the JSON companion's 36 ranked paths (rt-01–rt-36). **Theoretical vs verified is marked on every path. Nothing was confirmed exploitable — no authenticated call was made.** No exploit code, no payload templates in this file — see the source red-ops files for the full ranked write-ups with the one question to ask the developer per path.

- **rt-01 (rank 1, CRITICAL) — Unchallenged front door — rh420.xyz serves the app 200 with no challenge** — Target: rh420.xyz. Attacker view: Attacker walks straight in: bots, scraping, credential stuffing, no bot gate, weak headers (no CSP/COEP/COOP/CORP/Permissions-Policy/Referrer-Policy). Fix: Mirror runehall.com Cloudflare challenge + bot rules + header rules onto rh420.xyz; if not needed publicly, delete its DNS. Status: verified. Source: urlscanner-run/redops-rh420-frontdoor.md

- **rt-02 (rank 2, CRITICAL) — Shadow API api.rh420.xyz answers strangers and hands out session cookies** — Target: api.rh420.xyz. Attacker view: Plain GET returns 200 JSON + Laravel XSRF-TOKEN + session cookies, no challenge. Full API surface enumerable from the public bundle (149 api/ strings). Fix: Put the same Cloudflare challenge/bot rules in front of api.rh420.xyz; require auth before issuing session cookies. Status: verified. Source: urlscanner-run/redops-api-rh420.md

- **rt-03 (rank 3, CRITICAL) — Token in localStorage — one XSS = full account takeover** — Target: rh420.xyz / api.rh420.xyz. Attacker view: nexus-token lives in localStorage; no CSP means any injected script can read it and act as the player. Fix: Move the token out of localStorage (httpOnly cookie), add a strict CSP, audit all user-generated text for XSS. Status: verified. Source: urlscanner-run/redops-api-rh420.md

- **rt-04 (rank 4, CRITICAL) — Balance / currency switching — spend in one currency, cash out in another** — Target: api.rh420.xyz /api/balance. Attacker view: Client switches default currency (POST /api/balance {currency}); stale client fallback rates (BTC ~$38k) show the client once held rate logic. Server must re-price every balance change. Fix: Server-side: re-validate currency, rate and balance on every money call; one atomic settle per game/order; never trust the client rate. Status: theoretical — needs staging test with own test accounts. Source: urlscanner-run/redops-money-games.md

- **rt-05 (rank 5, CRITICAL) — Amount tampering — the browser says the wager, the server pays it** — Target: api.rh420.xyz casino endpoints. Attacker view: Wager/amount are client-sent; client-side limits are defaults only (min 5,000 / max pot 1,000,000,000 raw units). Fix: Server-side min/max/pot checks on every bet, cashout and order; reject out-of-range amounts. Status: theoretical. Source: urlscanner-run/redops-money-games.md

- **rt-06 (rank 6, CRITICAL) — Race / double-spend — two cash-outs, one game** — Target: api.rh420.xyz casino endpoints (Mines/Crash/HiLo/Video Poker/Blackjack PATCH). Attacker view: Concurrent settle calls (cashout/act) could double-pay if settlement is not atomic per game id. Fix: One atomic settlement per game/order id (idempotency key + row lock); test double-cashout on staging. Status: theoretical. Source: urlscanner-run/redops-money-games.md

- **rt-07 (rank 7, HIGH) — Gift-card redeem replay — one code, many redemptions** — Target: api.rh420.xyz POST api/gift-cards/redeem {gift_card_code, currency, captcha}. Attacker view: Redeem is client-called with a code + Turnstile; if the code is not consumed atomically it can be replayed. Fix: Atomic single-use consumption of gift-card codes; test double-redeem on staging. Status: theoretical. Source: urlscanner-run/redops-money-games.md

- **rt-08 (rank 8, HIGH) — Crypto / gold order lock / delete — change a withdrawal after it is made** — Target: api.rh420.xyz POST/DELETE api/crypto/order/{id}, POST api/crypto/order/{id}/lock; api/order (gold). Attacker view: Orders can be locked/deleted by id; an attacker who can guess/steal an id may alter a withdrawal. Fix: Authorise every order id to its owner, make lock/delete server-state-checked, audit-log all changes. Status: theoretical. Source: urlscanner-run/redops-money-games.md

- **rt-09 (rank 9, HIGH) — Sports bet odds tampering — acceptedOddChanges comes from the client** — Target: api.rh420.xyz POST api/sports/bet {wager, items:[{id, odds, ...}], acceptedOddChanges}. Attacker view: Odds and acceptedOddChanges are client-sent; a stale/favourable odd could be locked in. Fix: Server re-prices odds at bet time; ignore client odds; reject bets whose odds moved beyond tolerance. Status: theoretical. Source: urlscanner-run/redops-money-games.md

- **rt-10 (rank 10, HIGH) — Fairness seed manipulation — change the seed, break the trust story** — Target: api.rh420.xyz GET/POST api/fairness/seed. Attacker view: Client seed is changeable (max 96 chars); server_seed_hash is shown, formula is server-side; runefair.com verifier is down (522). Fix: Restore runefair.com; server must bind seed+nonce to each round and reject mid-round seed changes; test seed change mid-round on staging. Status: verified (verifier down); seed-change impact theoretical. Source: urlscanner-run/redops-api-rh420.md

- **rt-11 (rank 11, HIGH) — Admin paths printed in the public bundle — Nova + site-status** — Target: api.rh420.xyz /admin/site-status, /nova/resources/users/. Attacker view: Bundle links the Laravel Nova admin path and /admin/site-status; reachability from the internet was not probed. Fix: Confirm admin/Nova are not internet-reachable (IP allowlist / tunnel only); remove admin links from the client bundle. Status: verified in bundle; reachability unverified — do not probe without developer authorisation. Source: urlscanner-run/redops-api-rh420.md

- **rt-12 (rank 12, HIGH) — Staging sportsbook SDK in the live rh420 app** — Target: rh420.xyz bundle — stage.sportbook.work. Attacker view: rh420 loads the staging sportsbook SDK (ke='runehall-stage') while runehall.com loads production (btgpub.online, ke='runehall'). Fix: Point rh420 at the production sportsbook SDK, or retire rh420. Status: verified. Source: urlscanner-run/redops-cdn-thirdparty.md

- **rt-13 (rank 13, HIGH) — CDN trust root — cdn.runehall.com vs dead cdn.rh420.xyz** — Target: cdn.runehall.com / cdn.rh420.xyz. Attacker view: cdn.runehall.com serves gallery/assets (200 via Worker) while cdn.rh420.xyz is 404 and has 0 references in the rh420 bundle; a compromised CDN script runs with full trust. Fix: Delete unused CDN DNS; pin/subresource-integrity-check third-party scripts; block .map files at Cloudflare. Status: verified. Source: urlscanner-run/redops-cdn-thirdparty.md

- **rt-14 (rank 14, HIGH) — Lootwave is a second, weaker front door into the production API** — Target: v2.rh420.xyz / lootwave.com / api.lootwave.com. Attacker view: v2 talks to api.runehall.com / wss.runehall.com with no challenge; lootwave.com has the weakest headers in the estate and a live source map (200). Fix: Challenge-gate v2/lootwave/api.lootwave as runehall.com is gated; block source maps; harden lootwave headers. Status: verified. Source: urlscanner-run/redops-runehall-lootwave.md

- **rt-15 (rank 15, HIGH) — Worker proxy is an unauthenticated relay to api.rh420.xyz** — Target: runehall.kodakgp.com /api/rh420/ and /api-proxy. Attacker view: Anyone can call all 149 bundle API paths through the Worker's domain, any method, no key; CORS * lets any website call it; Cookie/Authorization forwarded; Set-Cookie passed back. runehall.com challenge bypass does NOT work (verified 403 twice). Fix: Require a key on proxy routes; CORS * -> only his three domains; rate-limit; stop forwarding Cookie/Authorization; block /admin/* and /nova/*; shrink allowlist to exact paths. Status: verified. Source: urlscanner-run/redops-worker-proxy.md

- **rt-16 (rank 16, HIGH) — Sockets carry the token in the URL / query string** — Target: ws.rh420.xyz/crash|slide|chest-battles, 420.rh420.xyz:6005. Attacker view: Socket.IO + Pusher channels authenticate with nexus-token; 420.rh420.xyz answers 'OK' to anyone, CORS *, headers include X-Auth-Token / X-Socket-Id. Fix: Authenticate every socket channel server-side; never put tokens in URLs (logs leak them); lock 420.rh420.xyz CORS to owned origins. Status: verified. Source: urlscanner-run/redops-api-rh420.md

- **rt-17 (rank 17, HIGH) — Chat / mod / user-generated text — the XSS door** — Target: rh420.xyz chat / general_chat channel. Attacker view: ChatMessageCreated and other user text are rendered in-app; with no CSP, stored XSS = token theft (see rt-03). Fix: Escape/sanitise all user text server-side and client-side; CSP; test with staging accounts only. Status: theoretical. Source: urlscanner-run/redops-api-rh420.md

- **rt-18 (rank 18, MEDIUM) — Affiliate / referral / rewards farming** — Target: api.rh420.xyz api/affiliates/*, api/rewards/*, promos. Attacker view: Affiliate clicks/claims/campaigns and VIP/rewards endpoints are client-called; farming is a business-logic risk. Fix: Server-side affiliate validation, one claim per identity, rate-limit, audit affiliate payouts. Status: theoretical. Source: urlscanner-run/redops-api-rh420.md

- **rt-19 (rank 19, MEDIUM) — Account takeover by the side door — login, reset, 2FA, search** — Target: api.rh420.xyz api/auth/*, api/user/*. Attacker view: Login, password-reset and register are unauthenticated endpoints; enumeration via search/user endpoints is possible if not rate-limited. Fix: Rate-limit auth endpoints, generic errors, CAPTCHA on reset, no user enumeration. Status: theoretical. Source: urlscanner-run/redops-api-rh420.md

- **rt-20 (rank 20, MEDIUM) — Build drift — the fix that only ships to one domain** — Target: runehall.com vs rh420.xyz. Attacker view: Bundles differ by 127,126 B (rh420 larger); same CSS size, different hash; Crash chunk 268 B apart; fairness/seed endpoint 403 on runehall vs 200 on rh420. Fix: One build or retire rh420; deploy both domains from the same artifact; diff bundles on every release. Status: verified. Source: urlscanner-run/redops-rh420-frontdoor.md

- **rt-21 (rank 21, MEDIUM) — thor.rh420.xyz — a subdomain nobody can explain** — Target: thor.rh420.xyz. Attacker view: Resolves, no HTTP response within 10s on re-check Dec 2, DNS left null (local resolver returned egress-proxy 198.18.200.230); first cert 2024-06-01, expired 2025-04-28. Fix: Ask the developer what thor is; if unused, delete its DNS. Status: verified (unreachable); purpose unknown. Source: urlscanner-run/redops-cdn-thirdparty.md

- **rt-22 (rank 22, MEDIUM) — mcp-node.runehall.com — one cert ever, name suggests an MCP/agent node** — Target: mcp-node.runehall.com. Attacker view: One cert ever Sep 30-Dec 29 2026; purpose unknown; name suggests a Model Context Protocol / agent node. Fix: Ask the developer what mcp-node is; confirm it is not internet-exposed without auth; delete if unused. Status: verified (cert only); purpose unknown. Source: urlscanner-run/redops-cdn-thirdparty.md

- **rt-23 (rank 23, MEDIUM) — Poker on a separate server that did not answer** — Target: p2.rh420.xyz (HTTP 000, 0 bytes, 2026-12-02). Attacker view: Poker hand logic lives on p2.rh420.xyz per the bundle link, but it returned HTTP 000 from this VM — unverified, not confirmed live or down. Fix: Confirm p2 reachability and auth from the developer; bind Poker Mavens to 127.0.0.1 behind a tunnel; upgrade 7.31 to 7.36. Status: unverified. Source: urlscanner-run/redops-cdn-thirdparty.md

- **rt-24 (rank 24, MEDIUM) — Kinguin gift cards — the money-in path that lives outside RuneHall** — Target: images.kinguin.net / Kinguin gift-card deposit rail. Attacker view: 9 denominations $5-$1,000; redemption is Bank > Deposit > Redeem Gift Card > enter code > select crypto > Redeem; the rail is a third-party dependency. Fix: Treat Kinguin codes as untrusted input; server-side code validation; monitor for bulk/replay abuse. Status: verified (rail live per blog). Source: urlscanner-run/redops-cdn-thirdparty.md

- **rt-25 (rank 25, MEDIUM) — Joke / test subdomains still live, one answers OK to anyone** — Target: 420.rh420.xyz, 69.rh420.xyz, 420/69/jbl/sunrise/runehall.runehall.com. Attacker view: 420.rh420.xyz returns 200 'OK' to anyone; joke hosts resolve and (on runehall.com) return 403 challenge pages; sprawl widens the target list. Fix: Delete unused DNS (420/69/joke hosts) or put them behind the same challenge rules. Status: verified. Source: urlscanner-run/redops-cdn-thirdparty.md

- **rt-26 (rank 26, MEDIUM) — Cert expiry cluster in December** — Target: 420.rh420.xyz (Dec 3), wss.lootwave.com (Dec 13), v2.rh420.xyz (Dec 16), mcp-node (Dec 29), rh420 wildcard (Jan 12 2027), runehall wildcard (Jan 20 2027). Attacker view: Expiring certs create outage and impersonation windows; lootwave CT cert expired Dec 1 2026 but the live edge still returned 200 (browser padlock check still needed). Fix: Renew/automate certs before Dec 3; check lootwave padlock in a browser. Status: verified (CT + live checks). Source: urlscanner-run/redops-runehall-lootwave.md

- **rt-27 (rank 27, MEDIUM) — Game-parameter tampering — the browser picks the odds** — Target: api.rh420.xyz casino bet endpoints. Attacker view: Risk, wager, guesses, turbo and similar parameters are client-sent (e.g. Keno {risk,wager,guesses,is_turbo}). Fix: Server re-validates every game parameter against its own limits/paytable; ignore client-supplied odds/multipliers. Status: theoretical. Source: urlscanner-run/redops-money-games.md

- **rt-28 (rank 28, MEDIUM) — Crash / Slide / Chest Battles socket bets — no HTTP to check** — Target: ws.rh420.xyz/crash|slide|chest-battles. Attacker view: Socket bets bypass HTTP-layer checks; server must validate bet timing/amounts on the socket path too. Fix: Apply the same server-side bet validation to socket bets; log and rate-limit socket bet events. Status: theoretical. Source: urlscanner-run/redops-money-games.md

- **rt-29 (rank 29, MEDIUM) — Promo / bonus / rollover / lossback — free credit, cashed out** — Target: api.rh420.xyz promos / rewards / bonus endpoints. Attacker view: Promo codes, free spins, VIP chests and lossback are client-called; 1,463 bonus codes logged over 4 years of Telegram history (Cookbook). Fix: Server-side promo validation, one-use codes, rollover enforcement before cashout. Status: theoretical. Source: urlscanner-run/redops-money-games.md

- **rt-30 (rank 30, MEDIUM) — Duels / Poker — player-vs-player, same holes, different game** — Target: api.rh420.xyz api/duel, Poker exchange. Attacker view: Duels: roll 2 six-sided dice, higher wins, 0% commission (client text); Poker: balance/exchange/leaderboard only in the bundle. Fix: Server-side duel/poker settlement; audit player-vs-player pots; same atomic-settle rule as casino games. Status: theoretical. Source: urlscanner-run/redops-money-games.md

- **rt-31 (rank 31, LOW-MEDIUM) — Source map live on lootwave.com — full unminified source downloadable** — Target: lootwave.com (source map HTTP 200); v2.rh420.xyz source map 404. Attacker view: The full unminified source of the Lootwave main bundle is downloadable; rh420/runehall source maps were not reported live. Fix: Block .map at Cloudflare on all hosts; remove source maps from production builds. Status: verified. Source: urlscanner-run/redops-cdn-thirdparty.md

- **rt-32 (rank 32, LOW-MEDIUM) — API hands session cookies to strangers** — Target: api.rh420.xyz, api.lootwave.com. Attacker view: Both APIs set Laravel session cookies on anonymous GETs; cookies are not secrets by themselves but aid session-fixation-style attacks. Fix: Do not issue session cookies to anonymous visitors; set Secure/HttpOnly/SameSite flags. Status: verified. Source: urlscanner-run/redops-cdn-thirdparty.md

- **rt-33 (rank 33, LOW) — Client tells the truth about the game, the server does not have to** — Target: rh420 bundle (client defaults). Attacker view: Client defaults (house edge Dice 1, others 2; min wager 5,000; max pot 1,000,000,000 raw) are overwritten by server init(); the client cannot prove server behaviour. Fix: Never rely on client defaults for enforcement; publish the server-side limits in the developer brief. Status: verified (client defaults only). Source: urlscanner-run/redops-money-games.md

- **rt-34 (rank 34, LOW) — Stale fallback rates in the client bundle** — Target: rh420 bundle bankStore (BTC ~$38k fallback). Attacker view: Hard-coded fallback rates are clearly old; server rates from GET /api/balance replace them on init, but a stale fallback is a desync risk if init fails. Fix: Remove hard-coded rates from the client; fail closed if the server rate call fails. Status: verified (stale rates in bundle). Source: urlscanner-run/redops-money-games.md

- **rt-35 (rank 35, LOW) — Worker page has no security headers; KV chunk serving has a failure mode** — Target: runehall.kodakgp.com (133,626 B page). Attacker view: Page serves with only cache-control: no-cache — no CSP/X-Frame-Options/Permissions-Policy/HSTS; 5 KV reads per page load, no cache. Fix: Add page security headers; cache the assembled page in the Worker; keep KV chunking as transport, not access control. Status: verified. Source: urlscanner-run/redops-worker-proxy.md

- **rt-36 (rank 36, LOW) — API Key Maker keys are not real — good randomness, no registration** — Target: runehall.kodakgp.com API Key Maker (sec-apikeys). Attacker view: Keys use crypto.getRandomValues with rh_live_/rh_test_ and rh420_live_/rh420_test_ prefixes, but are in-memory only and not accepted by the real APIs. Fix: Relabel the key maker practice-only and drop the rh_live_ prefix so nobody mistakes a practice key for a real one. Status: verified. Source: urlscanner-run/redops-worker-proxy.md

**Headline attack chains (from the 6 files):**

- **Chain 1 — front door bypass (verified, no challenge):** attacker walks around runehall.com (403 challenge) via rh420.xyz / v2.rh420.xyz / lootwave.com (all 200, no challenge) to the same casino. Fix: mirror runehall.com Cloudflare challenge + bot rules + hardened headers onto rh420.xyz, api.rh420.xyz, ws.rh420.xyz (and v2/lootwave/api.lootwave).

- **Chain 2 — shadow API money-out (theoretical):** api.rh420.xyz 200 + cookies, no challenge → balance/currency switching, amount tampering, race/double-spend, gift-card replay, crypto/gold order lock/delete, sports odds from client. Fix: server-side validation + one atomic settle per game/order/code on staging with test accounts; developer in writing on one-vs-two backends and server-side money-call checks.

- **Chain 3 — token theft via XSS (theoretical, chain verified as a chain):** rh420 no challenge + no CSP + token in localStorage + staging sportsbook SDK + api.rh420 200 + cookies = account takeover without breaking runehall.com challenge. Fix: CSP, HttpOnly cookies / token not in localStorage, production sportsbook, challenge on rh420/api.rh420/ws.rh420.

- **Chain 4 — Worker relay abuse (verified relay, no direct money-out):** unauthenticated relay to api.rh420.xyz via runehall.kodakgp.com, CORS * callable from any website. Fix: require a key on proxy routes, CORS * → only his three domains, rate-limit + cache, shrink allowlist to exact paths, stop forwarding Cookie/Authorization, strip Set-Cookie, block /admin/* and /nova/*, page security headers. Challenge bypass for runehall.com does NOT work.

- **Chain 5 — fairness / verifier down (verified):** runefair.com 522, seed/nonce in verify URLs, seed manipulation theoretical. Fix: restore runefair.com, server-side seed generation/rotation/reveal, never trust client seed mid-round.

- **Chain 6 — supply chain / CDN (verified posture, theoretical exploit):** staging sportsbook SDK #1, production SDK host btgpub.online opaque #2, CDN trust root #3, shared reCAPTCHA key / GTM / Pusher key in public bundle, lootwave.com source map live. Fix: production SDK on rh420, block .map at Cloudflare, audit Lootwave, delete unused DNS, one build or retire rh420.

- **Chain 7 — unknown nodes (unverified):** thor.rh420.xyz + mcp-node.runehall.com purpose unknown. Fix: developer in writing on purpose, reachability, and whether they should be internet-facing; first developer question is mcp-node.

**What an attacker cannot do (verified):** Bypass the runehall.com Cloudflare challenge via the Worker (verified 403 twice); Reach non-allowlisted / internal / http / localhost hosts via /api-proxy (verified 403 host-not-allowed); Read KV directly from the Worker; Steal a real API key from the Worker (key-maker keys are practice-only); Prove any money-out path from the bundle alone — server checks are unverified until staging tests

**What is clean:** No origin IP leak found; No wildcard DNS; Zero tracking params in 91 RuneHall / 194 Lootwave bundle URLs; No unknown third party in the bundles; staging.runehall.com is dead; Worker allowlist is exact-hostname + https-only (but too broad — see rt-15)

**Red-ops file headings (for the full ranked write-ups):**

**redops-rh420-frontdoor.md:**

- Defensive assessment, attacker's view, max potential

- The one-line verdict

- What is verified about the door

- Headers — what is missing, in plain language

- Attack paths — max potential, attacker thinking

-   - 1. The unchallenged front door — bots, scraping, credential stuffing

-   - 2. The shadow API — api.rh420.xyz answers strangers and hands out sessions

-   - 3. The token in the browser — nexus-token in localStorage

-   - 4. No CSP — any script that gets in, runs

-   - 5. Staging sportsbook in a live app — supply-chain door

-   - 6. Two builds drifting apart — the fix that only lands on one door

-   - 7. Admin paths printed in the public bundle — do not probe, do close

-   - 8. Lootwave on the same family — a second brand on the production API

-   - 9. The money-out path — where an attacker actually gets paid

-   - 10. Fairness verifier down — trust, not money, but trust is money here

-   - 11. Subdomain sprawl and the health responder

-   - 12. Third-party scripts and the Pusher / socket layer

- What an attacker would do first — in order

- What is already clean — do not break it

- Fix list — owner order, plain language

- What this assessment did not check

- Bottom line for Brandon

**redops-api-rh420.md:**

- Option 1, max potential — Brandon's own API, attacker view

- 1. The headline an attacker sees in 5 minutes

- 2. Attack surface at a glance

- 3. Ranked attack paths — max potential

-   - P1 — CRITICAL — The unchallenged front door: enumeration and credential attacks at scale

-   - P2 — CRITICAL — Money out: crypto and gold withdrawals

-   - P3 — CRITICAL — Token in localStorage: one XSS = full account takeover

-   - P4 — HIGH — Casino bets: race, replay, and after-the-result bets

-   - P5 — HIGH — Fairness seed: change the seed, break the trust story

-   - P6 — HIGH — Admin URLs printed in the public bundle

-   - P7 — HIGH — Gift cards and promos: free money if redemption is not locked down

-   - P8 — MEDIUM — Sports bets: odds and wager tampering

-   - P9 — MEDIUM — Affiliates, referrals, and rewards: farming the giveaway

-   - P10 — MEDIUM — Account takeover by the side door: login, reset, 2FA, search

-   - P11 — MEDIUM — Sockets and broadcasting: token in the URL, channels without a check

-   - P12 — MEDIUM — Chat, mod, and user-generated text: the XSS door

-   - P13 — LOW–MEDIUM — Build drift and stale data: the fix that only shipped to one domain

-   - P14 — LOW — The Worker proxy: useful, but do not turn it into an open proxy

- 4. What an attacker would do first — in order

- 5. Fix list — in order, owner-plain

- 6. What is NOT proven / what not to claim

- 7. What stayed clean

**redops-runehall-lootwave.md:**

- Option 1, max potential: how an attacker gets around the front door

- The one-sentence answer

- The map — 4 front doors, 3 shadow APIs

- Attack Path 1 — Walk around the challenge via rh420.xyz

- Attack Path 2 — Walk into the production API via Lootwave (v2.rh420.xyz)

- Attack Path 3 — The shadow API: api.rh420.xyz

- Attack Path 4 — The third shadow API: api.lootwave.com

- Attack Path 5 — Sockets with no gate: ws.rh420.xyz and wss.lootwave.com

- Attack Path 6 — Build drift: two RuneHall builds, two Lootwave builds

- Attack Path 7 — No headers, no framing protection: lootwave.com is the weakest host in the estate

- Attack Path 8 — Certificates expiring now: outage and impersonation window

- Attack Path 9 — runefair.com is down: your provably-fair proof is broken

- Attack Path 10 — One key, everywhere: shared secrets and shared wiring

- Attack Path 11 — Stale sitemaps, SPA fallback, and forgotten subdomains

- Attack Path 12 — Your new Worker is a front door too: runehall.kodakgp.com

- Attack Path 13 — The money-out path: what the attacker actually wants

- Likelihood / impact matrix

- Fix order — what to do, in plain language

-   - Today

-   - This week

-   - This month

- What to send your developer (copy-paste)

- What is clean / not a problem

- Limits of this assessment

- Evidence — quick reference

**redops-money-games.md:**

- RuneHall / rh420.xyz — Option 1, max potential

- 0. The ground the attacker stands on

- 1. The money-out surface — what the client calls

-   - 1.1 Bank / balance

-   - 1.2 Games — bet, act, cash out

-   - 1.3 Fairness

- 2. Attack paths — money-out first

-   - R1 — CRITICAL — Balance / currency switching: spend in one currency, cash out in another

-   - R2 — CRITICAL — Amount tampering: the browser says the wager, the server pays it

-   - R3 — CRITICAL — Race / double-spend: two cash-outs, one game

-   - R4 — HIGH — Gift-card redeem replay: one code, many redemptions

-   - R5 — HIGH — Crypto order lock / delete: change a withdrawal after it is made

-   - R6 — HIGH — Gold orders: same hole, different money

-   - R7 — HIGH — Sports bet: odds move, the bet does not

-   - R8 — HIGH — Seed manipulation: change the seed, change the result

-   - R9 — MEDIUM — Game-parameter tampering: the browser picks the odds

-   - R10 — MEDIUM — Crash / Slide / Chest Battles: socket bets, no HTTP to check

-   - R11 — MEDIUM — Promo / bonus / rollover / lossback: free credit, cashed out

-   - R12 — MEDIUM — Staging sportsbook in a live app

-   - R13 — MEDIUM — Token in localStorage: steal the token, be the player

-   - R14 — LOW–MEDIUM — Duels / Poker: player-vs-player, same holes, different game

-   - R15 — LOW — The client tells the truth about the game, the server does not have to

- 3. What the attacker cannot do from the bundle alone

- 4. Fix order — what to do first

- 5. What to test, on staging, with your own accounts — not live

- 6. Sources and limits

**redops-cdn-thirdparty.md:**

- Option 1, max potential — Brandon's own estate only

- Threat model — max potential, in plain words

- Ranked attack paths

-   - 1. HIGH — Staging sportsbook script running in the live rh420 app

-   - 2. HIGH — Production sportsbook host is an opaque, single-purpose domain

-   - 3. HIGH — CDN is a trust root, and the two CDNs do not match

-   - 4. HIGH — runefair.com is down, and the verify links leak seeds in the URL

-   - 5. HIGH — thor.rh420.xyz: a subdomain nobody can explain

-   - 6. HIGH — mcp-node.runehall.com: one cert ever, purpose unknown, name suggests an agent node

-   - 7. MEDIUM–HIGH — The max-potential chain: rh420 + staging SDK + no CSP + token in localStorage + unchallenged API

-   - 8. MEDIUM–HIGH — Third-party scripts in the page: Turnstile, reCAPTCHA, GTM, Intercom, Pusher, Klipy, Gravatar, Fonts, unpkg, wiki images, YouTube, quickchart.io

-   - 9. MEDIUM — api.rh420.xyz and api.lootwave.com hand out session cookies to strangers

-   - 10. MEDIUM — Lootwave is a second, weaker front door into the same production API

-   - 11. MEDIUM — Poker server is separate, and it did not answer on Dec 2

-   - 12. MEDIUM — Kinguin gift cards: the money-in path that lives outside RuneHall

-   - 13. LOW–MEDIUM — Joke / test subdomains are still live, and one answers "OK" to anyone

-   - 14. LOW — Cert expiry cluster in December

-   - 15. LOW — The new Worker proxy is a new door — keep its allow-list tight

- What is clean — do not chase these

- Fix order — if you do only five things

- Questions for the developer — copy-paste

- Coverage and limits

**redops-worker-proxy.md:**

- runehall.kodakgp.com, from an attacker's point of view

- What the Worker is, in plain words

- Verdict up top

- Attack paths — what an attacker can do, how likely, how bad, how to fix

-   - 1. Use the Worker as a free, anonymous relay into api.rh420.xyz

-   - 2. Any website can call your API through a visitor's browser (CORS `*`)

-   - 3. The Worker forwards any credential it is handed — including cookies

-   - 4. The runehall.com challenge is NOT bypassed — verified

-   - 5. No rate limit, no auth — the Worker can be hammered, and you pay

-   - 6. The `/api-proxy` allowlist is well built — but too broad in three places

-   - 7. Redirects are followed without re-checking the allowlist

-   - 8. The page has no security headers

-   - 9. The API Key Maker makes keys that aren't real

-   - 10. KV chunk serving — not access control, and it has a failure mode

-   - 11. Small things that add up

- What an attacker CANNOT do (verified, not assumed)

- Fix list, in order — what to tell the developer

- Test card — checks the developer can run (read-only, no exploit code)

## 17) Gaps / unknowns (20+)

Source: cross-correlated gaps (19) + tech-cdn-stack-full-scope.md gaps (20) + deep-dive-all-paths.md G1–G14. Do not fill these by guessing.

- Provably-fair hash/result formula - 0 hits for sha256/HMAC/createHash/crypto.subtle in rh420 bundle; server/verifier-side only; runefair.com 522 down. Do not invent.

- Money-out paths (xc-005 to xc-009, xc-012, xc-017) are THEORETICAL until tested on staging with Brandon's own test accounts (double-redeem, double-cashout, address change after creation, seed change mid-round, admin as normal player - all must fail server-side). No authenticated call was made in this work.

- p2.rh420.xyz - HTTP 000 / 0 bytes on 2026-12-02, NOT confirmed live; Poker hand logic lives there per bundle link, unverified.

- thor.rh420.xyz - resolves, no HTTP response within 10s on 2026-12-02 re-check, purpose unknown; DNS left null in thor-siblings file (local resolver returned egress-proxy 198.18.200.230).

- mcp-node.runehall.com - purpose unknown; one cert ever Sep 30-Dec 29 2026; name suggests a tool-exposing node, not asserted exposed.

- lootwave.com live edge TLS certificate - unverified by handshake (timed out twice); CT-only GoDaddy DV May 17-Dec 1 2026 is best public evidence; needs a browser padlock check.

- Whether api.rh420.xyz and api.runehall.com are the same backend or two servers - open question; do not assert either.

- PromptForge LIBRARY_EXPANSION contents and full ADVANCED_KIT_KEYS list, plus tails of app.js (after line ~353), prompts.js (after line ~2061), plus.js (after line ~501), tools.js (after line ~427), library-expansion.js, mask.js, /styles.css - not fully enumerated; library total is larger via expansion.

- PromptForge server-side Functions / KV (Deploy target) - not inventoried; only client-side files listed in promptforge.fetched.

- Cookbook post-login routes beyond Mission Board, Recon Lab, Linked Workers, Case Files and Fortress - not yet pulled in the deep-pull (Field Ops, Timeline, Console, War Room, People Search, Relationship Map, Link Vault, Evidence, Doctrine, Correlations, Handle Index, Visitor Intel, Dork Builder, Variant Forge, Fleet, Arsenal, Shadow, Set Kit, GitHub Arsenal were listed on the sidebar but not opened).

- Cookbook has NO rh420.xyz or api.rh420.xyz target/host/endpoint listed anywhere in sections visited; its intel is runehall.com-centred and dated 2026-10-11/15.

- No public API catalogue / OpenAPI for api.runehall.com or api.rh420.xyz was found; internal API paths beyond /api/broadcasting/auth, /admin/site-status and /nova/resources/users/ are in the minified bundles and were not fully enumerated.

- Lootwave sitemap: 158 URLs + 29 help URLs; thor-siblings file lists 100 Lootwave routes - remaining 58 + 29 are in ~/workspace/urlscanner-run/results/lootwave.com/scrape.json, not in the consolidated file.

- Live currency list, live rates, live min/max wager and max pot, live deposit/withdrawal limits, fees, confirmation counts - server-driven via GET /api/balance and GET api/casino/<game>; bundle fallbacks are stale (e.g. BTC 38042.73 USD) - do not use as live.

- Server-seed generation, rotation schedule, reveal timing; per-game result mapping (crash multiplier, dice roll, mines tiles, slots reels) - not in client bundle.

- Sports odds source / event feed behind BetSdk widget - third-party SDK; internal API not in rh420 bundle.

- GitHub: maxpayne-redops and redops-suite main code not read in full in Dec 1 check; tabooism account does not resolve as of Dec 1.

- Kodak import/licensing: kodakgp/kodak-play/kodakhq have no LICENSE file; core build governance says no direct imports, only clean-room rewrites; import partial (kodakgp 67/123, kodak-play 0, kodakhq 0); GitHub App write access unconfirmed; play.kodakgp.com 530.

- RuneHall Security Tracker top fixes remain open (KODAK secrets 9/10, runehall-aio 8/10, Poker 7.31->7.36, Blog WordPress 7.1.5, Cloudflare export/origin hiding) - see MEMORY.md Nov 27.

- **Additional gaps from tech-cdn-stack-full-scope.md:** admin reachability, 69.rh420.xyz, www.v2 never connects, sportsbook SDK internals, session-cookie flags, socket-auth enforcement, money-call server checks, Lootwave sitemap count (58 + 29 unenumerated), PromptForge/Cookbook cross-reference, Kodak import/licensing, KODAK server/.env 9/10 still public.

- **Additional gaps from deep-dive-all-paths.md:** Lootwave sitemap 58 + 29 URLs unenumerated; runehall bundle/CSS unverified Dec 2; ~63 lazy chunks never downloaded; X-D/X-P header purpose unknown; cookie names not resolved; one-vs-two backends; live rates/limits/fees; per-game result mapping.

- **Consolidated gaps (37, from runehall-all-endpoints-consolidated.json):** No public API catalogue / OpenAPI for api.runehall.com or api.rh420.xyz was found. Internal API paths beyond /api/broadcasting/auth, /admin/site-status and /nova/resources/users/ are in the minified bundles (index.dd3e3ba4.js / index.e8fe373b.js) and were not fully enumerated in the Dec 1 sweep – a bundle parse is needed for a complete internal list, and authenticated paths must not be probed without developer authorisation.; thor.rh420.xyz: resolves, no HTTP probe, no bundle/sitemap reference, purpose unknown. No endpoints can be listed for it.; 69.rh420.xyz: resolves, no HTTP probe in the Dec 1 sweep.; Lootwave sitemap has 158 URLs + 29 help URLs; only core routes are listed here. Full list is in ~/workspace/urlscanner-run/results/lootwave.com/scrape.json.; lootwave.com live edge TLS certificate was unverified by handshake (timed out twice); CT shows GoDaddy DV expiring Dec 1 2026. Check the browser padlock before relying on it.; runefair.com is down (522) – verify URLs are listed but do not resolve to a working verifier.; Worker proxy routes (/api/kodakgp/*, /api/runehall/*, /api/rh420/*, /cdn/* on runehall.kodakgp.com) were planned Dec 2 and are NOT yet verified live.; thor.rh420.xyz: no HTTP response on 2026-12-02 plain GET (10s), no endpoint invented; purpose unknown; DNS not asserted from this run (local resolver returned egress-proxy 198.18.200.230).; 69.rh420.xyz: DNS/IP and HTTP status were not recorded in the Dec 1 sweep; only CT first cert 2023-05-24 / expiry 2026-11-25 (72 certs) is verified.; lootwave.com sitemap: deep-dive reports 158 URLs + 29 help-sitemap URLs, but results/lootwave.com/scrape.json lists only 100; the remaining 58 + 29 are not enumerated in this file - see lootwave-deep-dive.md section 6.; lootwave.com live edge TLS cert: unverified by handshake (timed out twice); CT-only GoDaddy DV May 17-Dec 1 2026 is the best public evidence - needs a browser padlock check.; api.lootwave.com / wss.lootwave.com / www.lootwave.com: no CT history queried in the sweeps; cert fields are null for api/wss.; runefair.com: CT history not queried in the sweeps.; No individual API paths beyond / (root) are verified for api.lootwave.com, api.rh420.xyz or api.runehall.com; bundle-referenced paths (/api/broadcasting/auth, /admin/site-status, /nova/resources/users/) belong to the rh420/RuneHall API, not to these sibling hosts, and are not repeated here as sibling endpoints.; Provably-fair hash/result formula (HMAC-SHA256 or otherwise) — 0 hits in the bundle; server-side / verifier-side only. runefair.com was down (522) on Dec 1, so its verifier could not be fetched.; Server-seed generation, rotation schedule, and reveal timing — not in the bundle.; Per-game result mapping (crash multiplier from hash, dice roll from hash, mines tile positions, slots reels, etc.) — not in the client bundle; bets are POSTed to the server and results come back from the server.; Live currency list, live rates, live min/max wager and max pot — server-driven via GET /api/balance and GET api/casino/<game>; bundle fallbacks are stale.; Live deposit/withdrawal limits, fees, confirmation counts, and auto-withdrawal limits — not in the bundle; blog/review figures are third-party and unverified for rh420.; Sports odds source / event feed behind the BetSdk widget — third-party SDK; its internal API is not in the rh420 bundle.; Exact new-client-seed randomString alphabet/length, and the exact X-Currency / active-currency header name in the axios interceptor (snippet was truncated) — unverified.; Whether api.rh420.xyz and api.runehall.com are the same backend or two servers — open question in the deep dive; do not assert either.; This file is a client-bundle + public-blog inventory, not a server codebase. Anything the server computes (fairness formula, game outcomes, balances, rates, limits) is only visible here as the API the client calls and the fields the client displays.; Bundle was reused from ~/workspace/urlscanner-run/rh420-bundle.js (downloaded 2026-12-02, sha256 matches the Dec 1 deep-dive bundle hash 243ad968...). If the live bundle rotates, re-extract.; runefair.com status and sportsbook production host are Dec 1, 2026 findings from the deep dive; re-check live before relying on them.; Provably-fair hash-to-result formula: NOT in the bundle, NOT in the blog, verifier down - unverified, do not guess.; RTP numbers per game: server-side only (POST /api/provider-games/original).; Mines/Keno/Plinko/HiLo payout multiplier tables: server-side (init risks / payouts). Only the shared chances table and the Wheel/Video-Poker/Slots tables are in the bundle.; Baccarat payout multipliers (Player/Banker/Tie): NOT in main bundle.; Blackjack hit/stand/double/split, Baccarat dealing, Duels gameplay, Poker gameplay, Chest Battles flow, Classic Crash: in lazy chunks, not downloaded - not checked.; Crash HTTP bet() payload anomaly (see Crash entry): {risk, wager, guesses} does not match the crash store state; live flow is socket-driven.; Live house-edge / min / max values: bundle defaults only; server init() values are authoritative and were not fetched (would need a logged-in session).; Sportsbook odds/logic: third-party SDK (staging on rh420), not RuneHall logic.; Originals bundle anomaly: Crash store bet() posts {risk, wager, guesses} to api/casino/crash, but the crash store state has no selectedRisk/selected/guesses fields. Live Crash betting is via the Socket.IO round (ws.rh420.xyz/crash); the REST bet() as written is inconsistent with its own store.; Originals bundle anomaly: minesChances and kenoChances are the identical 11-row literal in the bundle. For Keno the table is the correct hypergeometric distribution for 10 draws from 40. For Mines the same literal is reused as a UI chance display; Mines per-step multipliers are server-provided, not from this table.; Originals bundle anomaly: The component following the crash store in the bundle is named LimboBetDetails while using crashStore() — a naming quirk in the shipped bundle, not a logic claim.; Poker hand logic lives on the separate poker server p2.rh420.xyz, which returned HTTP 000 / 0 bytes on 2026-12-02 (12s timeout) – its live status / version could not be verified; do not treat p2.rh420.xyz as confirmed live. Lobby, chip exchange, leaderboard and tourney events are on api.rh420.xyz and are listed here.

- **Open RuneHall Security Tracker fixes (Nov 27, still open Dec 2):** (1) KODAK secrets — critical, 9/10, rotate DATABASE_URL, JWT_SECRET, CLUTCH_API_KEY, delete server/.env from repo and history, fix .gitignore, check DB logs; (2) runehall-aio — high, 8/10, make private, then rotate staging JWTs; (3) Poker — high, confirm version/admin/tunnel, upgrade 7.31 to 7.36 if applicable; (4) Blog — high, confirm WordPress version, update to 7.1.5 if not there; (5) Cloudflare — medium, export api/cdn/blog/p2, confirm proxied vs DNS-only and origin hiding.

- **Open questions for Brandon / developer (unanswered):** who should receive the developer brief and in what format; whether api.rh420 and api.runehall are the same backend; thor + mcp-node purpose; admin/Nova internet reachability; whether he changed his RuneHall password from a clean device (phone thread); Mark Butler hiring decision (do-not-hire-yet, clerk call due Nov 30 unconfirmed).

## 18) Source index — every file used, with byte counts / dates

All files are under ~/workspace unless stated. Byte counts are as read during this build (Dec 2, 2026).

- `~/workspace/your_files/runehall-all-endpoints-consolidated.json` — 258,590 bytes, modified 2026-12-02 17:33 UTC

- `~/workspace/your_files/runehall-promptforge-cookbook-crosscorrelated.json` — 146,223 bytes, modified 2026-12-02 17:34 UTC

- `~/workspace/your_files/runehall-rh420-aio-everything.json` — 610,081 bytes, modified 2026-12-02 17:38 UTC

- `~/workspace/your_files/runehall-rh420-endpoints.json` — 39,441 bytes, modified 2026-12-02 04:59 UTC

- `~/workspace/urlscanner-run/deep-dive.md` — 26,351 bytes, modified 2026-12-01 20:55 UTC

- `~/workspace/urlscanner-run/lootwave-deep-dive.md` — 23,302 bytes, modified 2026-12-01 21:19 UTC

- `~/workspace/urlscanner-run/deep-dive-all-paths.md` — 90,807 bytes, modified 2026-12-02 17:32 UTC

- `~/workspace/urlscanner-run/deep-dive-cdn-stack.md` — 44,174 bytes, modified 2026-12-02 17:33 UTC

- `~/workspace/urlscanner-run/deep-dive-js-bundles.md` — 28,444 bytes, modified 2026-12-02 17:33 UTC

- `~/workspace/urlscanner-run/deep-dive-handles.md` — 10,456 bytes, modified 2026-12-02 17:31 UTC

- `~/workspace/urlscanner-run/tech-cdn-stack-full-scope.md` — 50,774 bytes, modified 2026-12-02 17:30 UTC

- `~/workspace/urlscanner-run/redops-rh420-frontdoor.md` — 25,463 bytes, modified 2026-12-02 15:16 UTC

- `~/workspace/urlscanner-run/redops-api-rh420.md` — 32,904 bytes, modified 2026-12-02 15:16 UTC

- `~/workspace/urlscanner-run/redops-runehall-lootwave.md` — 29,593 bytes, modified 2026-12-02 15:16 UTC

- `~/workspace/urlscanner-run/redops-money-games.md` — 36,730 bytes, modified 2026-12-02 15:16 UTC

- `~/workspace/urlscanner-run/redops-cdn-thirdparty.md` — 32,530 bytes, modified 2026-12-02 15:16 UTC

- `~/workspace/urlscanner-run/redops-worker-proxy.md` — 17,526 bytes, modified 2026-12-02 15:17 UTC

- `~/workspace/urlscanner-run/redops-operator-prompt.md` — 21,386 bytes, modified 2026-12-02 17:25 UTC

- `~/workspace/urlscanner-run/promptforge-inventory.md` — 30,054 bytes, modified 2026-12-02 17:25 UTC

- `~/workspace/urlscanner-run/cookbook-inventory.md` — 5,877 bytes, modified 2026-12-02 17:24 UTC

- `~/workspace/urlscanner-run/rh420-game-logic.json` — 57,554 bytes, modified 2026-12-02 05:00 UTC

- `~/workspace/urlscanner-run/rh420-game-logic-fairness.json` — 39,780 bytes, modified 2026-12-02 05:00 UTC

- `~/workspace/urlscanner-run/rh420-game-logic-originals.json` — 25,831 bytes, modified 2026-12-02 05:00 UTC

- `~/workspace/urlscanner-run/rh420-game-logic-table.json` — 54,043 bytes, modified 2026-12-02 05:01 UTC

- `~/workspace/urlscanner-run/rh420-game-logic.md` — 8,272 bytes, modified 2026-12-02 05:00 UTC

- `~/workspace/urlscanner-run/thor-siblings-endpoints.json` — 57,793 bytes, modified 2026-12-02 04:59 UTC

- `~/MEMORY.md` — 21,229 bytes, modified 2026-12-02 17:34 UTC

- `~/workspace/worker-runehall.js` — 4,257 bytes, modified 2026-12-02 04:55 UTC

- `~/workspace/worker-api-runehall.js` — 1,901 bytes, modified 2026-12-02 17:16 UTC

- `~/workspace/build-aio.py` — 52,895 bytes, modified 2026-12-02 17:38 UTC

- `~/workspace/build-aio-md.py` — 69,837 bytes, modified 2026-12-02 17:39 UTC

**Live verifications cited (not files):** runehall.kodakgp.com routes verified live 2026-12-02 15:15 UTC; api.runehall.kodakgp.com verified live 2026-12-02 17:19 UTC; rh420/api.rh420/lootwave/v2 live checks Dec 2 17:31–17:32 UTC; Cookbook browser deep-pull Dec 2 12:28–12:29 EST; PromptForge public files fetched Dec 2; GitHub sweep Dec 1 (Ashes2Ashley, 30 repos).

**End of AIO.** No exploit code, no payload templates, no secret values in this file. If a claim here cannot be traced to §18, treat it as unverified and ask for the source.
