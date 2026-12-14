// packages/release-manifest — validate a release manifest.
//
// Enforces the rules in packages/contracts/release-manifest.schema.json:
// schemaVersion, releaseId, createdAt, services, healthChecks are required;
// every service entry needs repository + a 40-hex SHA; no extra fields.
// On top of the schema it adds the hard rule the schema alone cannot express:
// a zero SHA (all 0s) is NEVER deployable, and neither is an empty or
// missing SHA. This validator is the single place that rule lives; HQ reuses
// it by import instead of copying it (see apps/hq-control-plane/src/manifests.ts).

import { isZeroSha, type ReleaseManifest } from "./manifest.ts";

export type ManifestValidation = {
  valid: boolean;
  deployable: boolean;
  errors: string[];
};

const SHA_PATTERN = /^[0-9a-f]{40}$/;
const RELEASE_ID_PATTERN = /^[A-Za-z0-9._-]+$/;
const ISO_DATE_TIME =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

const TOP_LEVEL_FIELDS = new Set([
  "schemaVersion",
  "releaseId",
  "createdAt",
  "services",
  "healthChecks",
  "rollbackManifest",
]);
const SERVICE_FIELDS = new Set(["repository", "sha", "branch", "buildId"]);

/**
 * Validate a manifest. `deployable` is true only when `valid` is true.
 * A zero-SHA, empty-SHA or missing-SHA manifest is invalid and not deployable.
 */
export function validateManifest(value: unknown): ManifestValidation {
  const errors: string[] = [];
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { deployable: false, errors: ["manifest: must be an object"], valid: false };
  }
  const manifest = value as Record<string, unknown>;

  for (const field of Object.keys(manifest)) {
    if (!TOP_LEVEL_FIELDS.has(field)) {
      errors.push(`manifest.${field}: extra field not allowed`);
    }
  }

  if (manifest["schemaVersion"] !== 1) {
    errors.push("manifest.schemaVersion: must be the integer 1");
  }
  if (typeof manifest["releaseId"] !== "string" || !RELEASE_ID_PATTERN.test(manifest["releaseId"])) {
    errors.push("manifest.releaseId: must be a non-empty string of letters, digits, '.', '_' or '-'");
  }
  if (
    typeof manifest["createdAt"] !== "string" ||
    !ISO_DATE_TIME.test(manifest["createdAt"]) ||
    Number.isNaN(Date.parse(manifest["createdAt"]))
  ) {
    errors.push("manifest.createdAt: must be a valid ISO date-time");
  }

  if (
    typeof manifest["services"] !== "object" ||
    manifest["services"] === null ||
    Array.isArray(manifest["services"])
  ) {
    errors.push("manifest.services: must be an object with at least one service");
  } else {
    const services = manifest["services"] as Record<string, unknown>;
    if (Object.keys(services).length < 1) {
      errors.push("manifest.services: must name at least one service");
    }
    for (const [name, entry] of Object.entries(services)) {
      const path = `manifest.services.${name}`;
      if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
        errors.push(`${path}: must be an object`);
        continue;
      }
      const service = entry as Record<string, unknown>;
      for (const field of Object.keys(service)) {
        if (!SERVICE_FIELDS.has(field)) {
          errors.push(`${path}.${field}: extra field not allowed`);
        }
      }
      if (typeof service["repository"] !== "string" || service["repository"].length === 0) {
        errors.push(`${path}.repository: missing or empty — every service needs a repository`);
      }
      // Missing, empty, wrong-shaped, and zero SHAs are all rejected.
      // The zero-SHA check is explicit because "0000…0" matches the
      // 40-hex pattern yet means "no real code was pinned".
      if (typeof service["sha"] !== "string" || service["sha"].length === 0) {
        errors.push(`${path}.sha: missing or empty — a manifest without a SHA is never deployable`);
      } else if (isZeroSha(service["sha"])) {
        errors.push(`${path}.sha: zero SHA — a zero-SHA manifest is never deployable`);
      } else if (!SHA_PATTERN.test(service["sha"])) {
        errors.push(`${path}.sha: must be exactly 40 lowercase hex characters`);
      }
    }
  }

  if (!Array.isArray(manifest["healthChecks"])) {
    errors.push("manifest.healthChecks: must be an array of URLs");
  } else {
    manifest["healthChecks"].forEach((check, index) => {
      if (typeof check !== "string") {
        errors.push(`manifest.healthChecks[${index}]: must be a string URL`);
        return;
      }
      try {
        new URL(check);
      } catch {
        errors.push(`manifest.healthChecks[${index}]: not a valid URL`);
      }
    });
  }

  if (
    manifest["rollbackManifest"] !== null &&
    manifest["rollbackManifest"] !== undefined &&
    typeof manifest["rollbackManifest"] !== "string"
  ) {
    errors.push("manifest.rollbackManifest: must be a string or null");
  }

  const valid = errors.length === 0;
  return { deployable: valid, errors, valid };
}

/** Type guard: returns the manifest when valid, otherwise null. */
export function asValidManifest(value: unknown): ReleaseManifest | null {
  return validateManifest(value).valid ? (value as ReleaseManifest) : null;
}
