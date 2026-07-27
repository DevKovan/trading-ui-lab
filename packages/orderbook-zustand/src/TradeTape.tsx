import type { StreamManagerConfig, Trade } from "@trading-ui-lab/ws-resilient-socket";
import { TradeRow } from "@trading-ui-lab/shared-ui";
import { ConnectionStatusBadge } from "./ConnectionStatusBadge";
import { useTradeTapeStore } from "./tradeTapeStore";
import { useTradeTapeFeed } from "./useTradeTapeFeed";

export interface TradeTapeProps {
  config: StreamManagerConfig<Trade>;
  /**
   * Caps the scrollable trade list to this height in px, to match a
   * sibling panel (the order book) whose own height comes from its
   * content rather than a fixed value. CSS-only stretch (grid
   * `align-items: stretch` + `flex-1`/`min-h-0`) was tried and rejected
   * here: a grid's `auto` row track sizes off the *tallest* item's
   * max-content contribution, and 100 real DOM rows have real
   * max-content height even with `min-height: 0` set — unlike a canvas
   * (near-zero intrinsic size), so the row track itself grew to fit all
   * 100 rows instead of the intended stretch-and-clip. Falls back to a
   * fixed cap if omitted (e.g. Storybook, or before the caller has
   * measured anything).
   */
  maxHeightPx?: number;
}

const DEFAULT_MAX_HEIGHT_PX = 420;

/**
 * The trade stream is unbounded, but only the last ~100 trades are ever
 * shown (useTradeTapeFeed/createStreamManager already bound the array) —
 * still too many to render as one ever-growing column, so this scrolls
 * internally (explicit `maxHeight` + `overflow-y-auto`) rather than
 * stretching the page underneath it.
 */
export function TradeTape({ config, maxHeightPx = DEFAULT_MAX_HEIGHT_PX }: TradeTapeProps) {
  useTradeTapeFeed(config);
  const connectionState = useTradeTapeStore((s) => s.connectionState);
  const trades = useTradeTapeStore((s) => s.trades);

  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">Recent trades</h2>
        <div aria-live="polite">
          <ConnectionStatusBadge state={connectionState} />
        </div>
      </div>

      {trades.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Waiting for trades…</p>
      ) : (
        <div
          role="table"
          aria-label="Recent trades"
          tabIndex={0}
          className="scrollbar-hover overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{ maxHeight: maxHeightPx }}
        >
          <div role="rowgroup">
            {trades.map((trade) => (
              <TradeRow key={trade.id} price={trade.price} size={trade.size} side={trade.side} time={trade.timestamp} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
