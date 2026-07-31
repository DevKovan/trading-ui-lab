import { Database, LayoutGrid, Radio, Rows3, ShieldCheck, Timer } from "lucide-react";
import { ArchitectureDiagram, type ArchitectureStage } from "@/components/diagrams/architecture-diagram";
import { DataFlowDiagram } from "@/components/diagrams/data-flow-diagram";
import { ExplainerCard, ExplainerLayout, ExplainerSection } from "@/components/explainer-layout";
import { MULTI_SYMBOL_BENCHMARK_LINK, VARIANT_LINKS } from "@/lib/site-nav";

const STAGES: ArchitectureStage[] = [
  {
    label: "Binance !miniTicker@arr",
    detail: "combined stream, batches of symbols, ~1 batch/sec",
    icon: Radio,
    accent: "network",
  },
  {
    label: "ws-resilient-socket",
    detail: "StreamManager: reconnect/backoff, no REST resync needed",
    icon: ShieldCheck,
    accent: "resilience",
  },
  {
    label: "useMultiSymbolFeed",
    detail: "frameBatcher: buffers latest batch, flushes once per rAF",
    icon: Timer,
    accent: "batch",
  },
  {
    label: "useMultiSymbolStore (Zustand)",
    detail: "applyTickerUpdates: identity-preserving map keyed by symbol",
    icon: Database,
    accent: "store",
  },
  {
    label: "SymbolList (react-window)",
    detail: "useStore(s => s.symbolIds) only, never reads symbol data",
    icon: LayoutGrid,
    accent: "render",
  },
  {
    label: "SymbolRow",
    detail: "useStore(s => s.symbols[id]) per mounted, visible row",
    icon: Rows3,
    accent: "render",
  },
];

export default function MultiSymbolVirtualizedExplainerPage() {
  return (
    <ExplainerLayout
      title="Multi-Symbol Dashboard"
      technique="react-window + Zustand"
      liveHref="/multi-symbol/virtualized/live"
      videoSrc="/media/multi-symbol-virtualized.webm"
      relatedLinks={[
        ...VARIANT_LINKS.filter((link) => link.href !== "/multi-symbol/virtualized"),
        MULTI_SYMBOL_BENCHMARK_LINK,
      ]}
    >
      <ExplainerSection title="What this demonstrates">
        <p>
          The order book variants deliberately skip virtualization: a live book is bounded to roughly 20 rows a
          side, already fits the viewport, and <code>react-window</code> would only add scroll-position math and
          measured row heights on top of rows that would have rendered anyway. This variant is the other half of
          that argument. Binance&apos;s combined all-market ticker stream covers every symbol it spot-trades over a
          session, well into the hundreds and climbing, genuinely unbounded relative to any viewport. Mounting a
          real DOM row per symbol would mean thousands of live-updating rows sitting in the DOM at once, almost all
          scrolled out of view and doing nothing but costing memory and paint work. That is the actual case
          virtualization exists for.
        </p>
        <p>
          <code>FixedSizeList</code> (uniform row height, so no per-row measurement pass is needed) mounts only the
          rows inside the viewport plus a small overscan buffer, and reuses that same handful of DOM nodes as the
          list scrolls. The symbol count keeps growing; the mounted row count does not.
        </p>
      </ExplainerSection>

      <ExplainerSection title="How the subscription model avoids parent re-renders">
        <p>
          Virtualizing the DOM and avoiding unnecessary re-renders are two separate problems, and it is easy to
          solve the first while quietly failing the second: if the list <em>container</em> subscribes to live
          symbol data for any reason, every price tick re-renders the whole list component, react-window
          diffs/reconciles every mounted row&apos;s props again, and the fine-grained win is gone even though the
          DOM node count is still capped.
        </p>
        <p>
          <strong>Two pieces of state, two different change rates.</strong> <code>symbolIds</code> is an ordered
          array of ids, identity/membership only. <code>symbols</code> is a map of id to{" "}
          <code>{"{ price, changePercent }"}</code>, the live data. <code>applyTickerUpdates</code> only produces a
          new <code>symbolIds</code> reference when a symbol is actually added or removed, a batch of pure price
          updates reuses the previous array untouched.
        </p>
        <p>
          <strong>SymbolList reads symbolIds only.</strong> The component owning <code>FixedSizeList</code> +{" "}
          <code>AutoSizer</code> + the filter input never reads <code>symbols</code> anywhere in its body. A batch
          touching every one of 2000 symbols still leaves its selector result unchanged, so it never re-renders.
        </p>
        <p>
          <strong>SymbolRow reads one entry.</strong> Each mounted row does{" "}
          <code>useStore(s =&gt; s.symbols[id], symbolEqual)</code>. <code>applyTickerUpdates</code> preserves
          object identity for any symbol whose price/change did not move in that batch, so only the rows whose own
          symbol actually changed re-render, not the handful of currently-mounted rows that happen to be idle, and
          never the thousands that are not mounted at all.
        </p>
        <p>
          <strong>useDeferredValue on the filter input.</strong> The input keeps its own <code>query</code> state
          updating on every keystroke, and derives the filtered array from <code>useDeferredValue(query)</code>{" "}
          instead. Re-filtering a list a couple thousand ids long is cheap in isolation, but this list is also
          receiving background WS-driven renders continuously; deferring the filter keeps a keystroke from ever
          competing with an in-flight price update for the same frame.
        </p>
      </ExplainerSection>

      <ExplainerSection title="Architecture">
        <ExplainerCard>
          <ArchitectureDiagram stages={STAGES} keyframeId="multi-symbol-virtualized-arch" />
        </ExplainerCard>
      </ExplainerSection>

      <ExplainerSection title="Fine-grained reactivity, visualized">
        <p>
          Two independent ticker updates land at different moments, each updating exactly one row&apos;s entry in
          the store. The other rows never receive a dot and never animate, the same point the order book diagrams
          make: a change to one symbol does not touch any other symbol&apos;s selector result, no matter how many
          updates land on the store at once.
        </p>
        <ExplainerCard>
          <DataFlowDiagram
            keyframeId="multi-symbol-virtualized-flow"
            storeLabel="Zustand store"
            storeDetail="applyTickerUpdates"
            targets={[
              { index: 1, delay: 0 },
              { index: 3, delay: 0.5 },
            ]}
            rows={[
              { label: "BTCUSDT", caption: "selector unchanged" },
              { label: "ETHUSDT", caption: "ticker updated" },
              { label: "BNBUSDT", caption: "selector unchanged" },
              { label: "SOLUSDT", caption: "ticker updated" },
              { label: "XRPUSDT", caption: "selector unchanged" },
            ]}
          />
        </ExplainerCard>
      </ExplainerSection>

      <ExplainerSection title="Endpoint substitution: miniTicker, not ticker">
        <p>
          Binance documents two combined all-market streams: <code>!ticker@arr</code> and{" "}
          <code>!miniTicker@arr</code>. The full <code>!ticker@arr</code> carries roughly twice the fields per
          symbol (best bid/ask, weighted average price, trade count) this UI never renders. Tested directly
          against both the geoblock-safe mirror and Binance&apos;s primary endpoint, <code>!ticker@arr</code> never
          delivered a single frame in 45+ seconds on an otherwise-healthy, already-open connection, while{" "}
          <code>!miniTicker@arr</code> delivered its first frame within milliseconds on the same connection. The
          likely cause is frame size: large enough batches appear to get silently dropped somewhere in the network
          path, no error and no close event, just silence. That is a real reliability risk for a deployment target
          this app does not control the network path to, on top of <code>!miniTicker@arr</code> already being the
          smaller payload for the two fields (last price, period-open price, from which the 24h change is derived)
          this dashboard actually shows.
        </p>
      </ExplainerSection>

      <ExplainerSection title="Real gotcha hit while building this">
        <p>
          <code>AutoSizer</code> measures its parent via a <code>ResizeObserver</code> and renders{" "}
          <code>FixedSizeList</code> at zero height and width until that parent actually has a nonzero size. The
          instinctive layout, a flex column with the list as <code>flex-1</code>, does not give it one: a flex
          item&apos;s default <code>min-height</code> is <code>auto</code>, which for a block-level child means
          &quot;at least as tall as my content,&quot; and the list&apos;s own reported content height is zero (it
          has not been given a height to size its rows against yet). The two zero out each other and the list
          collapses entirely, even though the page has plenty of room, silently: no error, no console warning,
          just an empty box.
        </p>
        <p>
          The fix is <code>min-h-0</code> on the flex chain wrapping the list, overriding that default so the flex
          item can actually shrink to the space <code>flex-1</code> allocates it, which is what <code>AutoSizer</code>{" "}
          then measures. Filed under the same family of bug as the order book README&apos;s Zustand v5 catch: read
          the failure mode once, and every future flex-plus-measured-child layout in this codebase gets the fix
          applied up front instead of rediscovered.
        </p>
      </ExplainerSection>
    </ExplainerLayout>
  );
}
