import { recordRender, SymbolTickerRow, SymbolTickerRowSkeleton } from "@trading-ui-lab/shared-ui";
import type { ListChildComponentProps } from "react-window";
import { symbolEqual } from "./symbolEquality";
import { useWindowedSymbolStore } from "./store";

/**
 * The row react-window mounts for each visible index — see SymbolRow in
 * multi-symbol-virtualized for the itemKey rationale, identical here.
 *
 * This subscribes to one symbol's entry, same fine-grained-reactivity
 * pattern as the other variant: `useWindowedSymbolStore(s =>
 * s.symbols[symbolId], symbolEqual)`. The difference this variant actually
 * exists to demonstrate isn't in this component at all — it's that the
 * *data* backing `ticker` only updates live while this row is (or was
 * recently) actually mounted and its symbol is inside the subscribed
 * window. A symbol scrolled far out of view still renders here with real
 * data (seeded once from the REST snapshot), just not live data.
 */
export function WindowedSymbolRow({ index, style, data }: ListChildComponentProps<string[]>) {
  const symbolId = data[index]!;
  const ticker = useWindowedSymbolStore((s) => s.symbols[symbolId], symbolEqual);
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
