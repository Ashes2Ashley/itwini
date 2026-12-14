# Ubuntu deployment files (host wzl2)

Plain English: these files tell the wzl2 host how to run the Kodak services.
They are templates — copy them onto the host, do not run them from the repo.

## The files

| File | What it is |
| --- | --- |
| `cloudflared.service` | Runs cloudflared, the program that connects wzl2 to Cloudflare so `play.kodakgp.com` can reach the host. The tunnel token is read from a protected file on the host (`/etc/kodak/cloudflared.env`, mode `0600`). No token is in this file. |
| `kodak-play.service` | Runs kodak-play — the only service that owns wallets, the ledger, fairness, and settlement. Runs as the non-root user `kodak`, locked down (`NoNewPrivileges`, `PrivateTmp`, `ProtectSystem`), listens on localhost only, restarts if it stops. Secrets come from `/etc/kodak/play.env` on the host. |
| `kodak-discord-gateway.service` | Runs the Discord bot (status, support links, tickets only — never money). Same non-root, locked-down setup. Its token comes from `/etc/kodak/discord.env` on the host. |

## Before installing

1. Create the `kodak` user on wzl2 if it does not exist: it must be a normal
   (non-root) user with no login shell password shared anywhere.
2. Create `/etc/kodak/` on the host, owned by `kodak`, mode `0700`.
3. Create the protected secret files on the host only (mode `0600`, owned by
   `kodak`): `cloudflared.env`, `play.env`, `discord.env`. Paste each secret
   into its file on the host. **Never paste a secret into the repo, a
   manifest, Discord, or chat.**
4. Follow `docs/runbooks/wzl2-tunnel-setup.md` for the full step-by-step,
   including the tunnel, DNS, firewall, health checks, and rollback.

## What never goes in these files

No tokens, no passwords, no database URLs, no account IDs, no zone IDs.
If a secret is ever found in one of these files, rotate it immediately and
remove it from the repo history.
