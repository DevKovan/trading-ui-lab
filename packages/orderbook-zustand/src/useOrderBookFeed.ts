import { createFrameBatcher, type FrameBatcherOptions } from "@trading-ui-lab/shared-ui";
import { createSocketManager, type SocketManagerConfig } from "@trading-ui-lab/ws-resilient-socket";
import { useEffect, useMemo } from "react";
import { useOrderBookStore } from "./store";

/**
 * Connects a socket manager to the Zustand store, batching updates through
 * one requestAnimationFrame-scheduled flush instead of committing on every
 * WS message. The manager can call its listeners at message rate (50+/sec
 * on a busy book); the frame batcher buffers the latest snapshot and only
 * calls `applyBook` — the thing that actually triggers React renders —
 * once per frame.
 *
 * `config` is captured once on mount, same rationale as
 * ws-resilient-socket's useResilientSocket: the manager owns a live socket
 * connection, not a value that should be rebuilt every render.
 */
export function useOrderBookFeed(config: SocketManagerConfig, batcherOptions?: FrameBatcherOptions): void {
  const applyBook = useOrderBookStore((s) => s.applyBook);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- config captured once, see doc comment above.
  const manager = useMemo(() => createSocketManager(config), []);

  useEffect(() => {
    const batcher = createFrameBatcher((snapshot: ReturnType<typeof manager.getSnapshot>) => {
      applyBook(snapshot.connectionState, snapshot.bids, snapshot.asks);
    }, batcherOptions);

    const unsubscribe = manager.subscribe(() => {
      batcher.push(manager.getSnapshot());
    });
    manager.connect();

    return () => {
      unsubscribe();
      batcher.stop();
      manager.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- batcherOptions is test-only injection, not reactive config.
  }, [manager, applyBook]);
}
