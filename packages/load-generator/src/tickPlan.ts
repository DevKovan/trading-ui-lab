export interface TickPlan {
  tickIntervalMs: number;
  messagesPerTick: number;
}

/**
 * Node's setInterval can't reliably hit sub-millisecond periods, so a high
 * message rate (e.g. 5000 msg/sec) is produced as a burst of several
 * messages per tick on a coarser timer, rather than one message per tick
 * at an interval Node can't actually honor.
 *
 * ticksPerSecond defaults to 50 (20ms ticks) — fine-grained enough that
 * the output rate still reads as a steady stream rather than visible
 * bursts, while keeping messagesPerTick a whole number for every one of
 * PLAN.md's benchmark rates (100/500/2000/5000 msg/sec), so the emitted
 * rate matches the requested one exactly instead of only approximately.
 */
export function computeTickPlan(rateMsgPerSec: number, ticksPerSecond = 50): TickPlan {
  if (rateMsgPerSec <= 0) {
    throw new Error(`rateMsgPerSec must be positive, got ${rateMsgPerSec}`);
  }
  const tickIntervalMs = 1000 / ticksPerSecond;
  const messagesPerTick = Math.max(1, Math.round(rateMsgPerSec / ticksPerSecond));
  return { tickIntervalMs, messagesPerTick };
}
