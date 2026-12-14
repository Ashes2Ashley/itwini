// Shared observability helpers for every Kodak service.
//
// - redact / redactToJson: remove secrets and private details from logs.
// - newCorrelationId / newRequestId / newIdempotencyKey: tracing IDs.
// See docs/architecture/ADR-004-redaction-secrets.md.

export { redact, redactToJson, REDACTED } from "./redact.ts";
export { newCorrelationId, newRequestId, newIdempotencyKey } from "./correlation.ts";
