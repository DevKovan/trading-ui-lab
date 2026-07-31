/**
 * Records an 8-12s muted loop of each variant's live route for the
 * explainer pages and homepage (TASK.md step 3). Standalone script, not
 * part of the e2e suite — run via `pnpm --filter @trading-ui-lab/dashboard
 * run record:videos`.
 *
 * Records against a clean production build (no NEXT_PUBLIC_BENCH_MODE),
 * the same build real visitors get, so the PerfOverlay never appears in
 * these captures. Playwright's own video recording starts the moment a
 * context is created, which includes the WS-connecting phase before the
 * "LIVE" badge appears — this script times that phase itself (no ffprobe
 * available, see the bundled ffmpeg's stripped-down encoder list) and
 * trims it off with ffmpeg, keeping only the live-data portion.
 *
 * Compression uses Playwright's own bundled ffmpeg binary (it ships one
 * for its video recording feature; there's no system `ffmpeg` in this
 * environment) — VP8 is the only encoder that build includes, so output
 * is .webm/VP8, not VP9.
 */
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, existsSync, statSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "@playwright/test";

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;
const RECORD_MS = 10_000;
const OUTPUT_DIR = path.resolve(process.cwd(), "public/media");
const FFMPEG = path.join(process.env.HOME ?? "", "Library/Caches/ms-playwright/ffmpeg-1011/ffmpeg-mac");

interface Capture {
  route: string;
  outName: string;
}

const CAPTURES: Capture[] = [
  { route: "/orderbook/zustand/live", outName: "orderbook-zustand.webm" },
  { route: "/orderbook/jotai/live", outName: "orderbook-jotai.webm" },
  { route: "/multi-symbol/virtualized/live", outName: "multi-symbol-virtualized.webm" },
  { route: "/multi-symbol/windowed/live", outName: "multi-symbol-windowed.webm" },
];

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

function probeDurationSeconds(file: string): number {
  try {
    execFileSync(FFMPEG, ["-i", file], { stdio: ["ignore", "pipe", "pipe"] });
    throw new Error("ffmpeg -i unexpectedly succeeded without output");
  } catch (err) {
    const stderr = String((err as { stderr?: Buffer | string }).stderr ?? "");
    const match = stderr.match(/Duration:\s*(\d+):(\d+):(\d+\.\d+)/);
    if (!match) throw new Error(`Could not parse duration from ffmpeg output for ${file}:\n${stderr}`);
    const [, h, m, s] = match;
    return Number(h) * 3600 + Number(m) * 60 + Number(s);
  }
}

async function recordCapture(browser: Awaited<ReturnType<typeof chromium.launch>>, capture: Capture, videoDir: string): Promise<void> {
  console.log(`[record] ${capture.route}`);
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: videoDir, size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();
  const t0 = Date.now();

  await page.goto(`${BASE_URL}${capture.route}`);
  await page.getByText("LIVE", { exact: true }).first().waitFor({ timeout: 20_000 });
  const tLive = Date.now();

  await sleep(RECORD_MS);

  const video = page.video();
  await context.close();
  if (!video) throw new Error(`No video recorded for ${capture.route}`);
  const rawPath = await video.path();

  const trimStart = Math.max(0, (tLive - t0) / 1000);
  const rawDuration = probeDurationSeconds(rawPath);
  const outDuration = Math.min(12, Math.max(8, rawDuration - trimStart));

  mkdirSync(OUTPUT_DIR, { recursive: true });
  const outPath = path.join(OUTPUT_DIR, capture.outName);

  execFileSync(FFMPEG, [
    "-y",
    "-i",
    rawPath,
    "-ss",
    trimStart.toFixed(2),
    "-t",
    outDuration.toFixed(2),
    "-vf",
    "scale=960:-2",
    "-an",
    "-c:v",
    "libvpx",
    "-b:v",
    "700k",
    "-crf",
    "20",
    outPath,
  ]);

  const sizeMb = statSync(outPath).size / (1024 * 1024);
  console.log(
    `[record] wrote ${capture.outName}: ${outDuration.toFixed(1)}s, ${sizeMb.toFixed(2)}MB (trimmed ${trimStart.toFixed(1)}s connect phase)`,
  );
  if (sizeMb > 2) {
    console.warn(`[record] WARNING: ${capture.outName} is ${sizeMb.toFixed(2)}MB, over the ~2MB target`);
  }
}

function buildProduction(): void {
  console.log("[record] Building production bundle (no bench flag, matches the real deploy) ...");
  const result = spawnSync("pnpm", ["exec", "next", "build"], {
    cwd: process.cwd(),
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_BENCH_MODE: "" },
  });
  if (result.status !== 0) throw new Error(`next build failed with exit code ${result.status}`);
}

async function main(): Promise<void> {
  if (!existsSync(FFMPEG)) {
    throw new Error(
      `Playwright's bundled ffmpeg not found at ${FFMPEG} — run \`npx playwright install\` first, or check the ms-playwright cache location.`,
    );
  }

  buildProduction();

  console.log(`[record] Starting production server on :${PORT} ...`);
  const server = spawn("pnpm", ["exec", "next", "start", "-p", String(PORT)], {
    cwd: process.cwd(),
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_BENCH_MODE: "" },
  });

  const videoDir = mkdtempSync(path.join(tmpdir(), "trading-ui-lab-recordings-"));

  try {
    await waitForServerReady(BASE_URL, 30_000);
    const browser = await chromium.launch({ headless: true });
    try {
      for (const capture of CAPTURES) {
        await recordCapture(browser, capture, videoDir);
      }
    } finally {
      await browser.close();
    }
  } finally {
    server.kill("SIGTERM");
    await sleep(500);
    rmSync(videoDir, { recursive: true, force: true });
  }

  console.log("[record] Done.");
}

main().catch((err) => {
  console.error("[record] FAILED:", err);
  process.exitCode = 1;
});
