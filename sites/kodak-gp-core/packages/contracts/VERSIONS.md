# Contract version registry

Plain-English version: every message format the services speak has a version
number. Old and new versions can live side by side, so a release never breaks
a service that has not been updated yet. The version is written in the message
itself (`contractVersion`) and in the schema file's `$id`.

## Current versions

| Contract | Version | `$id` | Status |
| --- | --- | --- | --- |
| Request envelope | v1 | `https://kodakgp.com/schemas/v1/envelope.schema.json` | Current |
| CreateOrderIntent | v1 | `https://kodakgp.com/schemas/v1/create-order-intent.schema.json` | Current |
| RecordPaymentObservation | v1 | `https://kodakgp.com/schemas/v1/record-payment-observation.schema.json` | Current |
| GetOrderStatus | v1 | `https://kodakgp.com/schemas/v1/get-order-status.schema.json` | Current |
| RequestPayout | v1 | `https://kodakgp.com/schemas/v1/request-payout.schema.json` | Current |
| Release/fulfill | v1 | `https://kodakgp.com/schemas/v1/release-fulfill.schema.json` | Current |
| Release manifest | schemaVersion 1 | `https://kodakgp.com/schemas/release-manifest.schema.json` | Current (see `packages/contracts/release-manifest.schema.json` in the repo) |

## Compatibility rules

1. **Never break v1 while a v1 client exists.** A change that makes an old,
   valid v1 message fail is a breaking change and is not allowed under v1.
   Examples of breaking changes: removing a required field, renaming a field,
   narrowing an allowed value, or changing what a field means.
2. **New version = new `$id`.** A breaking change gets a new version
   (v2, v3, …) and a new `$id` containing that version (for example
   `https://kodakgp.com/schemas/v2/create-order-intent.schema.json`).
   The old schema file stays in place, unchanged, until every client has
   moved off it.
3. **Additive changes stay in the same version.** Adding an *optional* field,
   or widening an allowed value list, does not break old messages, so it may
   be added to v1 — but only with a test proving old v1 messages still pass.
4. **Receivers reject unknown versions.** If `contractVersion` is not a
   version the receiver knows, the call is rejected. It is never guessed at
   or silently treated as v1.
5. **A version is retired only when no client uses it.** Retirement needs:
   proof from logs that no v1 calls arrived in the last 30 days, a note in
   this file, and a release-manifest entry recording the retirement.
6. **The envelope never changes silently.** The envelope is shared by every
   contract, so any envelope change needs a new envelope version and a
   matching new version of every contract that carries it.
7. **Money fields never change meaning.** Amounts are always whole numbers in
   the smallest currency unit (`quotedPriceMinorUnits`, `amountMinorUnits`).
   A version must never switch an amount to decimals or a different unit.
