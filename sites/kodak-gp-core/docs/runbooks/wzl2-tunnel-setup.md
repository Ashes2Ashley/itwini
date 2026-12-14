# Runbook: setting up the wzl2 tunnel (play.kodakgp.com)

Plain English: this is the step-by-step for getting the Kodak play service
on the Ubuntu host **wzl2** reachable at `play.kodakgp.com` through a
Cloudflare Tunnel — without ever exposing the play service, its database,
or any secret to the public internet.

**Golden rule, repeated at every step: paste every secret into the protected
file on the host, never into the repo, a manifest, Discord, or chat.**
If a secret is ever pasted in the wrong place, stop, rotate it, and start
that step again.

## What you need before you start

- Access to the wzl2 host (SSH) and to the Cloudflare dashboard.
- A signed release manifest for the play code you are about to run, with
  real SHAs (a zero-SHA manifest is never deployable — check it with
  `packages/release-manifest` first).
- The storefront already serving on Cloudflare Pages at kodakgp.com.

## 1. Prepare wzl2

1. Log in to wzl2 over SSH.
2. Update the system: `sudo apt update && sudo apt upgrade -y`
3. Install Node 24, Git, and cloudflared from their official sources
   (Node: NodeSource or the official tarball; cloudflared: the Cloudflare
   package repo). Check versions: `node --version` should show v24.x,
   `cloudflared --version` should print a version.
4. Create the service user (non-root — nothing here ever runs as root):
   `sudo useradd --system --home-dir /opt/kodak --shell /usr/sbin/nologin kodak`
5. Create the protected secrets folder:
   `sudo mkdir -p /etc/kodak && sudo chown kodak:kodak /etc/kodak && sudo chmod 0700 /etc/kodak`

## 2. Create the named tunnel

1. On wzl2, log in to Cloudflare (this opens a browser link — do it from a
   machine with a browser, or use `cloudflared tunnel login` and follow the
   link it prints): `cloudflared tunnel login`
2. Create the tunnel with a clear name:
   `cloudflared tunnel create kodak-play-wzl2`
3. Cloudflare prints a tunnel ID and saves a credentials file on the host.
   **Do not copy that credentials file into the repo or share it.** It stays
   on wzl2.
4. Route the tunnel to the play service (which will listen on localhost
   port 3001 — see step 4):
   `cloudflared tunnel route dns kodak-play-wzl2 play.kodakgp.com`
   This creates the DNS record for `play.kodakgp.com` pointing at the
   tunnel. Do not create a public DNS record pointing at wzl2's IP address
   — the host's real IP must stay hidden.

## 3. Put the tunnel token in the protected file

1. In the Cloudflare dashboard, find the tunnel and copy its token.
2. On wzl2 only, create `/etc/kodak/cloudflared.env` (owned by `kodak`,
   mode `0600`):
   `sudo -u kodak nano /etc/kodak/cloudflared.env`
   Paste exactly one line:
   `TUNNEL_TOKEN=<paste the token here, on the host only>`
   Save, then check: `sudo ls -l /etc/kodak/cloudflared.env` must show
   `-rw-------` (0600). If it shows anything looser, fix it:
   `sudo chmod 0600 /etc/kodak/cloudflared.env`
3. Never paste that token anywhere else. Not in a file in the repo, not in
   a chat message, not in a screenshot.

## 4. Install the play service and the Discord gateway

1. Copy the service files from the repo onto the host (do not edit them on
   the host to add secrets — they contain none):
   `sudo cp deploy/ubuntu/cloudflared.service /etc/systemd/system/`
   `sudo cp deploy/ubuntu/kodak-play.service /etc/systemd/system/`
   `sudo cp deploy/ubuntu/kodak-discord-gateway.service /etc/systemd/system/`
2. Put the play code at `/opt/kodak/play-runtime` and the gateway code at
   `/opt/kodak/discord-gateway`, both owned by `kodak`, checked out at the
   exact SHA from the release manifest.
3. Create the other protected secret files on the host only, mode `0600`,
   owned by `kodak`: `/etc/kodak/play.env` (database URL, signing keys) and
   `/etc/kodak/discord.env` (Discord token). Paste each secret into its
   file on the host, never into the repo or chat.

## 5. Enable the services

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now cloudflared.service
sudo systemctl enable --now kodak-play.service
sudo systemctl enable --now kodak-discord-gateway.service
```

Check each one:

```bash
sudo systemctl status cloudflared.service kodak-play.service kodak-discord-gateway.service
```

Every service should say `active (running)`. If one does not, read its
logs (`sudo journalctl -u <name> -n 100`) and fix the cause — do not work
around it by running anything as root or by disabling the protections in
the service file.

## 6. Firewall — only SSH + tunnel traffic out

On wzl2, allow only what is needed:

- **Inbound:** SSH (port 22) from your admin addresses only. Nothing else
  inbound — no public play port, no database port, no game-engine port.
- **Outbound:** the tunnel connection to Cloudflare, package updates, and
  the backup destination. Nothing else.

Example with `ufw` (adjust the admin address to your own):

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow from <YOUR-ADMIN-IP> to any port 22
sudo ufw enable
```

Check with `sudo ufw status`. If a service needs another port later, add it
deliberately, with a reason written down — never open a wide range.

## 7. Verify health

1. On wzl2: `curl http://127.0.0.1:3001/api/health` — play must answer
   locally with its release ID and contract version.
2. From the public internet: `curl https://play.kodakgp.com/api/health`
   — the same release ID and contract version must come back, and nothing
   else (no stack traces, no internal details).
3. Also check `https://kodakgp.com/api/health`.
4. In HQ, verify the release: the live release ID, schema version,
   contract version, and SHA must match the release manifest exactly.
   Any mismatch is a failed health check — stop and investigate.
5. Run the smoke tests from the release gates (ledger, fairness, payout,
   and reconciliation, with sandbox balances only) before opening traffic.

## 8. Rolling back

If health fails or anything looks wrong, follow
`docs/runbooks/rollback.md`. In short: stop new traffic (kill switch),
redeploy the previous manifest as a matched set, re-run the smoke tests,
and only then re-open traffic gradually. Never restore a financial
database casually, and never use a destructive reset as a rollback step.

## If something goes wrong

- Tunnel error / `play.kodakgp.com` unreachable: check
  `sudo systemctl status cloudflared` and
  `sudo journalctl -u cloudflared -n 100`. A common cause is a wrong or
  expired token in `/etc/kodak/cloudflared.env` — re-paste it on the host
  and restart the service.
- Play not answering locally: check `sudo systemctl status kodak-play`
  and its logs; check `/etc/kodak/play.env` exists, is mode `0600`, and
  has the values play needs.
- Health mismatch: do not "fix" it by editing the manifest to match the
  live service. The manifest is the truth — redeploy the code the manifest
  names.
