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
            <table className="w-full min-w-[480px] text-left text-sm">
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
    </main>
  );
}
