"use client";

import { useCallback } from "react";
import AutoSizer from "react-virtualized-auto-sizer";
import { FixedSizeList, type ListOnItemsRenderedProps } from "react-window";
import { WindowedSymbolRow } from "./WindowedSymbolRow";
import { useFilteredSymbolIds } from "./useFilteredSymbolIds";
import { useWindowedSymbolStore } from "./store";

export const ROW_HEIGHT = 36;
/** react-window's own overscan buffer — rows within this many indices of the visible range are subscribed too, so a small scroll doesn't immediately show a blank/frozen row before its SUBSCRIBE round-trips. */
export const OVERSCAN_COUNT = 8;

export interface WindowedSymbolListProps {
  /** Called with the current overscan-range symbol ids on every rendered-range change. */
  onVisibleSymbolsChange: (symbols: string[]) => void;
}

/**
 * Structurally the same container as multi-symbol-virtualized's SymbolList
 * (reads `symbolIds` only, never `symbols` — see that package's doc
 * comment for why that split matters), plus one addition: `onItemsRendered`
 * turns react-window's own overscan range into the visible-symbol set the
 * subscription manager diffs against. `overscanCount` is react-window's
 * built-in buffer, reused directly rather than computing a separate one —
 * `overscanStartIndex`/`overscanStopIndex` already include it.
 */
export function WindowedSymbolList({ onVisibleSymbolsChange }: WindowedSymbolListProps) {
  const connectionState = useWindowedSymbolStore((s) => s.connectionState);
  const { query, setQuery, filteredIds, isStale } = useFilteredSymbolIds();
  const hasAnySymbols = filteredIds.length > 0 || query.trim() !== "";

  const handleItemsRendered = useCallback(
    ({ overscanStartIndex, overscanStopIndex }: ListOnItemsRenderedProps) => {
      onVisibleSymbolsChange(filteredIds.slice(overscanStartIndex, overscanStopIndex + 1));
    },
    [filteredIds, onVisibleSymbolsChange],
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <input
        type="text"
        role="searchbox"
        aria-label="Filter symbols"
        placeholder="Filter symbols, e.g. BTC"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-9 w-full shrink-0 rounded-md border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="grid shrink-0 grid-cols-3 gap-4 px-2 text-xs font-medium text-muted-foreground">
        <span>Symbol</span>
        <span className="text-right">Price</span>
        <span className="text-right">24h change</span>
      </div>
      <div
        role="table"
        aria-label="Symbol prices"
        data-stale={isStale ? "true" : undefined}
        className="min-h-0 flex-1 rounded-md border border-border transition-opacity data-[stale=true]:opacity-70"
      >
        {filteredIds.length === 0 ? (
          <div className="flex h-full items-center justify-center p-8 text-sm text-muted-foreground">
            {hasAnySymbols || connectionState === "disconnected"
              ? "No symbols match that filter."
              : "Loading the symbol list..."}
          </div>
        ) : (
          <AutoSizer>
            {({ height, width }) => (
              <FixedSizeList
                height={height}
                width={width}
                itemCount={filteredIds.length}
                itemSize={ROW_HEIGHT}
                itemData={filteredIds}
                itemKey={(index, data) => data[index]!}
                overscanCount={OVERSCAN_COUNT}
                onItemsRendered={handleItemsRendered}
              >
                {WindowedSymbolRow}
              </FixedSizeList>
            )}
          </AutoSizer>
        )}
      </div>
    </div>
  );
}
