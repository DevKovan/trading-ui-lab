import { Skeleton } from "./Skeleton";

/**
 * Same grid as SymbolTickerRow, so a row occupies its final height before
 * that symbol's first ticker update has arrived — with hundreds of
 * symbols streaming in over the first second of a connection, most rows
 * render this at least briefly rather than popping in row-by-row.
 */
export function SymbolTickerRowSkeleton() {
  return (
    <div role="row" aria-hidden className="grid grid-cols-3 items-center gap-4 px-2 py-1.5">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="ml-auto h-4 w-16" />
      <Skeleton className="ml-auto h-4 w-12" />
    </div>
  );
}
