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

interface ProductionBenchmarkRow {
  variant: "Zustand" | "Jotai";
  rate: number;
  fpsMean: number;
  fpsMin: number;
  fpsMax: number;
  rendersMean: number;
  rendersMin: number;
  rendersMax: number;
  heapMean: number;
  heapMin: number;
  heapMax: number;
}

// Mirrors BENCHMARK.md's "Production build, averaged over 3 runs" table
// exactly, same single-source-of-truth rationale as ROWS above.
const PRODUCTION_ROWS: ProductionBenchmarkRow[] = [
  { variant: "Zustand", rate: 100, fpsMean: 120.0, fpsMin: 120.0, fpsMax: 120.0, rendersMean: 294.8, rendersMin: 289.2, rendersMax: 300.9, heapMean: 10.9, heapMin: 9.5, heapMax: 13.6 },
  { variant: "Zustand", rate: 500, fpsMean: 120.0, fpsMin: 120.0, fpsMax: 120.0, rendersMean: 1049.8, rendersMin: 1048.8, rendersMax: 1051.0, heapMean: 10.1, heapMin: 9.5, heapMax: 11.3 },
  { variant: "Zustand", rate: 2000, fpsMean: 120.0, fpsMin: 119.9, fpsMax: 120.0, rendersMean: 1872.9, rendersMin: 1856.9, rendersMax: 1889.7, heapMean: 10.5, heapMin: 9.5, heapMax: 11.3 },
  { variant: "Zustand", rate: 5000, fpsMean: 120.0, fpsMin: 120.0, fpsMax: 120.0, rendersMean: 2089.0, rendersMin: 2062.6, rendersMax: 2104.5, heapMean: 19.4, heapMin: 10.7, heapMax: 28.0 },
  { variant: "Jotai", rate: 100, fpsMean: 120.0, fpsMin: 120.0, fpsMax: 120.0, rendersMean: 284.5, rendersMin: 280.4, rendersMax: 288.3, heapMean: 9.5, heapMin: 9.5, heapMax: 9.5 },
  { variant: "Jotai", rate: 500, fpsMean: 120.0, fpsMin: 120.0, fpsMax: 120.0, rendersMean: 1049.5, rendersMin: 1038.8, rendersMax: 1058.6, heapMean: 10.6, heapMin: 9.5, heapMax: 12.8 },
  { variant: "Jotai", rate: 2000, fpsMean: 120.0, fpsMin: 120.0, fpsMax: 120.0, rendersMean: 1846.5, rendersMin: 1838.9, rendersMax: 1856.3, heapMean: 12.4, heapMin: 10.7, heapMax: 14.5 },
  { variant: "Jotai", rate: 5000, fpsMean: 120.0, fpsMin: 120.0, fpsMax: 120.0, rendersMean: 2145.1, rendersMin: 2119.8, rendersMax: 2171.7, heapMean: 14.7, heapMin: 12.1, heapMax: 18.4 },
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
          These dev-mode numbers are kept below for reference; a production-build pass averaged over 3 runs follows
          right after them.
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

      <ExplainerSection title="Results, production build, 2026-07-31 (mean of 3 runs)">
        <p>
          Same method, run against <code>next build &amp; next start</code> instead of <code>next dev</code>, with
          every cell repeated 3 times. See <a className="underline underline-offset-2" href="https://github.com/DevKovan/trading-ui-lab/blob/main/BENCHMARK.md">BENCHMARK.md</a> for
          how the PerfOverlay was made to render in a production build without exposing it on the real deployed
          site.
        </p>
        <ExplainerCard>
          <div className="overflow-x-auto">
            <table
              aria-label="Order book benchmark results, production build, averaged"
              className="w-full min-w-[640px] text-left text-sm"
            >
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Variant</th>
                  <th className="py-2 pr-4 font-medium">Load (msg/sec)</th>
                  <th className="py-2 pr-4 font-medium">Avg FPS (min-max)</th>
                  <th className="py-2 pr-4 font-medium">Row renders/sec (min-max)</th>
                  <th className="py-2 font-medium">JS heap after soak (min-max)</th>
                </tr>
              </thead>
              <tbody>
                {PRODUCTION_ROWS.map((row) => (
                  <tr key={`prod-${row.variant}-${row.rate}`} className="border-b border-border/50 last:border-0">
                    <td className="py-2 pr-4 font-medium text-card-foreground">{row.variant}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">{row.rate.toLocaleString()}</td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">
                      {row.fpsMean.toFixed(1)} ({row.fpsMin.toFixed(1)}-{row.fpsMax.toFixed(1)})
                    </td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">
                      {row.rendersMean.toFixed(1)} ({row.rendersMin.toFixed(1)}-{row.rendersMax.toFixed(1)})
                    </td>
                    <td className="py-2 tabular-nums text-muted-foreground">
                      {row.heapMean.toFixed(1)} MB ({row.heapMin.toFixed(1)}-{row.heapMax.toFixed(1)})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ExplainerCard>
      </ExplainerSection>

      <ExplainerSection title="Production build vs dev mode">
        <p>
          <strong>FPS is unchanged</strong>: still a flat 120 across every rate and variant. This was never a
          dev-vs-production question, and it still isn&apos;t.
        </p>
        <p>
          <strong>Row renders/sec is roughly half the dev-mode number at every rate</strong> (Zustand at 5000
          msg/sec: 4410 dev vs 2089 production), while the sub-linear-with-load shape is unchanged. This tracks
          React 18 StrictMode invoking a component&apos;s render body twice per commit, in dev only.{" "}
          <code>recordRender()</code> counts render-body calls, so a roughly 2x dev/production ratio is exactly what
          StrictMode predicts, not a sign the dev numbers were wrong.
        </p>
        <p>
          <strong>JS heap dropped sharply</strong> (9.5-28 MB here vs 56-68 MB in dev), expected given production
          strips dev-only React internals and StrictMode&apos;s extra fiber bookkeeping on top of a smaller,
          minified bundle. The shape carries over: still no runaway growth or clear trend with load.
        </p>
        <p>
          <strong>Caveat</strong>: this pass used Playwright&apos;s bundled headless Chromium, not the{" "}
          <code>channel: &quot;chrome&quot;</code> the dev-mode pass used, so browser choice is a second variable
          changing alongside dev-vs-production here, not a clean single-variable swap.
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
          visible rather than hidden behind one number. Not measured in this pass: sessions longer than 20 seconds, a
          genuinely fast fling, or a production build (this pass ran under <code>next dev</code> so the PerfOverlay
          renders; see the production-build pass below for that follow-up).
        </p>
      </ExplainerSection>

      <ExplainerSection title="Results, production build, 2026-07-31">
        <p>
          Same harness, moved to <code>next build &amp; next start</code>. This comparison was never actually
          blocked on dev mode for a real reason (both live pages connect straight to Binance regardless of build
          mode); the only thing dev mode bought was the PerfOverlay rendering at all, which the same{" "}
          <code>benchMode</code> flag documented in the order book section above now unblocks. One methodology
          change alongside the build switch: &quot;scrolling&quot; is now a fixed, scripted scroll (6 mouse-wheel
          bursts of 800px with a 600ms pause between each) instead of an ad hoc organic session, so the two runs are
          directly comparable to each other, at the cost of covering less list distance than the original session
          did.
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

      <ExplainerSection title="Production build vs dev mode">
        <p>
          <strong>Basically the same, as expected, for variant A</strong>: still a flat ~1 msg/sec regardless of
          phase, bytes/sec in the same rough band (10-13 KB/sec here vs 14-16 KB/sec before, within the run-to-run
          variance already called out above, not a production-build effect). A combined firehose stream&apos;s cost
          is flat and scroll-independent under a production build too, exactly as it should be for a comparison that
          was never really about dev vs. production.
        </p>
        <p>
          <strong>Variant B is still far cheaper than A at rest</strong> (328-562 B/sec vs 11,170-12,896 B/sec here),
          consistent with the dev-mode finding.
        </p>
        <p>
          <strong>SUBSCRIBE/UNSUBSCRIBE churn is identical between the two production runs</strong> (133 symbols
          subscribed, 125 unsubscribed, both times), a direct consequence of the scripted scroll being
          deterministic, unlike the dev pass&apos;s organic session. The lower absolute count compared to the dev
          pass (133 here vs 390-642 there) reflects that smaller scripted scroll distance, not a production-build
          effect.
        </p>
      </ExplainerSection>
    </main>
  );
}
