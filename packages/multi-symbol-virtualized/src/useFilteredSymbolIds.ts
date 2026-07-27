import { useDeferredValue, useMemo, useState } from "react";
import { useMultiSymbolStore } from "./store";

export interface UseFilteredSymbolIdsResult {
  query: string;
  setQuery: (query: string) => void;
  filteredIds: string[];
  /** True while the filtered list is still catching up to the latest keystroke. */
  isStale: boolean;
}

/**
 * Reads `symbolIds` (only the id list, never `symbols` — see store.ts) and
 * derives the filtered, deferred view the list actually renders.
 *
 * `useDeferredValue` on the query, not the input itself: the input stays
 * perfectly responsive to every keystroke (it renders `query` directly),
 * while the expensive part — re-filtering a list that can be hundreds of
 * ids long, done under a background WS feed that's re-triggering renders
 * of its own — is allowed to lag a frame or two behind under load instead
 * of blocking the keystroke that caused it.
 */
export function useFilteredSymbolIds(): UseFilteredSymbolIdsResult {
  const symbolIds = useMultiSymbolStore((s) => s.symbolIds);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const filteredIds = useMemo(() => {
    const q = deferredQuery.trim().toUpperCase();
    return q === "" ? symbolIds : symbolIds.filter((id) => id.includes(q));
  }, [symbolIds, deferredQuery]);

  return { query, setQuery, filteredIds, isStale: query !== deferredQuery };
}
