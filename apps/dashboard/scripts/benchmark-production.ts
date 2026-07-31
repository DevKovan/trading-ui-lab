/**
 * Standalone production-build benchmark harness (not part of the e2e
 * suite — run manually via `pnpm --filter @trading-ui-lab/dashboard run
 * benchmark:production`, never in CI). Lives here rather than under
 * packages/load-generator because it needs to drive `next build`/`next
 * start` for this app specifically; it imports the load generator as a
 * workspace dependency instead of re-implementing it.
 *
 * Follows the exact method BENCHMARK.md already documents for the
 * order-book comparison (`?bench=1` + load-generator + PerfOverlay, 5s
 * warmup, 30s soak, sample every 3s) but against `next build && next
 * start` instead of `next dev`, and repeats every (variant, rate) cell 3
 * times instead of once. It also re-runs the multi-symbol network-cost
 * comparison against the production server (that comparison never
 * depended on `next dev` other than needing the PerfOverlay to render —
 * see next.config.mjs's `benchMode` CSP flag and
 * packages/shared-ui/src/renderStats.ts's isPerfTrackingEnabled).
 *
 * Prints a JSON result object to stdout; BENCHMARK.md and the /benchmark
 * page are updated by hand from that output, same as the original dev-mode
 * pass.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium, type Browser, type Page } from "@playwright/test";
import { startLoadGeneratorServer, type LoadGeneratorServer } from "@trading-ui-lab/load-generator";

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;
const LOAD_GEN_PORT = 18787;

const ORDER_BOOK_VARIANTS = [
  { key: "zustand", label: "Zustand" },
  { key: "jotai", label: "Jotai" },
] as const;
const RATES = [100, 500, 2000, 5000] as const;
const ORDER_BOOK_RUNS = 3;
const WARMUP_MS = 5_000;
const SOAK_MS = 30_000;
const SAMPLE_INTERVAL_MS = 3_000;

const MULTI_SYMBOL_VARIANTS = [
  { key: "virtualized", label: "A (firehose)" },
  { key: "windowed", label: "B (windowed)" },
] as const;
const MULTI_SYMBOL_RUNS = 2;
const MULTI_SYMBOL_WARMUP_MS = 5_000;
const MULTI_SYMBOL_WINDOW_MS = 20_000;
const SCROLL_BURST_COUNT = 6;
const SCROLL_BURST_PAUSE_MS = 600;

interface OrderBookSample {
  fps: number;
  rendersPerSec: number;
}

interface OrderBookCellResult {
  variant: string;
  rate: number;
  fpsMean: number;
  fpsMin: number;
  fpsMax: number;
  rendersPerSecMean: number;
  rendersPerSecMin: number;
  rendersPerSecMax: number;
  heapMbMean: number;
  heapMbMin: number;
  heapMbMax: number;
  runs: number;
}

interface MultiSymbolRunResult {
  variant: string;
  phase: "At rest" | "Scrolling";
  run: number;
  msgsPerSec: number;
  bytesPerSec: number;
  subscribeFrames: number | null;
  unsubscribeFrames: number | null;
  symbolsSubscribed: number | null;
  symbolsUnsubscribed: number | null;
}

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

async function waitForServerReady(url: string, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status < 500) return;
    } catch {
      // not up yet
    }
    await sleep(500);
  }
  throw new Error(`Server at ${url} did not become ready within ${timeoutMs}ms`);
}

function buildProductionBench(): void {
  console.log("[benchmark] Building production bundle with NEXT_PUBLIC_BENCH_MODE=1 ...");
  const result = spawnSync("pnpm", ["exec", "next", "build"], {
    cwd: process.cwd(),
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_BENCH_MODE: "1" },
  });
  if (result.status !== 0) {
    throw new Error(`next build failed with exit code ${result.status}`);
  }
}

function startProductionServer(): ChildProcess {
  console.log(`[benchmark] Starting production server on :${PORT} ...`);
  const child = spawn("pnpm", ["exec", "next", "start", "-p", String(PORT)], {
    cwd: process.cwd(),
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_BENCH_MODE: "1" },
  });
  return child;
}

async function readOverlay(page: Page): Promise<OrderBookSample> {
  const text = await page.getByRole("status", { name: "Performance overlay" }).innerText();
  const fpsMatch = text.match(/FPS:\s*(\d+)/);
  const renderMatch = text.match(/Row renders\/s:\s*(\d+)/);
  return {
    fps: fpsMatch ? Number(fpsMatch[1]) : 0,
    rendersPerSec: renderMatch ? Number(renderMatch[1]) : 0,
  };
}

async function measureOrderBookRun(
  browser: Browser,
  variantKey: string,
): Promise<{ fps: number; rendersPerSec: number; heapMb: number }> {
  const page = await browser.newPage();
  await page.goto(`${BASE_URL}/orderbook/${variantKey}/live?bench=1`);
  await page.getByText("LIVE", { exact: true }).first().waitFor({ timeout: 20_000 });
  await sleep(WARMUP_MS);

  const samples: OrderBookSample[] = [];
  const soakDeadline = Date.now() + SOAK_MS;
  while (Date.now() < soakDeadline) {
    await sleep(SAMPLE_INTERVAL_MS);
    samples.push(await readOverlay(page));
  }

  const heapBytes = await page.evaluate(() => {
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    return mem ? mem.usedJSHeapSize : 0;
  });

  await page.close();
  return {
    fps: mean(samples.map((s) => s.fps)),
    rendersPerSec: mean(samples.map((s) => s.rendersPerSec)),
    heapMb: heapBytes / (1024 * 1024),
  };
}

async function runOrderBookBenchmark(browser: Browser): Promise<OrderBookCellResult[]> {
  const results: OrderBookCellResult[] = [];

  for (const rate of RATES) {
    console.log(`[benchmark] Order book: starting load generator at ${rate} msg/sec`);
    const server: LoadGeneratorServer = await startLoadGeneratorServer({
      port: LOAD_GEN_PORT,
      rateMsgPerSec: rate,
    });

    try {
      for (const variant of ORDER_BOOK_VARIANTS) {
        const runs: { fps: number; rendersPerSec: number; heapMb: number }[] = [];
        for (let i = 0; i < ORDER_BOOK_RUNS; i++) {
          console.log(`[benchmark] Order book: ${variant.label} @ ${rate} msg/sec, run ${i + 1}/${ORDER_BOOK_RUNS}`);
          runs.push(await measureOrderBookRun(browser, variant.key));
        }
        const fpsValues = runs.map((r) => r.fps);
        const renderValues = runs.map((r) => r.rendersPerSec);
        const heapValues = runs.map((r) => r.heapMb);
        results.push({
          variant: variant.label,
          rate,
          fpsMean: mean(fpsValues),
          fpsMin: Math.min(...fpsValues),
          fpsMax: Math.max(...fpsValues),
          rendersPerSecMean: mean(renderValues),
          rendersPerSecMin: Math.min(...renderValues),
          rendersPerSecMax: Math.max(...renderValues),
          heapMbMean: mean(heapValues),
          heapMbMin: Math.min(...heapValues),
          heapMbMax: Math.max(...heapValues),
          runs: ORDER_BOOK_RUNS,
        });
      }
    } finally {
      await server.close();
    }
  }

  return results;
}

async function measureMultiSymbolPhase(
  browser: Browser,
  variant: (typeof MULTI_SYMBOL_VARIANTS)[number],
  phase: "At rest" | "Scrolling",
  run: number,
): Promise<MultiSymbolRunResult> {
  const page = await browser.newPage();

  let totalBytes = 0;
  let messageCount = 0;
  let subscribeFrames: number | null = variant.key === "windowed" ? 0 : null;
  let unsubscribeFrames: number | null = variant.key === "windowed" ? 0 : null;
  let symbolsSubscribed: number | null = variant.key === "windowed" ? 0 : null;
  let symbolsUnsubscribed: number | null = variant.key === "windowed" ? 0 : null;

  let measuring = false;

  page.on("websocket", (ws) => {
    if (!ws.url().includes("data-stream.binance.vision")) return;

    // Received frames are the server's data ticks: they drive messages/sec
    // and bytes/sec, the network-cost numbers this comparison is about.
    ws.on("framereceived", (frame) => {
      if (!measuring) return;
      const text = typeof frame.payload === "string" ? frame.payload : frame.payload.toString("utf-8");
      totalBytes += Buffer.byteLength(text, "utf-8");
      messageCount += 1;
    });

    // Sent frames are variant B's SUBSCRIBE/UNSUBSCRIBE control messages —
    // tallied separately, not folded into messages/sec, so that churn
    // from scrolling doesn't distort the received-data-volume comparison.
    ws.on("framesent", (frame) => {
      if (!measuring) return;
      const text = typeof frame.payload === "string" ? frame.payload : frame.payload.toString("utf-8");
      try {
        const parsed = JSON.parse(text) as { method?: string; params?: unknown[] };
        if (parsed.method === "SUBSCRIBE" && Array.isArray(parsed.params)) {
          subscribeFrames = (subscribeFrames ?? 0) + 1;
          symbolsSubscribed = (symbolsSubscribed ?? 0) + parsed.params.length;
        } else if (parsed.method === "UNSUBSCRIBE" && Array.isArray(parsed.params)) {
          unsubscribeFrames = (unsubscribeFrames ?? 0) + 1;
          symbolsUnsubscribed = (symbolsUnsubscribed ?? 0) + parsed.params.length;
        }
      } catch {
        // not a JSON control frame, ignore for subscribe/unsubscribe counting
      }
    });
  });

  await page.goto(`${BASE_URL}/multi-symbol/${variant.key}/live`);
  await page.getByText("LIVE", { exact: true }).first().waitFor({ timeout: 20_000 });
  await page.getByRole("table", { name: "Symbol prices" }).waitFor({ timeout: 20_000 });
  await sleep(MULTI_SYMBOL_WARMUP_MS);

  measuring = true;
  totalBytes = 0;
  messageCount = 0;
  subscribeFrames = variant.key === "windowed" ? 0 : null;
  unsubscribeFrames = variant.key === "windowed" ? 0 : null;
  symbolsSubscribed = variant.key === "windowed" ? 0 : null;
  symbolsUnsubscribed = variant.key === "windowed" ? 0 : null;

  const windowStart = Date.now();
  if (phase === "At rest") {
    await sleep(MULTI_SYMBOL_WINDOW_MS);
  } else {
    const list = page.getByRole("table", { name: "Symbol prices" });
    await list.hover();
    for (let i = 0; i < SCROLL_BURST_COUNT; i++) {
      await page.mouse.wheel(0, 800);
      await sleep(SCROLL_BURST_PAUSE_MS);
    }
    const remaining = MULTI_SYMBOL_WINDOW_MS - (Date.now() - windowStart);
    if (remaining > 0) await sleep(remaining);
  }
  const elapsedSec = (Date.now() - windowStart) / 1000;
  measuring = false;

  await page.close();

  return {
    variant: variant.label,
    phase,
    run,
    msgsPerSec: messageCount / elapsedSec,
    bytesPerSec: totalBytes / elapsedSec,
    subscribeFrames,
    unsubscribeFrames,
    symbolsSubscribed,
    symbolsUnsubscribed,
  };
}

async function runMultiSymbolBenchmark(browser: Browser): Promise<MultiSymbolRunResult[]> {
  const results: MultiSymbolRunResult[] = [];
  for (const variant of MULTI_SYMBOL_VARIANTS) {
    for (const phase of ["At rest", "Scrolling"] as const) {
      for (let run = 1; run <= MULTI_SYMBOL_RUNS; run++) {
        console.log(`[benchmark] Multi-symbol: ${variant.label} / ${phase} / run ${run}`);
        results.push(await measureMultiSymbolPhase(browser, variant, phase, run));
      }
    }
  }
  return results;
}

async function main(): Promise<void> {
  buildProductionBench();
  const server = startProductionServer();

  try {
    await waitForServerReady(BASE_URL, 30_000);
    const browser = await chromium.launch({ headless: true });
    try {
      const orderBook = await runOrderBookBenchmark(browser);
      const multiSymbol = await runMultiSymbolBenchmark(browser);
      console.log("\n[benchmark] RESULTS_JSON_START");
      console.log(JSON.stringify({ orderBook, multiSymbol }, null, 2));
      console.log("[benchmark] RESULTS_JSON_END");
    } finally {
      await browser.close();
    }
  } finally {
    server.kill("SIGTERM");
    await sleep(500);
  }
}

main().catch((err) => {
  console.error("[benchmark] FAILED:", err);
  process.exitCode = 1;
});
