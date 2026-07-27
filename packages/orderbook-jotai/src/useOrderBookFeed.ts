import { createFrameBatcher, type FrameBatcherOptions } from "@trading-ui-lab/shared-ui";
import { createSocketManager, type SocketManagerConfig } from "@trading-ui-lab/ws-resilient-socket";
import { useSetAtom } from "jotai";
import { useEffect, useMemo } from "react";
import { applyBookAtom } from "./store";

/**
 * Jotai counterpart to the Zustand variant's useOrderBookFeed: same
 * rAF-batching rationale (the socket manager can notify at message rate,
 * 50+/sec on a busy book, but only one flush per frame ever reaches
 * applyBookAtom), just dispatched through useSetAtom instead of a Zustand
 * action. useSetAtom(applyBookAtom) is a write-only subscription — this
 * hook's own component never re-renders when the book updates, the same
 * property the Zustand variant gets from selecting only `s.applyBook`.
 *
 * `config` is captured once on mount, same as the Zustand variant's hook:
 * the manager owns a live socket connection, not a value that should be
 * rebuilt every render.
 */
export function useOrderBookFeed(config: SocketManagerConfig, batcherOptions?: FrameBatcherOptions): void {
  const applyBook = useSetAtom(applyBookAtom);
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
