# packages/release-manifest

Plain English: this package builds and checks release manifests. A release
manifest is a list that says exactly which code (repository + commit SHA) is
in a release, when it was made, and which health checks prove it works.

## Rules

- Every service entry needs `repository` and a 40-character lowercase hex SHA.
- A zero SHA (`0000…0`, 40 zeros) is **never deployable**. It means "no real
  code was pinned". This is rejected explicitly, even though all zeros match
  the 40-hex shape.
- Empty or missing SHAs are also rejected.
- `schemaVersion` must be `1`, `releaseId` must be letters/digits/`.`
  `_`/`-` only, `createdAt` must be an ISO date-time, and `healthChecks`
  must be a list of URLs.
- No extra fields are allowed, at the top level or inside a service entry.

These rules match `packages/contracts/release-manifest.schema.json` in the
repo. If that schema changes, this package and its tests must change with it.

## Use

```ts
import { buildManifest } from "./src/manifest.ts";
import { validateManifest } from "./src/validate.ts";

const manifest = buildManifest({
  releaseId: "release-2026-11-29-001",
  services: {
    "gp-storefront": { repository: "Ashes2Ashley/kodakgp", sha: "<40-hex-sha>" },
  },
  healthChecks: ["https://kodakgp.com/api/health"],
});
const check = validateManifest(manifest);
if (!check.deployable) throw new Error(check.errors.join("; "));
```

`buildManifest()` only assembles the object. It does not check it.
`validateManifest()` is the gate: deploy only when `deployable` is `true`.

HQ reuses this validator by import — it does not keep its own copy
(see `apps/hq-control-plane/src/manifests.ts`).

## Tests

```bash
node --test packages/release-manifest/src
```
