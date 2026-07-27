import type { StreamManagerConfig, Trade } from "@trading-ui-lab/ws-resilient-socket";
import { TradeRow, TradeRowSkeleton } from "@trading-ui-lab/shared-ui";
import { useLayoutEffect, useRef, useState } from "react";
import { ConnectionStatusBadge } from "./ConnectionStatusBadge";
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
 * The header, column labels, and scroll area are always rendered — while
 * no trades have arrived yet, skeleton rows fill the same 20-row slot the
 * order book fills with its own skeletons, rather than a one-line
 * placeholder that would make this panel's height (and the number of
 * rows shown) jump once the first trade lands.
 */
export function TradeTape({ config, maxHeightPx = DEFAULT_MAX_HEIGHT_PX }: TradeTapeProps) {
  useTradeTapeFeed(config);
  const connectionState = useTradeTapeStore((s) => s.connectionState);
  const trades = useTradeTapeStore((s) => s.trades);

  const overheadRef = useRef<HTMLDivElement>(null);
  const [overheadHeight, setOverheadHeight] = useState(0);

  useLayoutEffect(() => {
    if (overheadRef.current) {
      setOverheadHeight(overheadRef.current.getBoundingClientRect().height);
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
          {trades.length === 0
            ? skeletonRowKeys.map((key) => <TradeRowSkeleton key={key} />)
            : trades.map((trade) => (
                <TradeRow key={trade.id} price={trade.price} size={trade.size} side={trade.side} time={trade.timestamp} />
              ))}
        </div>
      </div>
    </div>
  );
}
