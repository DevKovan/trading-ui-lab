import { Box, Database, Radio, Rows3, ShieldCheck, Timer } from "lucide-react";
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
    label: "useOrderBookStore (Zustand)",
    detail: "reconcileLevels: preserves identity for unchanged levels",
    icon: Database,
    accent: "store",
  },
  {
    label: "OrderBookRow",
    detail: "useStore(s => s.bids[i], levelEqual) per index",
    icon: Rows3,
    accent: "render",
  },
  { label: "PriceLevelRow (shared-ui)", detail: "React.memo, primitive props only", icon: Box, accent: "render" },
];

export default function OrderBookZustandExplainerPage() {
  return (
    <ExplainerLayout
      title="Order Book"
      technique="Zustand + selectors"
      liveHref="/orderbook/zustand/live"
      videoSrc="/media/orderbook-zustand.webm"
      relatedLinks={[
        ...VARIANT_LINKS.filter((link) => link.href !== "/orderbook/zustand"),
        ORDER_BOOK_BENCHMARK_LINK,
      ]}
    >
      <ExplainerSection title="What this demonstrates">
        <p>
          Order book depth is naturally small and bounded, roughly 20 rows a side for the top of a live book. That
          bound is the whole reason this variant looks the way it does: instead of reaching for list virtualization
          by default, the store is built so that <strong>only the row whose price level actually changed</strong>{" "}
          re-renders, and the row count itself just stays fixed at 20.
        </p>
        <p>
          Virtualization (<code>react-window</code>) buys cheap rendering by only mounting rows inside the scroll
          viewport, a real win once a list is much bigger than the viewport, see the multi-symbol dashboard variants
          for that case. Here the entire list already fits with room to spare, so virtualization would add scroll
          position math and measured row heights to render the same 20 rows that would have rendered anyway. It was
          worth ruling out explicitly rather than reaching for it by habit.
        </p>
      </ExplainerSection>

      <ExplainerSection title="How the subscription model works">
        <p>
          <code>ws-resilient-socket</code> already merges the diff stream into fully sorted <code>bids</code>/
          <code>asks</code> arrays keyed by price internally. This package doesn&apos;t re-merge the book, it owns
          everything downstream: batching updates for React, and making sure only changed rows re-render.
        </p>
        <p>
          <strong>rAF batching.</strong> <code>useOrderBookFeed</code> buffers the latest snapshot from the socket
          manager&apos;s <code>subscribe</code> callback and flushes at most once per <code>requestAnimationFrame</code>.
          The manager can notify on every WS message, up to 50+ a second on a busy book, but only one notification
          per frame ever reaches <code>applyBook</code>, decoupling network message rate from React commit rate.
        </p>
        <p>
          <strong>Identity-preserving reconciliation.</strong> <code>reconcileLevels</code> rebuilds the incoming
          array so a price level whose price and size did not change keeps the exact same object reference as last
          render. <code>OrderBookRow</code> subscribes with <code>useStore(s =&gt; s.bids[index], levelEqual)</code>;
          when a diff only touches level 5, level 12&apos;s selector returns the identical object it returned before,
          so React skips that row entirely.
        </p>
        <p>
          <strong>React.memo + primitive props.</strong> The subscribing row hands off to a memoized
          <code> PriceLevelRow</code> with three primitive props (price, size, side), so memo&apos;s default
          comparison is just <code>Object.is</code> on numbers and a string, no object identity to worry about.
        </p>
        <p>
          Underneath both this and the Jotai variant, <code>useSyncExternalStore</code> is what makes the
          subscription tear-free under concurrent rendering, neither library reimplements that guarantee.
        </p>
      </ExplainerSection>

      <ExplainerSection title="Architecture">
        <ExplainerCard>
          <ArchitectureDiagram stages={STAGES} keyframeId="zustand-arch" />
        </ExplainerCard>
      </ExplainerSection>

      <ExplainerSection title="Fine-grained reactivity, visualized">
        <p>
          Two independent messages land at different moments, each updating exactly one row. The other three rows
          never receive a dot and never animate, that&apos;s the point: a size change at one price level doesn&apos;t touch
          any other row&apos;s selector result, no matter how many updates are landing on the book at once.
        </p>
        <ExplainerCard>
          <DataFlowDiagram
            keyframeId="zustand-flow"
            storeLabel="Zustand store"
            storeDetail="reconcileLevels"
            targets={[
              { index: 1, delay: 0 },
              { index: 3, delay: 0.5 },
            ]}
            rows={[
              { label: "Row 0", caption: "selector unchanged" },
              { label: "Row 1", caption: "level updated" },
              { label: "Row 2", caption: "selector unchanged" },
              { label: "Row 3", caption: "level updated" },
              { label: "Row 4", caption: "selector unchanged" },
            ]}
          />
        </ExplainerCard>
      </ExplainerSection>

      <ExplainerSection title="Real bug caught along the way">
        <p>
          Zustand v5 removed the equality-fn argument from the plain <code>create()</code>,{" "}
          <code>useStore(selector, equalityFn)</code> is a v4 pattern; <code>create</code>&apos;s v5 type signature
          doesn&apos;t accept a second argument at all. Caught by reading zustand&apos;s own <code>.d.ts</code> before
          wiring up the row component, rather than finding out the hard way. The fix was switching the store to{" "}
          <code>createWithEqualityFn</code> from <code>zustand/traditional</code>, which is what actually supports
          it, before any row ever depended on it.
        </p>
      </ExplainerSection>
    </ExplainerLayout>
  );
}
