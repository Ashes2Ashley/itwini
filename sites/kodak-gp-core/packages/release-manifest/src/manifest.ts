// packages/release-manifest — build a release manifest object.
//
// Plain English: a release manifest is a signed list that says exactly which
// code (by repository + commit SHA) is in a release, when it was made, and
// which health checks prove it works. Nothing is deployed unless its manifest
// passes validation. A manifest with a zero SHA (all 0s) is NEVER deployable:
// a zero SHA means "no real code was pinned", so it is rejected here, in
// validate.ts, and again in HQ before any deployment step.

export type ManifestService = {
  repository: string;
  sha: string;
  branch?: string;
  buildId?: string;
};

export type ReleaseManifest = {
  schemaVersion: 1;
  releaseId: string;
  createdAt: string;
  services: Record<string, ManifestService>;
  healthChecks: string[];
  rollbackManifest: string | null;
};

export type ManifestInput = {
  releaseId: string;
  services: Record<string, ManifestService>;
  healthChecks: string[];
  createdAt?: string;
  rollbackManifest?: string | null;
};

export const ZERO_SHA = "0000000000000000000000000000000000000000";

/** True only for the all-zero SHA. A zero SHA is never a real commit. */
export function isZeroSha(sha: string): boolean {
  return sha === ZERO_SHA;
}

/**
 * Build a manifest object from plain inputs. This only assembles the object;
 * it does not check it. Call validateManifest() (validate.ts) before using
 * it for anything, and never deploy a manifest that fails validation.
 */
export function buildManifest(input: ManifestInput): ReleaseManifest {
  const services: Record<string, ManifestService> = {};
  for (const [name, service] of Object.entries(input.services)) {
    const entry: ManifestService = {
      repository: service.repository,
      sha: service.sha,
    };
    if (service.branch !== undefined) entry.branch = service.branch;
    if (service.buildId !== undefined) entry.buildId = service.buildId;
    services[name] = entry;
  }
  return {
    createdAt: input.createdAt ?? new Date().toISOString(),
    healthChecks: [...input.healthChecks],
    releaseId: input.releaseId,
    rollbackManifest: input.rollbackManifest ?? null,
    schemaVersion: 1,
    services,
  };
}
