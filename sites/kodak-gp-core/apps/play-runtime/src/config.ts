// apps/play-runtime/src/config.ts
//
// Feature flags for the play runtime. Everything money-moving ships OFF.
//
// Plain-English idea: these switches decide what the runtime is allowed to
// do at all. They all start in the SAFE position: payouts off, sandbox on.
// Turning any of them toward live money is not a code change to make
// quietly — it requires the release gates in docs/release/RELEASE-GATES.md
// PLUS legal/compliance approval, a tested rollback, and staging proof.
// Nothing in this file reads secrets or environment variables.

export type PlayRuntimeConfig = {
  /** When false, no payout can be requested at all. Default: false (off). */
  readonly payoutsEnabled: boolean;
  /**
   * The global kill switch. When true, no new payout can be requested and
   * no approved payout can execute — even if payoutsEnabled is true.
   * Default: false (switch not pulled).
   */
  readonly killSwitch: boolean;
  /**
   * When true, the payout executor only LOGS what it would send and never
   * moves funds. Default: true (sandbox). Live execution must never be
   * switched on without the release gates + legal/compliance approval.
   */
  readonly sandboxMode: boolean;
  /** When true, every payout needs a named human approver before execution. Default: true. */
  readonly requireApprovalForPayouts: boolean;
};

/** Safe defaults: everything money-moving off, sandbox on. */
export function defaultConfig(): PlayRuntimeConfig {
  return Object.freeze({
    payoutsEnabled: false,
    killSwitch: false,
    sandboxMode: true,
    requireApprovalForPayouts: true,
  });
}

/**
 * Build a config from explicit overrides only. There is no silent reading
 * of environment variables here: whoever turns something on must say so in
 * code, in review, where it can be seen.
 *
 * WARNING: setting payoutsEnabled true or sandboxMode false is a
 * go-live decision. It requires the release gates + legal/compliance
 * approval first. Do not flip these flags to "try it out" in production.
 */
export function loadConfig(overrides: Partial<PlayRuntimeConfig> = {}): PlayRuntimeConfig {
  return Object.freeze({ ...defaultConfig(), ...overrides });
}

/** May a new payout be requested right now? False when disabled or kill-switched. */
export function isPayoutsAllowed(config: PlayRuntimeConfig): boolean {
  return config.payoutsEnabled && !config.killSwitch;
}
