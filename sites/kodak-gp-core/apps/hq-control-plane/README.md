# kodakhq — HQ control plane

Plain English: HQ is the release/control plane. It checks release manifests,
records who approved a release, produces rollback *plans*, and verifies that
a live service is really running the release it claims to be running.

## What HQ does

- Validate a release manifest (using the shared validator in
  `packages/release-manifest` — HQ does not keep its own copy of the rules).
- Record approval entries: approver, decision (approved/rejected), timestamp,
  and the manifest's release ID.
- Produce a rollback **plan** (previous release ID + steps for a human
  operator). HQ never applies a rollback itself.
- Verify health/release identity against signed metadata endpoints, using a
  caller-supplied fetcher. A mismatch, a missing signature, or an unreachable
  endpoint is a failed check — never a pass.

## What HQ never does

HQ never owns balances, authentication, settlement, game logic, or any
financial change. It has no database, no server, and no write path to any
app. The test suite includes a source-level guard: no HQ source file may
contain a balance/settlement write function.

## Tests

```bash
node --test apps/hq-control-plane/src
```

Health tests use fake fetchers — no live network calls.
