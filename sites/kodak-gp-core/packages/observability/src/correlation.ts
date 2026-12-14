// Correlation IDs: one ID per story, shared by every log line and event in
// that story (one order, one round, one payout), so the whole story can be
// traced across services.
//
// Uses the platform's built-in cryptographic random UUID. Never hand-rolled
// randomness, and never the basic Math.random call.

/** Make a new correlation ID. */
export function newCorrelationId(): string {
  return crypto.randomUUID();
}

/** Make a new request ID (one per single attempt, for tracing and retries). */
export function newRequestId(): string {
  return crypto.randomUUID();
}

/** Make a new idempotency key for one business action. */
export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}
