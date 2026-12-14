# Access / service-token policy for private operational endpoints

Plain English: some pages and endpoints are for operators only — the HQ
control plane, admin areas, and internal health/release endpoints. This file
says who gets in, how they get in, and how access is taken away. Nothing in
this file is a password, token, or ID.

## What is protected

- Anything under `/admin` and `/ops` on kodakgp.com and play.kodakgp.com.
- HQ health/release endpoints that are not the public redacted health page.
- Any endpoint that can start, approve, or roll back a release.

The public storefront, public order-status pages, and the public redacted
health page are **not** behind Access — customers must reach them freely.

## Who gets in

- Named operators only (Brandon and the developers he names, one by one).
  There is no shared "team" login.
- Each operator gets their own Cloudflare Access identity (email-based
  one-time code, or their own hardware key where available). No shared
  passwords.
- Service-to-service calls (storefront → play, HQ → play health) do **not**
  use a human login. They use a dedicated Cloudflare service token, one per
  calling service, with the least-privilege scope for that service only.
  A service token must never be reused across services.

## How tokens are issued

1. The operator creates the service token in the Cloudflare dashboard
   (Zero Trust > Access > Service Auth > Service Tokens).
2. The token is stored in the Cloudflare secret store (for Pages/Workers) or
   in a protected file on the wzl2 host (`/etc/kodak/`, mode `0600`, owned
   by the service user) — never in the repo, never in chat, never in a
   manifest, and never in a CI log.
3. The token's name records which service it belongs to and when it was
   created, for example `play-health-from-hq-2026-11-28`. The token value
   itself is never written down anywhere except the secret store.

## Rotation

- Service tokens rotate at least every 90 days, and immediately if one is
  ever pasted, emailed, logged, or suspected leaked.
- Rotation means: create the new token, put it in the secret store, restart
  the affected service, confirm health, then delete the old token. Never
  delete the old token before the new one is proven working.
- When an operator leaves, or a role changes, their Access identity and any
  token they held are removed the same day.

## Revocation and audit

- A token can be revoked in the Cloudflare dashboard in one click. If a
  token is suspected leaked, revoke it first and investigate second.
- Access login events and token use are reviewed weekly by Brandon or the
  named operator. Failed logins, logins at odd hours, and logins from new
  places are followed up, not ignored.

## What never happens

- No Access policy is ever bypassed by a "back door" URL, a shared master
  token, or a wildcard rule.
- No token, password, or secret is ever put in the repo, in a manifest, in
  Discord, or in chat — even temporarily.
