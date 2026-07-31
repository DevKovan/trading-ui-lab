import Link from "next/link";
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

export default function OrderBookBenchmarkPage() {
  return (
    <main className="container flex flex-col gap-8 py-8">
      <div>
        <Link href="/benchmark" className="text-sm text-muted-foreground underline underline-offset-2">
          &larr; Benchmark
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight mt-2">Order book: Zustand vs Jotai</h1>
        <p className="text-sm text-muted-foreground">Render cost of a bounded, 20-row order book under synthetic WS load</p>
      </div>

      <ExplainerSection title="TL;DR">
        <p>
          Both variants hold a flat 120 FPS at every load level tested, up to 5,000 msg/sec into a 20-row book, so
          neither ever became the bottleneck. Render cost and memory track each other within a few percent between
          Zustand and Jotai at every rate. Whichever store owns the update, fine-grained subscriptions to individual
          price levels are what keeps this fast, not the choice of Zustand over Jotai or vice versa.
        </p>
      </ExplainerSection>

      <ExplainerSection title="Method">
        <p>
          A local Node WS server (<code>packages/load-generator</code>) emits Binance-shaped depth-update messages at
          a fixed steady rate; each variant is loaded with <code>?bench=1</code>, swapping its feed origin to that
          generator without forking any feed-parsing code. Chromium via Playwright, one 30-second soak per (variant,
          rate) cell after a 5-second warmup, sampling a dev-only perf overlay every 3 seconds for rolling FPS and
          row renders/sec; JS heap read once at the end of the soak. Full methodology and re-run instructions in{" "}
          <a
            className="underline underline-offset-2"
            href="https://github.com/DevKovan/trading-ui-lab/blob/main/BENCHMARK.md"
          >
            BENCHMARK.md
          </a>
          .
        </p>
      </ExplainerSection>

      <ExplainerSection title="Results, production build, 2026-07-31 (mean of 3 runs)">
        <p>
          <code>next build &amp; next start</code>, every cell repeated 3 times. See BENCHMARK.md for how the
          PerfOverlay was made to render in a production build without exposing it on the real deployed site.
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

      <ExplainerSection title="Reading these numbers">
        <p>
          <strong>FPS is a flat 120 across every rate and variant.</strong> This was never a question this benchmark
          expected to move: rAF-batched WS ingestion and per-row fine-grained subscriptions both do their job, so the
          UI thread never falls behind even at 5,000 msg/sec into a 20-row bounded book.
        </p>
        <p>
          <strong>Row renders/sec moves with load, not with variant</strong> — Zustand and Jotai track each other
          within a few percent at every load level (2089 vs 2145 at 5,000 msg/sec). Both variants apply the same
          rendering technique (one row re-renders only when its own price level changes), so subscription
          granularity is the differentiator, not the state library, and both chose the same granularity.
        </p>
        <p>
          <strong>Renders/sec sub-linearizes above 2,000 msg/sec</strong> — a 10x message-rate increase (500 to
          5,000) only produces a ~2x render-rate increase, <code>frameBatcher.ts</code>&apos;s rAF coalescing
          collapsing multiple diffs in the same frame into one flush, exactly as designed.
        </p>
        <p>
          <strong>Memory is low and shows no runaway growth or trend with load</strong> (9.5-28 MB band across both
          variants and all four rates), production build stripping the dev-only React internals and StrictMode
          bookkeeping that inflated the preliminary dev-mode heap numbers below.
        </p>
        <p>
          <strong>Caveat:</strong> this pass used Playwright&apos;s bundled headless Chromium, not the{" "}
          <code>channel: &quot;chrome&quot;</code> the preliminary dev-mode pass used, so browser choice is a second
          variable changing alongside dev-vs-production, not a clean single-variable swap.
        </p>
      </ExplainerSection>

      <details className="rounded-lg border border-border bg-card p-6">
        <summary className="cursor-pointer text-sm font-medium text-card-foreground">
          Preliminary dev-mode pass (2026-07-27), superseded by the production numbers above
        </summary>
        <div className="mt-4 flex flex-col gap-6 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs [&_code]:text-foreground">
          <p>
            Measured under <code>next dev</code>, not a production build (the overlay only renders outside{" "}
            <code>NODE_ENV=production</code>) — valid for comparing the two variants against each other, not as
            absolute production performance numbers. Single pass, not yet averaged across repeated runs; 30-second
            soak, not the 5-minute window <code>PLAN.md</code> §5 describes.
          </p>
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
          <p>
            <strong>Row renders/sec here is roughly double the production numbers above</strong> (Zustand at 5,000
            msg/sec: 4410 dev vs 2089 production), which tracks React 18 StrictMode invoking a component&apos;s
            render body twice per commit, in dev only — <code>recordRender()</code> counts render-body calls, so a
            roughly 2x dev/production ratio is exactly what StrictMode predicts, not a sign these dev numbers were
            wrong.
          </p>
          <p>
            <strong>JS heap here is much higher</strong> (56-68 MB vs 9.5-28 MB in production), expected given
            production strips dev-only React internals and StrictMode&apos;s extra fiber bookkeeping on top of a
            smaller, minified bundle.
          </p>
        </div>
      </details>
    </main>
  );
}
