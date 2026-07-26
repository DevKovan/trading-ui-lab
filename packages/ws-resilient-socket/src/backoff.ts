export interface BackoffOptions {
  /** Base delay in ms before the first retry. */
  baseDelayMs?: number;
  /** Ceiling on the computed delay, regardless of attempt count. */
  maxDelayMs?: number;
  /** Multiplier applied per attempt (2 = classic doubling). */
  factor?: number;
  /** Full-jitter randomizer, injectable for deterministic tests. */
  random?: () => number;
}

const DEFAULTS: Required<BackoffOptions> = {
  baseDelayMs: 250,
  maxDelayMs: 30_000,
  factor: 2,
  random: Math.random,
};

/**
 * Full-jitter exponential backoff: delay is a random value in
 * [0, min(maxDelayMs, baseDelayMs * factor^attempt)]. Full jitter (rather
 * than a fixed exponential curve) avoids every disconnected client
 * reconnecting in lockstep and hammering the exchange at the same instant.
 */
export function computeBackoffDelay(attempt: number, options: BackoffOptions = {}): number {
  const { baseDelayMs, maxDelayMs, factor, random } = { ...DEFAULTS, ...options };
  const cappedExponential = Math.min(maxDelayMs, baseDelayMs * factor ** attempt);
  return Math.floor(random() * cappedExponential);
}
