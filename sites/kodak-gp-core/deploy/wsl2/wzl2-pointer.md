# WSL2 — see the wzl2 tunnel runbook

This host (Windows WSL2, Ubuntu 22.04/24.04) is an operator/deployment
environment, not the production host and not the data store. The production
tunnel endpoint is the Ubuntu host **wzl2**.

For the full setup — installing cloudflared, creating the named tunnel, DNS
for `play.kodakgp.com`, the systemd units, firewall rules, health checks,
and rollback — follow:

**`docs/runbooks/wzl2-tunnel-setup.md`**

Run the same release-manifest and preflight checks in WSL2 as on wzl2.
Production data stays in the configured database, and backups stay in
protected Cloudflare R2 or another operator-controlled backup target.

Do not paste secrets into shell history, the repo, a manifest, Discord,
or chat. Secrets live in protected files on the host (`/etc/kodak/`,
mode `0600`) or in the Cloudflare secret store.

Note: the existing `deploy/wsl2/README.md` in the repo was **not** rewritten
by this workstream. This file only points at the runbook.
