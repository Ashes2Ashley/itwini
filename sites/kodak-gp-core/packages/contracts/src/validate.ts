// packages/contracts — a tiny dependency-free validator for a small part of
// JSON Schema (draft 2020-12). It covers only what our contract schemas use:
// required, type, pattern, enum, additionalProperties: false, minimum,
// minLength, minProperties, format (date-time and uri), properties, items.
// It is a checker, not a full JSON Schema engine. Keep it small on purpose:
// if a schema needs a feature this file does not support, add a test first.
//
// Plain-English summary: given a message and a schema, say whether the
// message fits the shape the schema describes, and list what is wrong.

export type ValidationResult = {
  valid: boolean;
  errors: string[];
};

export type SchemaObject = {
  [key: string]: unknown;
};

const ISO_DATE_TIME =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function typeMatches(value: unknown, type: string): boolean {
  switch (type) {
    case "string":
      return typeof value === "string";
    case "integer":
      return typeof value === "number" && Number.isInteger(value);
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "boolean":
      return typeof value === "boolean";
    case "null":
      return value === null;
    case "array":
      return Array.isArray(value);
    case "object":
      return isPlainObject(value);
    default:
      return false;
  }
}

function typeName(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number" && Number.isInteger(value)) return "integer";
  return typeof value;
}

/** Check one value against one schema object. `path` names the field in errors. */
export function validateAgainstSchema(
  value: unknown,
  schema: SchemaObject,
  path = "$",
): ValidationResult {
  const errors: string[] = [];

  const types = schema["type"];
  if (typeof types === "string") {
    if (!typeMatches(value, types)) {
      errors.push(`${path}: expected type ${types}, got ${typeName(value)}`);
      return { valid: false, errors };
    }
  } else if (Array.isArray(types)) {
    const ok = types.some(
      (t) => typeof t === "string" && typeMatches(value, t),
    );
    if (!ok) {
      errors.push(
        `${path}: expected one of types ${types.join(", ")}, got ${typeName(value)}`,
      );
      return { valid: false, errors };
    }
  }

  if (typeof value === "string") {
    if (typeof schema["minLength"] === "number" && value.length < schema["minLength"]) {
      errors.push(`${path}: too short (minimum length ${String(schema["minLength"])})`);
    }
    if (typeof schema["pattern"] === "string") {
      let re: RegExp;
      try {
        re = new RegExp(schema["pattern"]);
      } catch {
        errors.push(`${path}: schema has an invalid pattern`);
        return { valid: false, errors };
      }
      if (!re.test(value)) {
        errors.push(`${path}: does not match required pattern ${schema["pattern"]}`);
      }
    }
    if (schema["format"] === "date-time") {
      if (!ISO_DATE_TIME.test(value) || Number.isNaN(Date.parse(value))) {
        errors.push(`${path}: not a valid ISO date-time`);
      }
    }
    if (schema["format"] === "uri") {
      try {
        new URL(value);
      } catch {
        errors.push(`${path}: not a valid URI`);
      }
    }
  }

  if (typeof value === "number") {
    if (typeof schema["minimum"] === "number" && value < schema["minimum"]) {
      errors.push(`${path}: ${value} is below minimum ${String(schema["minimum"])}`);
    }
    if (typeof schema["maximum"] === "number" && value > schema["maximum"]) {
      errors.push(`${path}: ${value} is above maximum ${String(schema["maximum"])}`);
    }
  }

  if (Array.isArray(schema["enum"])) {
    const allowed = schema["enum"] as unknown[];
    if (!allowed.some((item) => JSON.stringify(item) === JSON.stringify(value))) {
      errors.push(`${path}: value is not one of the allowed values`);
    }
  }

  if (Array.isArray(value)) {
    if (typeof schema["minItems"] === "number" && value.length < schema["minItems"]) {
      errors.push(`${path}: too few items (minimum ${String(schema["minItems"])})`);
    }
    if (isPlainObject(schema["items"])) {
      value.forEach((item, index) => {
        const sub = validateAgainstSchema(item, schema["items"] as SchemaObject, `${path}[${index}]`);
        errors.push(...sub.errors);
      });
    }
  }

  if (isPlainObject(value)) {
    if (Array.isArray(schema["required"])) {
      for (const field of schema["required"]) {
        if (typeof field === "string" && !(field in value)) {
          errors.push(`${path}.${field}: missing required field`);
        }
      }
    }
    if (
      typeof schema["minProperties"] === "number" &&
      Object.keys(value).length < schema["minProperties"]
    ) {
      errors.push(`${path}: too few properties (minimum ${String(schema["minProperties"])})`);
    }
    const properties = isPlainObject(schema["properties"])
      ? (schema["properties"] as Record<string, SchemaObject>)
      : {};
    for (const [field, fieldSchema] of Object.entries(properties)) {
      if (field in value) {
        const sub = validateAgainstSchema(value[field], fieldSchema, `${path}.${field}`);
        errors.push(...sub.errors);
      }
    }
    if (schema["additionalProperties"] === false) {
      for (const field of Object.keys(value)) {
        if (!(field in properties)) {
          errors.push(`${path}.${field}: extra field not allowed`);
        }
      }
    } else if (isPlainObject(schema["additionalProperties"])) {
      const extraSchema = schema["additionalProperties"] as SchemaObject;
      for (const field of Object.keys(value)) {
        if (!(field in properties)) {
          const sub = validateAgainstSchema(value[field], extraSchema, `${path}.${field}`);
          errors.push(...sub.errors);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/** The replay window, in seconds. A call older than this is rejected, so an
 *  old captured call cannot be sent again later. Default: 5 minutes. */
export const REPLAY_WINDOW_SECONDS = 300;

/**
 * Is this timestamp inside the replay window around `now`?
 * Accepts up to 60 seconds in the future (small clock differences between
 * services) and up to REPLAY_WINDOW_SECONDS in the past.
 */
export function isWithinReplayWindow(
  timestamp: string,
  now: Date = new Date(),
  windowSeconds: number = REPLAY_WINDOW_SECONDS,
): boolean {
  if (!ISO_DATE_TIME.test(timestamp)) return false;
  const sent = Date.parse(timestamp);
  if (Number.isNaN(sent)) return false;
  const ageSeconds = (now.getTime() - sent) / 1000;
  return ageSeconds >= -60 && ageSeconds <= windowSeconds;
}

// The envelope shape, written out here so validateEnvelope() does not need
// to read a file. It must match packages/contracts/src/envelope.schema.json
// exactly — the test checks that the two agree field by field.
export const ENVELOPE_SCHEMA: SchemaObject = {
  additionalProperties: false,
  properties: {
    contractVersion: { enum: ["v1"], type: "string" },
    idempotencyKey: { minLength: 8, type: "string" },
    requestId: {
      pattern:
        "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$",
      type: "string",
    },
    scope: { pattern: "^[a-z][a-z0-9:_-]*$", type: "string" },
    serviceIdentity: { minLength: 1, type: "string" },
    timestamp: { format: "date-time", type: "string" },
  },
  required: [
    "serviceIdentity",
    "requestId",
    "idempotencyKey",
    "timestamp",
    "contractVersion",
    "scope",
  ],
  type: "object",
};

/**
 * Validate a request envelope: shape first, then the replay window.
 * A message that fails either check must be rejected, never processed.
 */
export function validateEnvelope(
  envelope: unknown,
  now: Date = new Date(),
  windowSeconds: number = REPLAY_WINDOW_SECONDS,
): ValidationResult {
  const shape = validateAgainstSchema(envelope, ENVELOPE_SCHEMA);
  if (!shape.valid) return shape;
  const typed = envelope as Record<string, unknown>;
  if (!isWithinReplayWindow(String(typed["timestamp"]), now, windowSeconds)) {
    return {
      valid: false,
      errors: ["$.timestamp: outside the replay window"],
    };
  }
  return { valid: true, errors: [] };
}
