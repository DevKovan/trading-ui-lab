"use client";

import { useEffect, useRef, useState } from "react";
import { consumeRenderCount, isPerfTrackingEnabled } from "./renderStats";

/**
 * Always-on FPS + row-render-rate HUD, dev-only (PLAN.md §5's "Custom FPS
 * + render-count overlay"). Reads recordRender()'s counter once a second
 * via requestAnimationFrame rather than setInterval, so the FPS number and
 * the render-rate number come from the same clock and a tab throttled to
 * background (rAF pauses) doesn't report a misleadingly steady 60fps.
 *
 * Returns null in production builds, unless `NEXT_PUBLIC_BENCH_MODE=1` was
 * set at build time — see renderStats.ts's isPerfTrackingEnabled and
 * next.config.mjs's matching `benchMode` CSP allowance. That flag is only
 * ever set for a locally-built benchmark server, never the real deployed
 * production build, so the public site never shows this HUD.
 */
export function PerfOverlay() {
  const [fps, setFps] = useState(0);
  const [rowRendersPerSec, setRowRendersPerSec] = useState(0);
  const frameCountRef = useRef(0);
  const lastTickRef = useRef(0);

  useEffect(() => {
    if (!isPerfTrackingEnabled()) {
      return;
    }
    let rafHandle: number;
    lastTickRef.current = performance.now();

    const tick = (now: number) => {
      frameCountRef.current += 1;
      const elapsed = now - lastTickRef.current;
      if (elapsed >= 1000) {
        setFps(Math.round((frameCountRef.current * 1000) / elapsed));
        setRowRendersPerSec(Math.round((consumeRenderCount() * 1000) / elapsed));
        frameCountRef.current = 0;
        lastTickRef.current = now;
      }
      rafHandle = requestAnimationFrame(tick);
    };
    rafHandle = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafHandle);
  }, []);

  if (!isPerfTrackingEnabled()) {
    return null;
  }

  return (
    <div
      role="status"
      aria-label="Performance overlay"
      className="fixed bottom-3 right-3 z-50 rounded-md border border-border bg-background/90 px-3 py-2 font-mono text-xs text-foreground shadow-md backdrop-blur"
    >
      <div>FPS: {fps}</div>
      <div>Row renders/s: {rowRendersPerSec}</div>
    </div>
  );
}
