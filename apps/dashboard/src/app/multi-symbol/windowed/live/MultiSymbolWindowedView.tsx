"use client";

import { WindowedSymbolList, useWindowedSymbolFeed, useWindowedSymbolStore } from "@trading-ui-lab/multi-symbol-windowed";
import { ConnectionStatusBadge, PerfOverlay } from "@trading-ui-lab/shared-ui";

/**
 * Same fixed-height-panel layout rationale as MultiSymbolVirtualizedView
 * (see that component's doc comment) — the panel gets a generous fixed
 * height so it, not the page, is what the e2e suite's scroll assertions
 * check.
 */
export function MultiSymbolWindowedView() {
  const { setVisibleSymbols } = useWindowedSymbolFeed();
  const connectionState = useWindowedSymbolStore((s) => s.connectionState);

  return (
    <main className="container flex flex-col gap-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Multi-Symbol Dashboard</h1>
          <p className="text-sm text-muted-foreground">Only visible symbols get a live subscription</p>
        </div>
        <div aria-live="polite">
          <ConnectionStatusBadge state={connectionState} />
        </div>
      </div>

      <div className="h-[65vh] min-h-[360px]">
        <WindowedSymbolList onVisibleSymbolsChange={setVisibleSymbols} />
      </div>

      <PerfOverlay />
    </main>
  );
}
