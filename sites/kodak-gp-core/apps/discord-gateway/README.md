# Discord gateway

Plain English: a small, careful Discord bot. It answers status questions,
shares the support link, and raises support tickets. That is all it does.

## Allowed commands

- `status` — public status only.
- `support-link` — where to get human help.
- `ticket-create` — raise a support ticket.

## Denied commands

`balance`, `payout`, `credit`, `rain`, `ban`, `tip`, `withdraw`, `deposit`,
`settle`, `refund`, `grant`, `revoke`, `purge`, `unban` — and anything not
on the allowlist. Denied or unknown commands get a safe refusal message.
They are never executed, never passed on to another service, and never
retried.

## Hard rules

- **No money.** The gateway never reads or changes a balance, payout, or
  any other app state. Money lives in kodak-play, behind its own admin
  area with proper login and approval.
- **No plugin loader, no dynamic code loading.** Commands are a fixed list
  in `src/commands.ts`. Nothing can add a command at runtime.
- **No secrets in this package.** The Discord token and any credentials are
  the operator's job and live outside the repo (see
  `deploy/ubuntu/kodak-discord-gateway.service` and
  `docs/runbooks/wzl2-tunnel-setup.md`).

## Running it (non-root)

Run as the dedicated non-root user `kodak` under systemd — never as root.
See `deploy/ubuntu/kodak-discord-gateway.service`. The bot only needs
outbound access to Discord and to the private, authenticated contract
endpoints it is allowed to call; it has no public port of its own.

## Tests

```bash
node --test apps/discord-gateway/src
```

Tests prove denied commands are refused and that no balance function,
plugin loader, or dynamic code loading exists in this package.
