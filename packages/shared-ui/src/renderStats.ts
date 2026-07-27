let renderCount = 0;

/**
 * Called from a row component's render body to count real React renders —
 * the same signal the PLAN.md §5 benchmark table reports as
 * "re-renders/sec". A no-op in production builds (NODE_ENV is inlined by
 * the bundler, so this branch is dead code there, not a runtime check) so
 * the counting has zero cost outside dev/benchmark use.
 */
export function recordRender(): void {
  if (process.env.NODE_ENV === "production") {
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
