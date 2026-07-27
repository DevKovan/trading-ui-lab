import type { TickerUpdate } from "@trading-ui-lab/shared-ui";
import { createFrameBatcher, type FrameBatcherOptions } from "@trading-ui-lab/shared-ui";
import {
  createStreamManager,
  type StreamManagerConfig,
  type StreamSnapshot,
} from "@trading-ui-lab/ws-resilient-socket";
import { useEffect, useMemo } from "react";
import { useMultiSymbolStore } from "./store";

/**
 * Wires the combined ticker stream to the store, same rAF-batching
 * rationale as useOrderBookFeed/useTradeTapeFeed: `!miniTicker@arr` can
 * push a fresh batch covering many symbols roughly once a second, but a
 * busy synthetic feed or a burst of reconnect catch-up traffic could push
 * far faster than that — only the most recently buffered batch ever
 * reaches `applyTickers`, decoupling message rate from commit rate.
 *
 * `config` is captured once on mount, same contract as the order book and
 * trade tape feeds — remount via `key` to point at a different stream.
 */
export function useMultiSymbolFeed(
  config: StreamManagerConfig<TickerUpdate[]>,
  batcherOptions?: FrameBatcherOptions,
): void {
  const applyTickers = useMultiSymbolStore((s) => s.applyTickers);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- config captured once, see doc comment above.
  const manager = useMemo(() => createStreamManager(config), []);

  useEffect(() => {
    const batcher = createFrameBatcher((snapshot: StreamSnapshot<TickerUpdate[]>) => {
      // items[0] is the latest batch (maxItems: 1 — see createBinanceTickerStreamConfig).
      applyTickers(snapshot.connectionState, snapshot.items[0] ?? []);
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
  }, [manager, applyTickers]);
}
