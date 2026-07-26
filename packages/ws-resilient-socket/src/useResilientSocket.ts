import { useEffect, useMemo, useSyncExternalStore } from "react";
import { createSocketManager, type BookSnapshot, type SocketManagerConfig } from "./socketManager";

/**
 * Exposes a resilient depth-stream connection to React via
 * useSyncExternalStore — the same primitive Zustand/Jotai use internally —
 * so subscribers read a tear-safe, always-consistent snapshot even under
 * concurrent rendering.
 *
 * `config` is captured once, on mount: the socket manager owns a live
 * WebSocket connection with real timers and buffered state, so it can't be
 * meaningfully rebuilt every render the way a plain value can. Callers that
 * need to point at a different symbol/URL should remount (e.g. `key={symbol}`
 * on the component using this hook) rather than expect config changes to
 * reconnect in place.
 */
export function useResilientSocket(config: SocketManagerConfig): BookSnapshot {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- config is intentionally captured once, see doc comment above.
  const manager = useMemo(() => createSocketManager(config), []);

  useEffect(() => {
    manager.connect();
    return () => manager.disconnect();
  }, [manager]);

  return useSyncExternalStore(manager.subscribe, manager.getSnapshot, manager.getSnapshot);
}
