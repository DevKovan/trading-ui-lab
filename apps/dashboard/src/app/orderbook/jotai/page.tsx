import { Box, Database, Layers, Radio, Rows3, ShieldCheck, Timer } from "lucide-react";
import { ArchitectureDiagram, type ArchitectureStage } from "@/components/diagrams/architecture-diagram";
import { DataFlowDiagram } from "@/components/diagrams/data-flow-diagram";
import { ExplainerCard, ExplainerLayout, ExplainerSection } from "@/components/explainer-layout";
import { ORDER_BOOK_BENCHMARK_LINK, VARIANT_LINKS } from "@/lib/site-nav";

const STAGES: ArchitectureStage[] = [
  { label: "Binance WS", detail: "depth diff stream, up to 50+ msgs/sec", icon: Radio, accent: "network" },
  {
    label: "ws-resilient-socket",
    detail: "SocketManager: connection state machine, resync, book merge",
    icon: ShieldCheck,
    accent: "resilience",
  },
  {
    label: "useOrderBookFeed",
    detail: "frameBatcher: buffers latest snapshot, flushes once per rAF",
    icon: Timer,
    accent: "batch",
  },
  {
    label: "applyBookAtom",
    detail: "writes only the price atoms whose size actually changed",
    icon: Database,
    accent: "store",
  },
  {
    label: "bidLevelAtomFamily / askLevelAtomFamily",
    detail: "one atom per price level, per side",
    icon: Layers,
    accent: "store",
  },
  {
    label: "OrderBookRow",
    detail: "reads bookOrderAtom (index -> price) plus that price's level atom",
    icon: Rows3,
    accent: "render",
  },
  { label: "PriceLevelRow (shared-ui)", detail: "React.memo, primitive props only", icon: Box, accent: "render" },
];

export default function OrderBookJotaiExplainerPage() {
  return (
    <ExplainerLayout
      title="Order Book"
      technique="Jotai atom-per-level"
      liveHref="/orderbook/jotai/live"
      videoSrc="/media/orderbook-jotai.webm"
      relatedLinks={[
        ...VARIANT_LINKS.filter((link) => link.href !== "/orderbook/jotai"),
        ORDER_BOOK_BENCHMARK_LINK,
      ]}
    >
      <ExplainerSection title="What this demonstrates">
        <p>
          Same starting constraint as the Zustand variant: order book depth is naturally bounded, roughly 20 rows a
          side, so virtualization is skipped here too, see that variant&apos;s page for the fuller reasoning (equally
          applicable since neither variant&apos;s row count or row cost differs). What this variant demonstrates
          instead is the Jotai-idiomatic way to get the same fine-grained result: <strong>one atom per price
          level</strong>, rather than one array reconciled for referential stability.
        </p>
      </ExplainerSection>

      <ExplainerSection title="How the subscription model works">
        <p>
          <code>ws-resilient-socket</code> already merges the diff stream into fully sorted arrays keyed by price.
          This package doesn&apos;t re-merge the book either, it owns batching updates for React and making sure only
          the rows whose own level actually changed re-render.
        </p>
        <p>
          <strong>rAF batching.</strong> Identical wiring to the Zustand variant&apos;s <code>useOrderBookFeed</code>:
          the socket manager can notify on every WS message, but <code>frameBatcher</code> buffers the latest
          snapshot and flushes at most once per <code>requestAnimationFrame</code> into <code>applyBookAtom</code>.
        </p>
        <p>
          <strong>Atom-per-price-level.</strong> Where the Zustand variant reconciles a <code>bids</code> array so
          unchanged levels keep referential identity, this variant skips reconciliation entirely: each price gets its
          own atom via <code>atomFamily(price =&gt; atom&lt;PriceLevel&gt;(...))</code>, so a size change at $50,000
          only notifies whatever&apos;s subscribed to <code>bidLevelAtomFamily(50000)</code>, every other price&apos;s
          atom is never written to in the first place. A separate <code>bookOrderAtom</code> holds only the sorted
          list of prices, the index-to-price mapping a row needs, apart from the levels themselves.
        </p>
        <p>
          <strong>Two-atom subscription per row.</strong> <code>OrderBookRow</code> reads two atoms: a{" "}
          <code>selectAtom</code> over <code>bookOrderAtom</code> for &quot;what price is at this index right
          now&quot; (fires on a reorder), and the price-keyed level atom itself (fires on a size change to that
          specific level). A size-only update to level 5 never touches level 12&apos;s price-at-index selector or its
          level atom.
        </p>
        <p>
          <strong>React.memo + primitive props.</strong> Same as the Zustand variant: the row hands off to a
          memoized <code>PriceLevelRow</code> with three primitive props (price, size, side).
        </p>
        <p>
          Jotai&apos;s <code>useAtomValue</code>, like Zustand&apos;s <code>useStore</code>, is built on{" "}
          <code>useSyncExternalStore</code>, the React 18 primitive that makes external-store subscriptions tear-free
          under concurrent rendering. Neither library reimplements that guarantee; both lean on the same primitive
          <code> ws-resilient-socket</code>&apos;s own hook uses directly.
        </p>
      </ExplainerSection>

      <ExplainerSection title="Architecture">
        <ExplainerCard>
          <ArchitectureDiagram stages={STAGES} keyframeId="jotai-arch" />
        </ExplainerCard>
      </ExplainerSection>

      <ExplainerSection title="Fine-grained reactivity, visualized">
        <p>
          Two independent messages write to two different price atoms at different moments. Every other price&apos;s
          atom is never touched, that&apos;s the mechanism: a size change at one price only ever writes that
          price&apos;s own atom, however many updates are landing on the book at once.
        </p>
        <ExplainerCard>
          <DataFlowDiagram
            keyframeId="jotai-flow"
            storeLabel="applyBookAtom"
            storeDetail="atomFamily write"
            targets={[
              { index: 2, delay: 0 },
              { index: 4, delay: 0.5 },
            ]}
            rows={[
              { label: "$50,015", caption: "atom untouched" },
              { label: "$50,010", caption: "atom untouched" },
              { label: "$50,005", caption: "atom written" },
              { label: "$50,000", caption: "atom untouched" },
              { label: "$49,995", caption: "atom written" },
            ]}
          />
        </ExplainerCard>
      </ExplainerSection>

      <ExplainerSection title="Real bug caught along the way">
        <p>
          <code>atomFamily</code> entries are never garbage collected on their own. A price level that leaves the
          book (a filled or cancelled order at the edge of the visible depth) still leaves its atom sitting in the
          family&apos;s internal cache unless something calls <code>.remove()</code> on it. Over a long-running demo
          session, a live book churns through many thousands of distinct prices; not removing bumped-out atoms leaks
          one atom per price forever. <code>applySide</code> in <code>store.ts</code> diffs the previous and next
          price lists on every book update and calls <code>bidLevelAtomFamily.remove(price)</code> /
          <code> askLevelAtomFamily.remove(price)</code> for anything that dropped out; <code>resetBookAtom</code>{" "}
          does the same for the whole book on symbol switch.
        </p>
      </ExplainerSection>
    </ExplainerLayout>
  );
}
