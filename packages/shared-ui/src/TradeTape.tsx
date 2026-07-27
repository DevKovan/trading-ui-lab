import type { StreamManagerConfig, Trade } from "@trading-ui-lab/ws-resilient-socket";
import { useLayoutEffect, useRef, useState } from "react";
import { ConnectionStatusBadge } from "./ConnectionStatusBadge";
import { TradeRow } from "./TradeRow";
import { TradeRowSkeleton } from "./TradeRowSkeleton";
import { useTradeTapeStore } from "./tradeTapeStore";
import { useTradeTapeFeed } from "./useTradeTapeFeed";

export interface TradeTapeProps {
  config: StreamManagerConfig<Trade>;
  /**
   * Caps this panel's total height to match a sibling panel (the order
   * book) whose own height comes from its content rather than a fixed
   * value. CSS-only stretch (grid `align-items: stretch` +
   * `flex-1`/`min-h-0`) was tried and rejected here: a grid's `auto` row
   * track sizes off the *tallest* item's max-content contribution, and
   * 100 real DOM rows have real max-content height even with
   * `min-height: 0` set — unlike a canvas (near-zero intrinsic size), so
   * the row track itself grew to fit all 100 rows instead of the intended
   * stretch-and-clip. Falls back to a fixed cap if omitted (e.g.
   * Storybook, or before the caller has measured anything).
   */
  maxHeightPx?: number;
}

const DEFAULT_MAX_HEIGHT_PX = 420;
/** Matches the order book's fixed 20 rows — see loadingSkeletonRows below. */
const SKELETON_ROW_COUNT = 20;
const skeletonRowKeys = Array.from({ length: SKELETON_ROW_COUNT }, (_, i) => i);

/**
 * The header/column-label markup measured into overheadHeight below never
 * varies with trade data or symbol — same nodes, same text, every mount,
 * for a given font size. Caching the last real measurement here (instead
 * of starting every fresh mount back at 0) closes a real layout-shift bug:
 * on a symbol switch this component remounts fresh, and starting from 0
 * meant this panel's scroll cap was briefly the *whole* maxHeightPx budget
 * (nothing subtracted yet) until the layout effect below corrected it —
 * enough to transiently exceed the order book's height and inflate the
 * shared grid row. A sibling with its own imperative height (the OHLC
 * chart, via lightweight-charts' pixel-based sizing) could catch that
 * inflated row height in its own mount-time measurement and pin it
 * permanently, since nothing later shrinks a grid row back down once the
 * chart itself becomes its tallest content. Seeding every mount after the
 * first with the last known-good value removes that window entirely.
 */
let cachedOverheadHeight = 0;

/**
 * The trade stream is unbounded, but only the last ~100 trades are ever
 * shown (useTradeTapeFeed/createStreamManager already bound the array) —
 * still too many to render as one ever-growing column, so this scrolls
 * internally rather than stretching the page underneath it.
 *
 * `maxHeightPx` is the *whole panel's* budget (matching the order book's
 * total height), not the scroll area's directly — this panel's own
 * header + column-label row take up real space too, the same way the
 * order book's header + per-column "Bids"/"Asks" sub-header do. Handing
 * that whole budget straight to the scroll div (as an earlier version of
 * this component did) double-counted: the header's height would be
 * *added on top of* maxHeightPx instead of coming out of it, making this
 * panel taller overall than the order book despite the cap. The overhead
 * (everything except the scroll div) is measured directly via ref rather
 * than hardcoded as a pixel guess, so it stays correct if font size,
 * theme, or the header's own content ever changes.
 *
 * The header, column labels, and scroll area are always rendered.
 * Skeleton rows fill out the remainder of a fixed 20-row slot — the same
 * one the order book fills with its own per-index skeletons — whenever
 * fewer than 20 real trades have arrived, not only when there are none
 * yet: a partial fill (say 8 real trades early on) would otherwise leave
 * 12 rows of blank space below them instead of a stable, always-full
 * panel. That's what actually keeps this panel's visible height/row
 * count matching the order book's continuously, not just at the two
 * endpoints (nothing loaded / fully loaded).
 */
export function TradeTape({ config, maxHeightPx = DEFAULT_MAX_HEIGHT_PX }: TradeTapeProps) {
  useTradeTapeFeed(config);
  const connectionState = useTradeTapeStore((s) => s.connectionState);
  const trades = useTradeTapeStore((s) => s.trades);

  const overheadRef = useRef<HTMLDivElement>(null);
  const [overheadHeight, setOverheadHeight] = useState(() => cachedOverheadHeight);

  useLayoutEffect(() => {
    if (overheadRef.current) {
      const height = overheadRef.current.getBoundingClientRect().height;
      cachedOverheadHeight = height;
      setOverheadHeight(height);
    }
  }, []);

  return (
    <div className="min-w-0">
      <div ref={overheadRef}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">Recent trades</h2>
          <div aria-live="polite">
            <ConnectionStatusBadge state={connectionState} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 px-2 pb-1 text-sm font-medium text-muted-foreground">
          <span>Price</span>
          <span className="text-right">Size</span>
          <span className="text-right">Time</span>
        </div>
      </div>

      <div
        role="table"
        aria-label="Recent trades"
        tabIndex={0}
        className="scrollbar-hover overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ maxHeight: Math.max(0, maxHeightPx - overheadHeight) }}
      >
        <div role="rowgroup">
          {trades.map((trade) => (
            <TradeRow key={trade.id} price={trade.price} size={trade.size} side={trade.side} time={trade.timestamp} />
          ))}
          {skeletonRowKeys.slice(trades.length).map((key) => (
            <TradeRowSkeleton key={key} />
          ))}
        </div>
      </div>
    </div>
  );
}
