let renderCount = 0;

/**
 * True outside production, or in a production build that explicitly opts
 * in via `NEXT_PUBLIC_BENCH_MODE=1` (set only for a locally-built
 * benchmark server, never the real deployed production build — see
 * PerfOverlay.tsx and next.config.mjs for the same flag). Both env reads
 * are inlined by the bundler, so this is dead code elsewhere, not a
 * runtime check.
 */
export function isPerfTrackingEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_BENCH_MODE === "1";
}

/**
 * Called from a row component's render body to count real React renders —
 * the same signal the PLAN.md §5 benchmark table reports as
 * "re-renders/sec". A no-op outside dev/benchmark use.
 */
export function recordRender(): void {
  if (!isPerfTrackingEnabled()) {
    return;
  }
  renderCount += 1;
}

/** Reads and resets the counter — used once per overlay tick to derive renders/sec. */
export function consumeRenderCount(): number {
  const count = renderCount;
  renderCount = 0;
  return count;
}

export function resetRenderCount(): void {
  renderCount = 0;
}
