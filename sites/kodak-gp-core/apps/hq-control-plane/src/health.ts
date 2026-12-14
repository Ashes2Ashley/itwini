// apps/hq-control-plane — health and release verification.
//
// Plain English: HQ checks that a live service is really running the release
// it claims to be running. It asks the service's signed metadata endpoint
// ("what release are you, and can you prove it?") and compares the answer
// with the release manifest. If they do not match, health FAILS — it never
// returns a plain "OK" when the release or schema does not match.
//
// No live network calls happen in this file's tests: callers pass in a
// "fetcher" function, and tests pass a fake one. In production the caller
// supplies a real fetcher; this file does not pick a network library.

export type SignedMetadata = {
  releaseId: string;
  schemaVersion: number;
  contractVersion: string;
  /** SHA of the code this service says it is running (40 hex chars). */
  sha: string;
  /** Present when the metadata was signed; absence means "not proven". */
  signature?: string;
};

export type HealthEndpointResult = {
  status: number;
  body: unknown;
};

export type HealthFetcher = (url: string) => Promise<HealthEndpointResult>;

export type HealthCheck = {
  ok: boolean;
  releaseId: string | null;
  errors: string[];
};

export type ExpectedRelease = {
  releaseId: string;
  schemaVersion: number;
  contractVersion: string;
  sha: string;
};

function isSignedMetadata(value: unknown): value is SignedMetadata {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v["releaseId"] === "string" &&
    typeof v["schemaVersion"] === "number" &&
    typeof v["contractVersion"] === "string" &&
    typeof v["sha"] === "string"
  );
}

/**
 * Fetch one metadata endpoint and check it against the expected release.
 * Fails closed: any fetch failure, bad shape, missing signature, or any
 * mismatch is a failed health check, never a pass.
 */
export async function verifyRelease(
  fetcher: HealthFetcher,
  url: string,
  expected: ExpectedRelease,
): Promise<HealthCheck> {
  let result: HealthEndpointResult;
  try {
    result = await fetcher(url);
  } catch (error) {
    return {
      errors: [`could not reach ${url}: ${error instanceof Error ? error.message : "unknown error"}`],
      ok: false,
      releaseId: null,
    };
  }
  if (result.status !== 200) {
    return { errors: [`${url} returned HTTP ${result.status}, expected 200`], ok: false, releaseId: null };
  }
  if (!isSignedMetadata(result.body)) {
    return { errors: [`${url} returned metadata in an unexpected shape`], ok: false, releaseId: null };
  }
  const metadata = result.body;
  const errors: string[] = [];
  if (metadata.signature === undefined || metadata.signature.length === 0) {
    errors.push("metadata is not signed — unproven release identity");
  }
  if (metadata.releaseId !== expected.releaseId) {
    errors.push(`releaseId mismatch: got ${metadata.releaseId}, expected ${expected.releaseId}`);
  }
  if (metadata.schemaVersion !== expected.schemaVersion) {
    errors.push(`schemaVersion mismatch: got ${metadata.schemaVersion}, expected ${expected.schemaVersion}`);
  }
  if (metadata.contractVersion !== expected.contractVersion) {
    errors.push(`contractVersion mismatch: got ${metadata.contractVersion}, expected ${expected.contractVersion}`);
  }
  if (metadata.sha !== expected.sha) {
    errors.push("sha mismatch: the running code does not match the manifest");
  }
  return { errors, ok: errors.length === 0, releaseId: metadata.releaseId };
}

/** Check every health URL in a manifest-style list; all must pass. */
export async function verifyAllHealth(
  fetcher: HealthFetcher,
  checks: { url: string; expected: ExpectedRelease }[],
): Promise<HealthCheck[]> {
  const results: HealthCheck[] = [];
  for (const check of checks) {
    results.push(await verifyRelease(fetcher, check.url, check.expected));
  }
  return results;
}
