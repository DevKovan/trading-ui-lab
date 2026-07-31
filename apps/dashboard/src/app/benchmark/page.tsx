import { ExplainerCard, ExplainerSection } from "@/components/explainer-layout";

interface BenchmarkRow {
  variant: "Zustand" | "Jotai";
  rate: number;
  fps: number;
  rendersPerSec: number;
  heapMb: number;
}

// Mirrors BENCHMARK.md's order-book table exactly — that file is the
// source of truth (it also documents the harness and method in full);
// this page exists so the numbers are readable on the deployed site
// without a repo checkout, not as a second place to update them.
const ROWS: BenchmarkRow[] = [
  { variant: "Zustand", rate: 100, fps: 119.9, rendersPerSec: 585, heapMb: 58.7 },
  { variant: "Zustand", rate: 500, fps: 119.8, rendersPerSec: 2175, heapMb: 57.9 },
  { variant: "Zustand", rate: 2000, fps: 120.0, rendersPerSec: 3812, heapMb: 56.1 },
  { variant: "Zustand", rate: 5000, fps: 120.0, rendersPerSec: 4410, heapMb: 64.3 },
  { variant: "Jotai", rate: 100, fps: 120.0, rendersPerSec: 584, heapMb: 61.8 },
  { variant: "Jotai", rate: 500, fps: 119.8, rendersPerSec: 2160, heapMb: 64.5 },
  { variant: "Jotai", rate: 2000, fps: 120.0, rendersPerSec: 3819, heapMb: 67.5 },
  { variant: "Jotai", rate: 5000, fps: 120.0, rendersPerSec: 4546, heapMb: 58.3 },
];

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

// Mirrors BENCHMARK.md's "Multi-symbol dashboard" table exactly, same
// single-source-of-truth rationale as the order-book table above.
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

export default function BenchmarkPage() {
  return (
    <main className="container flex flex-col gap-8 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Benchmark</h1>
        <p className="text-sm text-muted-foreground">Order book: Zustand vs Jotai under synthetic WS load</p>
      </div>

      <ExplainerSection title="Method">
        <p>
          A local Node WS server (<code>packages/load-generator</code>) emits Binance-shaped depth-update messages at
          a fixed steady rate; each order book variant is loaded with <code>?bench=1</code>, which swaps its feed
          origin to that generator without forking any feed-parsing code. Chromium via Playwright, one 30-second
          soak per (variant, rate) cell after a 5-second warmup, sampling a dev-only perf overlay every 3 seconds for
          rolling FPS and row renders/sec; JS heap read once at the end of the soak.
        </p>
        <p>
          Measured under <code>next dev</code>, not a production build (the overlay only renders outside{" "}
          <code>NODE_ENV=production</code>) — valid for comparing the two variants against each other, not as
          absolute production performance numbers. Single pass, not yet averaged across repeated runs; 30-second
          soak, not the 5-minute window <code>PLAN.md</code> §5 describes. Full methodology and re-run instructions
          in <a className="underline underline-offset-2" href="https://github.com/DevKovan/trading-ui-lab/blob/main/BENCHMARK.md">BENCHMARK.md</a>.
        </p>
      </ExplainerSection>

      <ExplainerSection title="Results — 2026-07-27">
        <ExplainerCard>
          <div className="overflow-x-auto">
            <table aria-label="Order book benchmark results" className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Variant</th>
                  <th className="py-2 pr-4 font-medium">Load (msg/sec)</th>
                  <th className="py-2 pr-4 font-medium">Avg FPS</th>
                  <th className="py-2 pr-4 font-medium">Row renders/sec</th>
                  <th className="py-2 font-medium">JS heap after soak</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={`${row.variant}-${row.rate}`} className="border-b border-border/50 last:border-0">
                    <td className="py-2 pr-4 font-medium text-card-foreground">{row.variant}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">{row.rate.toLocaleString()}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">{row.fps.toFixed(1)}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">{row.rendersPerSec.toLocaleString()}</td>
                    <td className="py-2 tabular-nums text-muted-foreground">{row.heapMb.toFixed(1)} MB</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ExplainerCard>
      </ExplainerSection>

      <ExplainerSection title="Reading these numbers">
        <p>
          <strong>FPS never drops</strong> in either variant at any load level up to 5000 msg/sec — rAF-batched WS
          ingestion and per-row fine-grained subscriptions both do their job, so the UI thread never falls behind
          even at 5000 msg/sec into a 20-row bounded book.
        </p>
        <p>
          <strong>Row renders/sec moves with load, not with variant</strong> — Zustand and Jotai track each other
          within a few percent at every load level (4410 vs 4546 at 5000 msg/sec). Both variants apply the same
          rendering technique (one row re-renders only when its own price level changes), so subscription
          granularity is the differentiator, not the state library, and both chose the same granularity.
        </p>
        <p>
          <strong>Renders/sec sub-linearizes above 2000 msg/sec</strong> — a 10x message-rate increase (500 to 5000)
          only produces a ~2x render-rate increase for Zustand, <code>frameBatcher.ts</code>&apos;s rAF coalescing
          collapsing multiple diffs in the same frame into one flush, exactly as designed.
        </p>
        <p>
          <strong>Memory shows no runaway growth or trend with load</strong> (56-68 MB band across both variants and
          all four rates) — a sanity check against gross leaks over a 30-second window, not a long-run
          memory-stability claim.
        </p>
      </ExplainerSection>

      <div>
        <h2 className="text-xl font-semibold tracking-tight">Multi-symbol dashboard: firehose vs windowed</h2>
        <p className="text-sm text-muted-foreground">
          Variant A (react-window, full firehose) vs variant B (windowed subscriptions) under real Binance traffic
        </p>
      </div>

      <ExplainerSection title="Method">
        <p>
          Unlike the order book comparison, these two variants fetch different data (A subscribes to every symbol,
          B only to what is visible), so the differentiator measured here is network cost, not render cost. Measured
          against the real Binance connection both live pages already use, via an ad hoc Playwright script (not
          committed, a one-off capture run) reading <code>page.on(&quot;websocket&quot;)</code> frame events, filtered
          to the Binance connection specifically.
        </p>
        <p>
          For each (variant, phase): navigate to the live page, wait for <code>LIVE</code> plus the first symbol row,
          warm up 5s, then measure a 20-second window, either idle (&quot;at rest&quot;) or continuously scrolling the
          symbol list in short bursts with brief pauses (long enough for variant B&apos;s 300ms subscription
          debounce to actually settle and fire). For variant B, every sent SUBSCRIBE/UNSUBSCRIBE frame during the
          scroll window is parsed for its actual symbol count. Two consecutive passes are shown, not one, because
          this is live market data and message rates vary run to run based on real exchange activity. Full
          methodology in{" "}
          <a
            className="underline underline-offset-2"
            href="https://github.com/DevKovan/trading-ui-lab/blob/main/BENCHMARK.md"
          >
            BENCHMARK.md
          </a>
          .
        </p>
      </ExplainerSection>

      <ExplainerSection title="Results, 2026-07-30">
        <ExplainerCard>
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
        </ExplainerCard>
      </ExplainerSection>

      <ExplainerSection title="Reading these numbers">
        <p>
          <strong>Variant A&apos;s message volume is flat and scroll-independent</strong>, exactly as predicted: the
          combined firehose pushes roughly one batch per second covering every symbol regardless of what the user is
          doing, so at-rest and scrolling numbers land in the same band (~1 msg/sec, ~14-16 KB/sec) in both runs.
          Scrolling changes nothing about A&apos;s network cost because it was never fetching per-visible-symbol
          data to begin with.
        </p>
        <p>
          <strong>Variant B&apos;s at-rest volume is roughly 15-20x lower than A&apos;s</strong> (0.6-1.1 KB/sec vs
          14-16 KB/sec) because only the symbols in the initial visible window are subscribed at all.
        </p>
        <p>
          <strong>Variant B&apos;s SUBSCRIBE/UNSUBSCRIBE churn is the number that actually tells the scroll
          story</strong>: zero in both directions at rest, 18-27 frames per direction covering 382-642 symbols total
          over one 20-second scroll session. That churn is directly attributable to scroll behavior, not to load or
          time elapsed. Variant A has no SUBSCRIBE/UNSUBSCRIBE protocol at all, its subscription is a single WS URL
          chosen once at connect time.
        </p>
        <p>
          <strong>Run-to-run variance is real</strong>: this is live market data, not a synthetic generator, so
          variant B&apos;s rates and churn counts shift between passes based on actual exchange activity and how much
          of the list the scroll session happened to cover. Two passes are shown specifically so that variance is
          visible rather than hidden behind one number. Not measured: sessions longer than 20 seconds, a genuinely
          fast fling, or a production build (measured under <code>next dev</code> so the PerfOverlay renders).
        </p>
      </ExplainerSection>
    </main>
  );
}
