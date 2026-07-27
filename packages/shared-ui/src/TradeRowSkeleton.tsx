import { Skeleton } from "./Skeleton";

/**
 * Same grid/padding as TradeRow, so a row occupies its final height
 * before any trades have arrived — shown in place of the empty state
 * while the stream connects, the same way OrderBookRow shows a skeleton
 * per row instead of the panel jumping from a placeholder line to a full
 * list once the first trade lands.
 */
export function TradeRowSkeleton() {
  return (
    <div role="row" aria-hidden className="grid grid-cols-3 gap-2 px-2 py-0.5">
      <Skeleton className="h-5 w-16" />
      <Skeleton className="ml-auto h-5 w-12" />
      <Skeleton className="ml-auto h-5 w-12" />
    </div>
  );
}
