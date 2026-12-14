// Redaction: removes secrets and private details from log data before
// anything is written or shown. Plain-English rule: if a value could let
// someone pretend to be the service or the customer, it never reaches a log.
//
// Sensitive keys are matched case-insensitively, and also when the key ends
// with one of them (for example "clientSecret" or "api_key").

export const REDACTED = "[redacted]";

const SENSITIVE_KEYS = [
  "token",
  "secret",
  "password",
  "apikey",
  "api_key",
  "seed",
  "card",
  "privatekey",
  "authorization",
  "cookie",
  "webhook",
];

function isSensitiveKey(key: string): boolean {
  const lower = key.toLowerCase().replace(/[_-]/g, "");
  return SENSITIVE_KEYS.some((sensitive) => lower.endsWith(sensitive));
}

function redactValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      out[key] = isSensitiveKey(key) ? REDACTED : redactValue(entry);
    }
    return out;
  }
  return value;
}

/** Return a copy of `value` with every sensitive field replaced. The input is never changed. */
export function redact(value: unknown): unknown {
  return redactValue(value);
}

/** Turn a log record into a safe JSON string with secrets removed. */
export function redactToJson(value: unknown): string {
  return JSON.stringify(redact(value));
}
