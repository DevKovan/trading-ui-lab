import { Skeleton } from "@trading-ui-lab/shared-ui";

/**
 * Same grid/padding as PriceLevelRow, so a row occupies its final height
 * before real data exists rather than rendering nothing — this is what
 * keeps the order book (and everything height-matched to it: the chart,
 * the trade tape) at its correct final size from first paint instead of
 * growing row-by-row as data trickles in.
 */
export function PriceLevelRowSkeleton() {
  return (
    <div role="row" aria-hidden className="grid grid-cols-2 gap-4 px-2 py-0.5">
      <Skeleton className="h-5 w-16" />
      <Skeleton className="ml-auto h-5 w-12" />
    </div>
  );
}
