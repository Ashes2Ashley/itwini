# ADR-003 — How services talk to each other: versions, envelopes, and do-it-once

Status: Proposed (needs Brandon + developer sign-off before any integration code)
Date: 2026-11-28
Source: Kodak AIO Architecture Safe Consolidation Decision, 2026-11-28

## Why this exists

The storefront, the play runtime, and the control plane are separate programs.
They talk over the network, and networks are unreliable: requests get retried,
arrive twice, or arrive late. Without strict rules, a retried payout could pay
twice. These rules stop that.

## The envelope: every request carries these fields

Every request between services must include:

| Field | What it is |
|---|---|
| Service identity | Which service is calling, by name (for example `gp-storefront`). Each service has its own credential — no shared master key. |
| Request ID | A unique ID for this one attempt. Used for tracing and for asking "did this request already happen?" |
| Idempotency key | A unique key for the business action (the order, the payout). A retry reuses the same key, and the receiver must return the first result instead of doing the work twice. |
| Timestamp | When the request was sent. Receivers reject requests that are too old or too far in the future (replay protection). |
| Contract version | Which version of the contract this request follows (for example `v1`). |
| Least-privilege scope | The smallest permission needed for this one call (for example "create order intent only"). A token that can do everything is never issued. |

No shared login cookies between services. No long-lived broad tokens.
Storefront secrets and play secrets are different secrets, rotated separately.

## Contract versions

- Contracts are versioned (`v1`, `v2`, …) and the version is part of every
  request and every release manifest.
- A new version must not silently change what an old version meant. Old
  versions keep working until they are formally retired, with a date announced
  in advance.
- The control plane checks that the storefront and the play runtime agree on
  the contract version before a release goes live. A mismatch fails the
  health check — it does not just log a warning.

## Idempotency rules

- The receiver stores the idempotency key with the result of the first
  successful call. A repeat call with the same key returns the stored result
  and does nothing new.
- Keys are unique per business action, not per retry. The caller generates
  the key once and reuses it on every retry of that action.
- Keys are kept long enough to cover the longest realistic retry window
  (at least 24 hours for money actions; the exact retention is set when the
  ledger is built in Phase 3 and written down here).
- A different action must never reuse a key. Reusing a key for a new payout
  would silently return the old payout's result instead of paying.

## Replay windows

- A request is accepted only if its timestamp is within the allowed window
  (a small number of minutes each side of "now" — the exact window is set
  when the services are built and recorded here).
- Requests outside the window are rejected, even if they are otherwise valid.
  This stops an old captured request being replayed later.
- Webhooks from outside providers follow the same rule, plus the provider's
  own signature check (see the audit doc's webhook/API gate).

## The narrow storefront-to-play contracts

Only these calls exist between the storefront and the play runtime:

- `CreateOrderIntent` — takes a catalog item, a quoted price, a customer
  reference, and an idempotency key; returns an order ID and an expiry time.
  It does not credit a wallet.
- `RecordPaymentObservation` — takes a verified provider observation, not a
  raw claim from the customer's browser. The play runtime (or an approved
  payment checker) decides whether value is settled.
- `GetOrderStatus` — returns the order state with secrets and private details
  removed, safe to show the customer.
- `RequestPayout` — creates a play-owned payout request. The storefront never
  sends funds itself.
- `Release` / fulfill — only the play runtime's settlement can complete a GP
  or game-value transfer, exactly once, with an audit event.

## What is not allowed

- The storefront importing play database code, or reading play tables.
- A service calling an undocumented route on another service.
- A callback that changes money without an idempotency key and a named actor.
