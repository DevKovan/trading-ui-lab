import { useEffect, useMemo, useSyncExternalStore } from "react";
import { createStreamManager, type StreamManagerConfig, type StreamSnapshot } from "./streamManager";

/**
 * The stream-manager sibling of useResilientSocket — same
 * useSyncExternalStore wrapping, same "config captured once on mount"
 * contract (remount via `key` to point at a different stream), just for
 * the simpler append-only manager instead of the order-book one.
 */
export function useResilientStream<T>(config: StreamManagerConfig<T>): StreamSnapshot<T> {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- config is intentionally captured once, see doc comment above.
  const manager = useMemo(() => createStreamManager(config), []);

  useEffect(() => {
    manager.connect();
    return () => manager.disconnect();
  }, [manager]);

  return useSyncExternalStore(manager.subscribe, manager.getSnapshot, manager.getSnapshot);
}
