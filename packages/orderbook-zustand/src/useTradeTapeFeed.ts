import { createStreamManager, type StreamManagerConfig, type Trade } from "@trading-ui-lab/ws-resilient-socket";
import { useEffect, useMemo } from "react";
import { createFrameBatcher, type FrameBatcherOptions } from "./frameBatcher";
import { useTradeTapeStore } from "./tradeTapeStore";

/**
 * Trade tape's counterpart to useOrderBookFeed: same rationale, same
 * frame-batching (a busy pair can print 50+ trades/sec, far more than
 * React needs to commit), just wired to createStreamManager instead of
 * createSocketManager since there's no book/resync logic in play.
 *
 * `config` is captured once on mount for the same reason as
 * useOrderBookFeed's — remount (e.g. `key={symbol}`) to point at a
 * different stream instead of expecting this to react to config changes.
 */
export function useTradeTapeFeed(config: StreamManagerConfig<Trade>, batcherOptions?: FrameBatcherOptions): void {
  const applyTrades = useTradeTapeStore((s) => s.applyTrades);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- config captured once, see doc comment above.
  const manager = useMemo(() => createStreamManager(config), []);

  useEffect(() => {
    const batcher = createFrameBatcher((snapshot: ReturnType<typeof manager.getSnapshot>) => {
      applyTrades(snapshot.connectionState, snapshot.items);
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
  }, [manager, applyTrades]);
}
