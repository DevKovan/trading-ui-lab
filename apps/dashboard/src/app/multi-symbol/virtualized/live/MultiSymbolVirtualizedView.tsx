"use client";

import { SymbolList, useMultiSymbolFeed, useMultiSymbolStore } from "@trading-ui-lab/multi-symbol-virtualized";
import { ConnectionStatusBadge, createBinanceTickerStreamConfig, PerfOverlay } from "@trading-ui-lab/shared-ui";
import { useMemo } from "react";

/**
 * Unlike the order book variants, there's no per-symbol page to switch
 * between here — the whole point is one feed covering every symbol at
 * once, so there's no `key={symbol}` remount pattern and no
 * ResizeObserver height-matching against a sibling panel.
 *
 * The list panel gets a fixed height (`h-[65vh]`, with a `min-h` floor
 * for short viewports) rather than an exact "fill whatever's left below
 * the site header" calculation — the header's real height isn't this
 * page's to know, and hardcoding an assumed value here is exactly the
 * kind of number that silently goes stale the moment the header changes
 * elsewhere. A merely-generous fixed height means the page can still
 * scroll as a whole on short viewports, same as every other route in
 * this app; what actually matters, and is what the e2e suite verifies,
 * is that the *panel* stays this fixed height and scrolls its own
 * hundreds of rows internally, not that it consumes the exact remaining
 * pixel.
 */
export function MultiSymbolVirtualizedView() {
  const config = useMemo(() => createBinanceTickerStreamConfig(), []);
  useMultiSymbolFeed(config);
  const connectionState = useMultiSymbolStore((s) => s.connectionState);

  return (
    <main className="container flex flex-col gap-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Multi-Symbol Dashboard</h1>
          <p className="text-sm text-muted-foreground">Every live Binance spot symbol, one WS connection</p>
        </div>
        <div aria-live="polite">
          <ConnectionStatusBadge state={connectionState} />
        </div>
      </div>

      <div className="h-[65vh] min-h-[360px]">
        <SymbolList />
      </div>

      <PerfOverlay />
    </main>
  );
}
