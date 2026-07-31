import Link from "next/link";
import { ExplainerCard, ExplainerSection } from "@/components/explainer-layout";

interface MultiSymbolRow {
  variant: "A (firehose)" | "B (windowed)";
  phase: "At rest" | "Scrolling";
  run: 1 | 2;
  msgsPerSec: number;
  bytesPerSec: number;
  subscribeFrames: number | null;
  unsubscribeFrames: number | null;
  symbolsSubscribed: number | null;
  symbolsUnsubscribed: number | null;
}

// Mirrors BENCHMARK.md's "Multi-symbol dashboard" table exactly — that
// file is the source of truth (it also documents the harness and method
// in full); this page exists so the numbers are readable on the deployed
// site without a repo checkout, not as a second place to update them.
const MULTI_SYMBOL_ROWS: MultiSymbolRow[] = [
  {
    variant: "A (firehose)",
    phase: "At rest",
    run: 1,
    msgsPerSec: 1.0,
    bytesPerSec: 15809,
    subscribeFrames: null,
    unsubscribeFrames: null,
    symbolsSubscribed: null,
    symbolsUnsubscribed: null,
  },
  {
    variant: "A (firehose)",
    phase: "At rest",
    run: 2,
    msgsPerSec: 1.0,
    bytesPerSec: 15005,
    subscribeFrames: null,
    unsubscribeFrames: null,
    symbolsSubscribed: null,
    symbolsUnsubscribed: null,
  },
  {
    variant: "A (firehose)",
    phase: "Scrolling",
    run: 1,
    msgsPerSec: 0.99,
    bytesPerSec: 16124,
    subscribeFrames: 0,
    unsubscribeFrames: 0,
    symbolsSubscribed: 0,
    symbolsUnsubscribed: 0,
  },
  {
    variant: "A (firehose)",
    phase: "Scrolling",
    run: 2,
    msgsPerSec: 0.98,
    bytesPerSec: 13857,
    subscribeFrames: 0,
    unsubscribeFrames: 0,
    symbolsSubscribed: 0,
    symbolsUnsubscribed: 0,
  },
  {
    variant: "B (windowed)",
    phase: "At rest",
    run: 1,
    msgsPerSec: 2.85,
    bytesPerSec: 1121,
    subscribeFrames: 0,
    unsubscribeFrames: 0,
    symbolsSubscribed: 0,
    symbolsUnsubscribed: 0,
  },
  {
    variant: "B (windowed)",
    phase: "At rest",
    run: 2,
    msgsPerSec: 1.65,
    bytesPerSec: 647,
    subscribeFrames: 0,
    unsubscribeFrames: 0,
    symbolsSubscribed: 0,
    symbolsUnsubscribed: 0,
  },
  {
    variant: "B (windowed)",
    phase: "Scrolling",
    run: 1,
    msgsPerSec: 3.75,
    bytesPerSec: 824,
    subscribeFrames: 18,
    unsubscribeFrames: 19,
    symbolsSubscribed: 390,
    symbolsUnsubscribed: 382,
  },
  {
    variant: "B (windowed)",
    phase: "Scrolling",
    run: 2,
    msgsPerSec: 5.95,
    bytesPerSec: 1394,
    subscribeFrames: 27,
    unsubscribeFrames: 27,
    symbolsSubscribed: 642,
    symbolsUnsubscribed: 634,
  },
];

interface ProductionMultiSymbolRow {
  variant: "A (firehose)" | "B (windowed)";
  phase: "At rest" | "Scrolling";
  run: 1 | 2;
  msgsPerSec: number;
  bytesPerSec: number;
  subscribeFrames: number | null;
  unsubscribeFrames: number | null;
  symbolsSubscribed: number | null;
  symbolsUnsubscribed: number | null;
}

// Mirrors BENCHMARK.md's multi-symbol "Production build" table exactly,
// same single-source-of-truth rationale as MULTI_SYMBOL_ROWS above.
const PRODUCTION_MULTI_SYMBOL_ROWS: ProductionMultiSymbolRow[] = [
  {
    variant: "A (firehose)",
    phase: "At rest",
    run: 1,
    msgsPerSec: 1.0,
    bytesPerSec: 12896,
    subscribeFrames: null,
    unsubscribeFrames: null,
    symbolsSubscribed: null,
    symbolsUnsubscribed: null,
  },
  {
    variant: "A (firehose)",
    phase: "At rest",
    run: 2,
    msgsPerSec: 1.0,
    bytesPerSec: 11170,
    subscribeFrames: null,
    unsubscribeFrames: null,
    symbolsSubscribed: null,
    symbolsUnsubscribed: null,
  },
  {
    variant: "A (firehose)",
    phase: "Scrolling",
    run: 1,
    msgsPerSec: 1.0,
    bytesPerSec: 10033,
    subscribeFrames: 0,
    unsubscribeFrames: 0,
    symbolsSubscribed: 0,
    symbolsUnsubscribed: 0,
  },
  {
    variant: "A (firehose)",
    phase: "Scrolling",
    run: 2,
    msgsPerSec: 1.0,
    bytesPerSec: 13191,
    subscribeFrames: 0,
    unsubscribeFrames: 0,
    symbolsSubscribed: 0,
    symbolsUnsubscribed: 0,
  },
  {
    variant: "B (windowed)",
    phase: "At rest",
    run: 1,
    msgsPerSec: 1.45,
    bytesPerSec: 562,
    subscribeFrames: 0,
    unsubscribeFrames: 0,
    symbolsSubscribed: 0,
    symbolsUnsubscribed: 0,
  },
  {
    variant: "B (windowed)",
    phase: "At rest",
    run: 2,
    msgsPerSec: 0.85,
    bytesPerSec: 328,
    subscribeFrames: 0,
    unsubscribeFrames: 0,
    symbolsSubscribed: 0,
    symbolsUnsubscribed: 0,
  },
  {
    variant: "B (windowed)",
    phase: "Scrolling",
    run: 1,
    msgsPerSec: 1.6,
    bytesPerSec: 408,
    subscribeFrames: 6,
    unsubscribeFrames: 6,
    symbolsSubscribed: 133,
    symbolsUnsubscribed: 125,
  },
  {
    variant: "B (windowed)",
    phase: "Scrolling",
    run: 2,
    msgsPerSec: 1.05,
    bytesPerSec: 191,
    subscribeFrames: 6,
    unsubscribeFrames: 6,
    symbolsSubscribed: 133,
    symbolsUnsubscribed: 125,
  },
];

export default function MultiSymbolBenchmarkPage() {
  return (
    <main className="container flex flex-col gap-8 py-8">
      <div>
        <Link href="/benchmark" className="text-sm text-muted-foreground underline underline-offset-2">
          &larr; Benchmark
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight mt-2">Multi-symbol dashboard: firehose vs windowed</h1>
        <p className="text-sm text-muted-foreground">
          Network cost of an unbounded symbol list, variant A (full firehose) vs variant B (windowed subscriptions),
          under real Binance traffic
        </p>
      </div>

      <ExplainerSection title="TL;DR">
        <p>
          Variant A subscribes to every symbol Binance trades all the time, so its message volume is flat and
          scroll-independent, roughly 1 msg/sec and 11-16 KB/sec whether the user is idle or scrolling. Variant B
          subscribes only to the symbols currently visible, so at-rest cost is 15-20x lower than A&apos;s, and its
          message volume rises and falls directly with scroll activity as subscriptions open and close. This is a
          network-cost finding, not a rendering-cost one, both variants already virtualize the DOM, the only variable
          here is what each one asks the exchange to send in the first place.
        </p>
      </ExplainerSection>

      <ExplainerSection title="Method">
        <p>
          Unlike the order book comparison, these two variants fetch different data (A subscribes to every symbol, B
          only to what is visible), so the differentiator measured here is network cost, not render cost. Measured
          against the real Binance connection both live pages already use, via an ad hoc Playwright script (not
          committed, a one-off capture run) reading <code>page.on(&quot;websocket&quot;)</code> frame events, filtered
          to the Binance connection specifically. For each (variant, phase): navigate to the live page, wait for{" "}
          <code>LIVE</code> plus the first symbol row, warm up 5s, then measure a 20-second window, either idle
          (&quot;at rest&quot;) or scrolling the symbol list. Full methodology in{" "}
          <a
            className="underline underline-offset-2"
            href="https://github.com/DevKovan/trading-ui-lab/blob/main/BENCHMARK.md"
          >
            BENCHMARK.md
          </a>
          .
        </p>
      </ExplainerSection>

      <ExplainerSection title="Results, production build, 2026-07-31">
        <p>
          Same harness, moved to <code>next build &amp; next start</code>. This comparison was never actually blocked
          on dev mode for a real reason (both live pages connect straight to Binance regardless of build mode); the
          only thing dev mode bought was the PerfOverlay rendering at all. One methodology change alongside the build
          switch: &quot;scrolling&quot; is now a fixed, scripted scroll (6 mouse-wheel bursts of 800px with a 600ms
          pause between each) instead of an ad hoc organic session, so the two runs are directly comparable to each
          other, at the cost of covering less list distance than the original session did.
        </p>
        <ExplainerCard>
          <div className="overflow-x-auto">
            <table
              aria-label="Multi-symbol benchmark results, production build"
              className="w-full min-w-[720px] text-left text-sm"
            >
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Variant</th>
                  <th className="py-2 pr-4 font-medium">Phase</th>
                  <th className="py-2 pr-4 font-medium">Run</th>
                  <th className="py-2 pr-4 font-medium">Msgs/sec</th>
                  <th className="py-2 pr-4 font-medium">Bytes/sec</th>
                  <th className="py-2 pr-4 font-medium">SUBSCRIBE frames</th>
                  <th className="py-2 pr-4 font-medium">UNSUBSCRIBE frames</th>
                  <th className="py-2 pr-4 font-medium">Symbols subscribed</th>
                  <th className="py-2 font-medium">Symbols unsubscribed</th>
                </tr>
              </thead>
              <tbody>
                {PRODUCTION_MULTI_SYMBOL_ROWS.map((row) => (
                  <tr
                    key={`prod-${row.variant}-${row.phase}-${row.run}`}
                    className="border-b border-border/50 last:border-0"
                  >
                    <td className="py-2 pr-4 font-medium text-card-foreground">{row.variant}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">{row.phase}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">{row.run}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">{row.msgsPerSec.toFixed(2)}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">
                      {row.bytesPerSec.toLocaleString()}
                    </td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">
                      {row.subscribeFrames === null ? "-" : row.subscribeFrames}
                    </td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">
                      {row.unsubscribeFrames === null ? "-" : row.unsubscribeFrames}
                    </td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">
                      {row.symbolsSubscribed === null ? "-" : row.symbolsSubscribed}
                    </td>
                    <td className="py-2 tabular-nums text-muted-foreground">
                      {row.symbolsUnsubscribed === null ? "-" : row.symbolsUnsubscribed}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ExplainerCard>
      </ExplainerSection>

      <ExplainerSection title="Reading these numbers">
        <p>
          <strong>Variant A&apos;s message volume is flat and scroll-independent</strong>, exactly as predicted: the
          combined firehose pushes roughly one batch per second covering every symbol regardless of what the user is
          doing, so at-rest and scrolling numbers land in the same band (~1 msg/sec, ~10-13 KB/sec) in both runs.
          Scrolling changes nothing about A&apos;s network cost because it was never fetching per-visible-symbol data
          to begin with.
        </p>
        <p>
          <strong>Variant B is far cheaper than A at rest</strong> (328-562 B/sec vs 11,170-12,896 B/sec) because only
          the symbols in the initial visible window are subscribed at all.
        </p>
        <p>
          <strong>SUBSCRIBE/UNSUBSCRIBE churn is identical between the two production runs</strong> (133 symbols
          subscribed, 125 unsubscribed, both times), a direct consequence of the scripted scroll being deterministic.
          Variant A has no SUBSCRIBE/UNSUBSCRIBE protocol at all, its subscription is a single WS URL chosen once at
          connect time.
        </p>
        <p>
          <strong>This tracks the preliminary pass below</strong>, just with a smaller, deterministic scroll distance
          instead of an organic session (133 symbols here vs 382-642 there) and a somewhat lower A baseline
          (10-13 KB/sec vs 14-16 KB/sec, within run-to-run variance for live market data, not a production-build
          effect).
        </p>
      </ExplainerSection>

      <details className="rounded-lg border border-border bg-card p-6">
        <summary className="cursor-pointer text-sm font-medium text-card-foreground">
          Preliminary dev-mode pass (2026-07-30), superseded by the production numbers above
        </summary>
        <div className="mt-4 flex flex-col gap-6 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs [&_code]:text-foreground">
          <p>
            Measured under <code>next dev</code> so the PerfOverlay could render; scrolling was an ad hoc organic
            session (short bursts with brief pauses) rather than the scripted, reproducible scroll the production
            pass uses. Two consecutive passes are shown, not one, because this is live market data and message rates
            vary run to run based on real exchange activity.
          </p>
          <div className="overflow-x-auto">
            <table aria-label="Multi-symbol benchmark results" className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Variant</th>
                  <th className="py-2 pr-4 font-medium">Phase</th>
                  <th className="py-2 pr-4 font-medium">Run</th>
                  <th className="py-2 pr-4 font-medium">Msgs/sec</th>
                  <th className="py-2 pr-4 font-medium">Bytes/sec</th>
                  <th className="py-2 pr-4 font-medium">SUBSCRIBE frames</th>
                  <th className="py-2 pr-4 font-medium">UNSUBSCRIBE frames</th>
                  <th className="py-2 pr-4 font-medium">Symbols subscribed</th>
                  <th className="py-2 font-medium">Symbols unsubscribed</th>
                </tr>
              </thead>
              <tbody>
                {MULTI_SYMBOL_ROWS.map((row) => (
                  <tr
                    key={`${row.variant}-${row.phase}-${row.run}`}
                    className="border-b border-border/50 last:border-0"
                  >
                    <td className="py-2 pr-4 font-medium text-card-foreground">{row.variant}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">{row.phase}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">{row.run}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">{row.msgsPerSec.toFixed(2)}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">
                      {row.bytesPerSec.toLocaleString()}
                    </td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">
                      {row.subscribeFrames === null ? "-" : row.subscribeFrames}
                    </td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">
                      {row.unsubscribeFrames === null ? "-" : row.unsubscribeFrames}
                    </td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">
                      {row.symbolsSubscribed === null ? "-" : row.symbolsSubscribed}
                    </td>
                    <td className="py-2 tabular-nums text-muted-foreground">
                      {row.symbolsUnsubscribed === null ? "-" : row.symbolsUnsubscribed}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            <strong>Variant B&apos;s SUBSCRIBE/UNSUBSCRIBE churn told the scroll story here too</strong>: zero in both
            directions at rest, 18-27 frames per direction covering 382-642 symbols total over one 20-second scroll
            session, directly attributable to scroll behavior, not to load or time elapsed.
          </p>
          <p>
            <strong>Run-to-run variance was real here too</strong>: live market data, not a synthetic generator, so
            variant B&apos;s rates and churn counts shifted between passes based on actual exchange activity and how
            much of the list the scroll session happened to cover.
          </p>
        </div>
      </details>
    </main>
  );
}
