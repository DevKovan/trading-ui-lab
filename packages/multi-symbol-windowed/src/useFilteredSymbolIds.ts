import { useDeferredValue, useMemo, useState } from "react";
import { useWindowedSymbolStore } from "./store";

export interface UseFilteredSymbolIdsResult {
  query: string;
  setQuery: (query: string) => void;
  filteredIds: string[];
  /** True while the filtered list is still catching up to the latest keystroke. */
  isStale: boolean;
}

/**
 * Same `useDeferredValue`-on-the-query pattern as multi-symbol-virtualized:
 * the input renders `query` directly (never blocked), and the actual
 * re-filter runs against `useDeferredValue(query)` so it can lag a frame
 * behind under load instead of competing with a keystroke for the same
 * frame. Filtering here also changes what react-window's overscan range
 * resolves to, which is what actually drives which symbols are subscribed
 * — see WindowedSymbolList.
 */
export function useFilteredSymbolIds(): UseFilteredSymbolIdsResult {
  const symbolIds = useWindowedSymbolStore((s) => s.symbolIds);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const filteredIds = useMemo(() => {
    const q = deferredQuery.trim().toUpperCase();
    return q === "" ? symbolIds : symbolIds.filter((id) => id.includes(q));
  }, [symbolIds, deferredQuery]);

  return { query, setQuery, filteredIds, isStale: query !== deferredQuery };
}
