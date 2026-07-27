"use client";

import AutoSizer from "react-virtualized-auto-sizer";
import { FixedSizeList } from "react-window";
import { SymbolRow } from "./SymbolRow";
import { useFilteredSymbolIds } from "./useFilteredSymbolIds";
import { useMultiSymbolStore } from "./store";

export const ROW_HEIGHT = 36;

/**
 * The list container. It reads `symbolIds` (via useFilteredSymbolIds) to
 * know how many rows exist and in what order — it does **not** read
 * `symbols` anywhere in this component. That split is the entire point of
 * the exercise: `symbolIds` only changes reference when a symbol is added
 * or removed (rare), so a batch of hundreds of price ticks never
 * re-renders this container, only the individual `SymbolRow`s whose own
 * symbol moved. If this component ever starts reading `s.symbols[...]`
 * directly — even just to show a count — every tick would re-render the
 * whole list and virtualization would stop paying for itself.
 *
 * `itemKey` is keyed off the id at each index, not the default
 * (index-based) key react-window would otherwise use. Without it: typing
 * in the filter shrinks `filteredIds`, indices shift, and react-window
 * would reuse row 3's mounted DOM/state for whatever symbol now happens
 * to sit at index 3 — a stale flash-animation timer or transition
 * finishing on the wrong row's newly-swapped-in content. Keying by the
 * actual id makes React unmount/remount (or reorder) correctly instead.
 */
export function SymbolList() {
  const connectionState = useMultiSymbolStore((s) => s.connectionState);
  const { query, setQuery, filteredIds, isStale } = useFilteredSymbolIds();
  const hasAnySymbols = filteredIds.length > 0 || query.trim() !== "";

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
              : "Waiting for the live symbol list..."}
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
              >
                {SymbolRow}
              </FixedSizeList>
            )}
          </AutoSizer>
        )}
      </div>
    </div>
  );
}
