import { recordRender, SymbolTickerRow, SymbolTickerRowSkeleton } from "@trading-ui-lab/shared-ui";
import type { ListChildComponentProps } from "react-window";
import { symbolEqual } from "./symbolEquality";
import { useMultiSymbolStore } from "./store";

/**
 * The row react-window mounts for each visible index. `data` is the
 * currently filtered, ordered array of symbol ids (see SymbolList) —
 * `index` is a position in *that* array, not a stable identity, which is
 * exactly why FixedSizeList is given an `itemKey` keyed off `data[index]`
 * rather than the default index-based key (see SymbolList's doc comment).
 *
 * This is the one piece of the whole page that subscribes to actual
 * ticker data, and it does so per-symbol: `useMultiSymbolStore(s =>
 * s.symbols[symbolId], symbolEqual)` only re-renders this row when *this*
 * symbol's price or change percent actually changes, no matter how many
 * other symbols update in the same batch. The list container one level up
 * never touches `symbols` at all — only `symbolIds`, see SymbolList.
 */
export function SymbolRow({ index, style, data }: ListChildComponentProps<string[]>) {
  const symbolId = data[index]!;
  const ticker = useMultiSymbolStore((s) => s.symbols[symbolId], symbolEqual);
  recordRender();

  return (
    <div style={style}>
      {ticker ? (
        <SymbolTickerRow symbol={symbolId} price={ticker.price} changePercent={ticker.changePercent} />
      ) : (
        <SymbolTickerRowSkeleton />
      )}
    </div>
  );
}
