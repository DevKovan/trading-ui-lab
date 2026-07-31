import { Database, Filter, LayoutGrid, Radio, Rows3, ShieldCheck, Timer } from "lucide-react";
import { ArchitectureDiagram, type ArchitectureStage } from "@/components/diagrams/architecture-diagram";
import { DataFlowDiagram } from "@/components/diagrams/data-flow-diagram";
import { ExplainerCard, ExplainerLayout, ExplainerSection } from "@/components/explainer-layout";
import { MULTI_SYMBOL_BENCHMARK_LINK, VARIANT_LINKS } from "@/lib/site-nav";

const STAGES: ArchitectureStage[] = [
  {
    label: "REST /ticker/24hr (once)",
    detail: "full symbol universe, seeded once on mount",
    icon: Database,
    accent: "network",
  },
  {
    label: "Binance /ws, persistent connection",
    detail: "SUBSCRIBE/UNSUBSCRIBE JSON-RPC, targeted per-symbol @ticker pushes",
    icon: Radio,
    accent: "network",
  },
  {
    label: "windowedSocketManager",
    detail: "parses pushes, reconnect/backoff, resync after reconnect",
    icon: ShieldCheck,
    accent: "resilience",
  },
  {
    label: "useWindowedSymbolFeed",
    detail: "rAF-batches ticker events into the store",
    icon: Timer,
    accent: "batch",
  },
  {
    label: "subscriptionManager",
    detail: "debounced diff of the visible range decides who stays subscribed",
    icon: Filter,
    accent: "store",
  },
  {
    label: "WindowedSymbolList (react-window)",
    detail: "onItemsRendered feeds the subscription manager, never reads symbol data",
    icon: LayoutGrid,
    accent: "store",
  },
  {
    label: "WindowedSymbolRow",
    detail: "useStore(s => s.symbols[id]) per mounted, visible row",
    icon: Rows3,
    accent: "render",
  },
];

export default function MultiSymbolWindowedExplainerPage() {
  return (
    <ExplainerLayout
      title="Multi-Symbol Dashboard"
      technique="Windowed subscriptions + Zustand"
      liveHref="/multi-symbol/windowed/live"
      videoSrc="/media/multi-symbol-windowed.webm"
      relatedLinks={[
        ...VARIANT_LINKS.filter((link) => link.href !== "/multi-symbol/windowed"),
        MULTI_SYMBOL_BENCHMARK_LINK,
      ]}
    >
      <ExplainerSection title="What this demonstrates">
        <p>
          The other multi-symbol variant virtualizes the DOM (<code>FixedSizeList</code> mounts only the visible
          rows) but subscribes to every symbol Binance spot-trades, all the time, through one combined firehose
          stream. That solves the rendering cost but not the network and parsing cost: hundreds of symbols&apos;
          messages still arrive and get parsed every second, whether or not a single row showing any of them is
          currently on screen. That is the gap between &quot;I virtualized a list&quot; and &quot;I understood the
          actual cost was network and parsing, not just DOM nodes,&quot; and it is the whole reason this variant
          exists.
        </p>
        <p>
          This variant combines react-window&apos;s <code>onItemsRendered</code> callback with a WS
          SUBSCRIBE/UNSUBSCRIBE lifecycle: only the symbols currently inside the visible scroll range, plus a small
          overscan buffer, have an active subscription at any given moment. Scroll to a different part of the list
          and the previously-visible symbols&apos; subscriptions are torn down while the newly-visible ones open. The
          DOM cost is the same as the other variant&apos;s list could show; the message volume actually flowing over
          the wire is proportional to viewport height, not total symbol count.
        </p>
      </ExplainerSection>

      <ExplainerSection title="Ref-counting and the debounce tradeoff">
        <p>
          A subscription manager sits between <code>onItemsRendered</code> and the socket&apos;s SUBSCRIBE calls,
          holding a <code>symbol -&gt; subscriber count</code> map: a symbol becomes active (fires one SUBSCRIBE) the
          moment its count goes from 0 to 1, and inactive (fires one UNSUBSCRIBE) the moment it drops back to 0.
        </p>
        <p>
          <code>onItemsRendered</code> fires on every rendered-range change, which during a fast scroll can be many
          times a second. Without debouncing, each intermediate range would independently diff against the last and
          fire its own SUBSCRIBE/UNSUBSCRIBE pair, a burst of wire messages for rows nobody&apos;s eye was actually
          on long enough to read. Instead, every call just records the latest requested visible set and rearms one
          trailing timer (300ms by default). Only once scrolling settles does the manager diff the settled set
          against what is currently active and fire one batched message per direction. Scroll past a symbol and back
          within that window, and it never generates a message at all.
        </p>
        <p>
          <strong>The tradeoff.</strong> A symbol scrolled past mid-fling shows whatever price it already had (the
          REST snapshot&apos;s, or a previous live value) for up to the debounce window after it comes to rest, not a
          price live from the instant it entered the viewport. That is a deliberate, small staleness window traded
          for not spamming the connection with a SUBSCRIBE/UNSUBSCRIBE round trip on nearly every frame of a fast
          scroll.
        </p>
      </ExplainerSection>

      <ExplainerSection title="Architecture">
        <ExplainerCard>
          <ArchitectureDiagram stages={STAGES} keyframeId="multi-symbol-windowed-arch" />
        </ExplainerCard>
      </ExplainerSection>

      <ExplainerSection title="Only the subscribed rows are actually live">
        <p>
          In the other variant, every row eventually receives updates, the fine-grained reactivity just decides which
          <em> render</em> that update triggers. Here the distinction runs one layer deeper: a row that is not
          currently subscribed never receives an update to begin with, live or not. The two rows below are the ones
          currently inside the visible range and subscribed; the rest are showing real data (from the REST snapshot,
          or a previous subscription) that simply is not being kept live right now.
        </p>
        <ExplainerCard>
          <DataFlowDiagram
            keyframeId="multi-symbol-windowed-flow"
            storeLabel="Zustand store"
            storeDetail="applyTickers (subscribed symbols only)"
            targets={[
              { index: 1, delay: 0 },
              { index: 3, delay: 0.5 },
            ]}
            rows={[
              { label: "BTCUSDT", caption: "not subscribed, frozen" },
              { label: "ETHUSDT", caption: "subscribed, live" },
              { label: "BNBUSDT", caption: "not subscribed, frozen" },
              { label: "SOLUSDT", caption: "subscribed, live" },
              { label: "XRPUSDT", caption: "not subscribed, frozen" },
            ]}
          />
        </ExplainerCard>
      </ExplainerSection>

      <ExplainerSection title="Symbol universe: REST snapshot, seeded once, never stomped">
        <p>
          A virtualized list needs an item count before there is anything to scroll through, and this variant has no
          firehose to grow that list from organically the way the other variant does. On mount, it fetches
          Binance&apos;s <code>/ticker/24hr</code> with no symbol filter, the same snapshot-style REST endpoint the
          other variant deliberately does not need, and seeds every row&apos;s initial price and 24h change from it.
        </p>
        <p>
          That seed merges into the store rather than replacing it wholesale: the REST request and the WS connection
          race each other from the moment the page mounts, so in principle a live ticker update could land before the
          snapshot response resolves. Seeding only ever fills in a symbol that does not already have live data, so a
          slow snapshot response can never stomp a price that is already live, a real ordering bug caught by a unit
          test before it ever had a chance to show up as an occasional flicker during a demo.
        </p>
      </ExplainerSection>

      <ExplainerSection title="One persistent connection, dynamic SUBSCRIBE, not the shared stream manager">
        <p>
          The resilient stream manager the other multi-symbol variant and the trade tape share bakes the subscribed
          stream into the connection URL itself and never sends anything after opening, the right shape for one fixed
          subscription for the connection&apos;s lifetime. This variant&apos;s entire premise is a subscription set
          that changes continuously as the user scrolls, so it connects to Binance&apos;s base <code>/ws</code>{" "}
          endpoint (no stream name in the path) and sends <code>SUBSCRIBE</code>/<code>UNSUBSCRIBE</code> JSON-RPC
          messages over it at any time. A fresh connection has no memory of what was previously subscribed, so every
          successful open (first connect and every reconnect alike) re-issues one SUBSCRIBE covering everything
          currently active, without touching membership.
        </p>
      </ExplainerSection>
    </ExplainerLayout>
  );
}
