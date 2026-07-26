export interface HeartbeatMonitorOptions {
  /** Time without a message before the connection is considered stale. */
  timeoutMs: number;
  onTimeout: () => void;
}

export interface HeartbeatMonitor {
  /** Call on every inbound message (or an explicit ping) to reset the clock. */
  markAlive: () => void;
  stop: () => void;
}

/**
 * Watches for silence on the socket. Exchanges don't reliably push a
 * heartbeat frame — any inbound message counts as liveness — so this is a
 * dead-man's switch rearmed by `markAlive()`, not a ping/pong protocol.
 */
export function createHeartbeatMonitor({ timeoutMs, onTimeout }: HeartbeatMonitorOptions): HeartbeatMonitor {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const arm = () => {
    timer = setTimeout(onTimeout, timeoutMs);
  };

  const clear = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  arm();

  return {
    markAlive: () => {
      clear();
      arm();
    },
    stop: clear,
  };
}
