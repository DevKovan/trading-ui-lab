import { createFrameBatcher, type FrameBatcherOptions, type TickerUpdate } from "@trading-ui-lab/shared-ui";
import type { ConnectionState, WebSocketLike } from "@trading-ui-lab/ws-resilient-socket";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { createSubscriptionManager } from "./subscriptionManager";
import { fetchSymbolUniverse, type SymbolUniverseOverrides } from "./symbolUniverse";
import { useWindowedSymbolStore } from "./store";
import { createWindowedSocketManager, type BackoffOptions } from "./windowedSocketManager";

const DEFAULT_WS_URL = "wss://data-stream.binance.vision/ws";

export interface UseWindowedSymbolFeedConfig {
  wsUrl?: string;
  restBase?: SymbolUniverseOverrides["restBase"];
  /** Debounce applied to visible-range changes before SUBSCRIBE/UNSUBSCRIBE fire — see subscriptionManager.ts. */
  debounceMs?: number;
  createSocket?: (url: string) => WebSocketLike;
  backoffOptions?: BackoffOptions;
}

export interface UseWindowedSymbolFeedResult {
  /** Pass react-window's overscan-range symbol ids here on every onItemsRendered call. */
  setVisibleSymbols: (symbols: string[]) => void;
}

/**
 * Wires three independent pieces together: the REST symbol universe
 * (fetched once, seeds every row), the persistent windowed WS connection
 * (SUBSCRIBE/UNSUBSCRIBE, see windowedSocketManager.ts), and the
 * subscription manager that decides which symbols that connection should
 * actually be subscribed to right now (see subscriptionManager.ts).
 *
 * Same rAF-batching rationale as useMultiSymbolFeed: ticker pushes are
 * buffered in a plain array and only committed to the store once per frame,
 * decoupling message arrival from React's commit rate. Unlike that
 * variant's single "latest batch wins" buffer, this one accumulates every
 * update that arrived since the last flush (each message here covers one
 * symbol, not a batch) — `createFrameBatcher`'s `push` is called with no
 * payload purely to (re)schedule the flush; the actual buffered data lives
 * in the closures below.
 *
 * `config` is captured once on mount, same contract as every other feed
 * hook in this codebase — remount via `key` to point at a different stream.
 */
export function useWindowedSymbolFeed(
  config: UseWindowedSymbolFeedConfig = {},
  batcherOptions?: FrameBatcherOptions,
): UseWindowedSymbolFeedResult {
  const loadUniverse = useWindowedSymbolStore((s) => s.loadUniverse);
  const applyTickers = useWindowedSymbolStore((s) => s.applyTickers);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- config captured once, see doc comment above.
  const socketManager = useMemo(
    () =>
      createWindowedSocketManager({
        wsUrl: config.wsUrl ?? DEFAULT_WS_URL,
        createSocket: config.createSocket,
        backoffOptions: config.backoffOptions,
      }),
    [],
  );

  const setVisibleSymbolsRef = useRef<(symbols: string[]) => void>(() => {});

  useEffect(() => {
    let cancelled = false;
    fetchSymbolUniverse(config.restBase ? { restBase: config.restBase } : undefined)
      .then((entries) => {
        if (!cancelled) {
          loadUniverse(entries);
        }
      })
      .catch(() => {
        // A failed initial snapshot leaves symbolIds empty; the live page
        // renders its own "waiting" state for that, same as the other
        // variants do while their first message hasn't arrived yet. No
        // retry loop here — out of scope for what this variant is
        // demonstrating (subscription lifecycle, not fetch resilience).
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- config captured once, see doc comment above.
  }, [loadUniverse]);

  useEffect(() => {
    let bufferedConnectionState: ConnectionState = "disconnected";
    let bufferedUpdates: TickerUpdate[] = [];

    const batcher = createFrameBatcher<undefined>(() => {
      applyTickers(bufferedConnectionState, bufferedUpdates);
      bufferedUpdates = [];
    }, batcherOptions);

    const subscriptionManager = createSubscriptionManager({
      debounceMs: config.debounceMs,
      onSubscribe: (symbols) => socketManager.sendSubscribe(symbols),
      onUnsubscribe: (symbols) => socketManager.sendUnsubscribe(symbols),
    });
    setVisibleSymbolsRef.current = (symbols) => subscriptionManager.setVisibleSymbols(symbols);

    const unsubscribe = socketManager.subscribe((event) => {
      if (event.type === "connectionState") {
        bufferedConnectionState = event.state;
      } else if (event.type === "ticker") {
        bufferedUpdates.push(event.update);
      } else {
        // "opened": a fresh socket (first connect or post-reconnect) has no
        // memory of prior SUBSCRIBE calls — resync re-issues them.
        subscriptionManager.resync();
      }
      batcher.push(undefined);
    });

    socketManager.connect();

    return () => {
      unsubscribe();
      batcher.stop();
      subscriptionManager.dispose();
      socketManager.disconnect();
      setVisibleSymbolsRef.current = () => {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- batcherOptions is test-only injection, config captured once.
  }, [socketManager, applyTickers]);

  const setVisibleSymbols = useCallback((symbols: string[]) => {
    setVisibleSymbolsRef.current(symbols);
  }, []);

  return { setVisibleSymbols };
}
