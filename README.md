# Brandon — All Sites (Private)

Private archive of Brandon's sites, Workers, docs, inventories and packets, curated 2026-12-09.
Treat like keys: endpoint/estate inventories inside are internal only. Keep this repo private.

## Contents
- `sites/runehall.kodakgp.com/` — current gated RuneHall build (player view + admin view in one page), tests, README
- `sites/whales-club/` — Whales Club / Agents Kodak GP page and deploy files
- `sites/kodak-gp-core/` — Kodak GP core build
- `sites/runehall-aio-premium.html`, `sites/runehall-games-preview.html` — earlier RuneHall site builds
- `sites/runehall-kodakgp-repo-staged/` — previously staged runehall-kodakgp repo files
- `sites/runehall-public-frontend-extract/` — public RuneHall frontend extract (root HTML, main CSS, login/cashier/account/transactions/vault chunks)
- `workers/` — gate Worker v3, api relay + hardened relay, whales gate, trackers, defense checker, deploy script
- `docs/` — security reports, goal notes, deploy manifest
- `inventories/` — consolidated estate/endpoint/TXT inventories (usernames removed versions)
- `packets/` — developer packet, isolated staging spec, developer warning cover

## Excluded on purpose
Secrets/passphrases/webhook/admin passwords/tokens/cookies/.env, player data and username dumps,
personal vetting dossiers, phone logs, memory/profile/photos, offensive pasted tooling/evidence,
binary files (images/PDFs/zips), and files over the snapshot limit. Secret scan run before push:
no webhook/JWT/AWS/GitHub/OpenAI/private-key/cookie hits; password-pattern hits were test fixtures only.

## Size
181 files including this README and MANIFEST.json, about 3.8 MiB before README/manifest.
