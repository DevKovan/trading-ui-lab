import type { CSSProperties } from "react";

export interface SkeletonProps {
  className?: string;
  /** For sizes a static className can't express (e.g. a percentage height computed per bar). */
  style?: CSSProperties;
}

/**
 * A shimmering placeholder bar — used in place of real content (a price,
 * a size, a candle) while it's still loading, sized/positioned by the
 * caller via className (or style) to match the real content's layout
 * exactly. That matching is the point: a loading state that occupies the
 * same space the real content will occupy is what prevents a layout
 * shift once the real content arrives, rather than a generic spinner or
 * placeholder text that's a different size than what replaces it.
 */
export function Skeleton({ className = "", style }: SkeletonProps) {
  return <div aria-hidden className={`animate-pulse rounded bg-muted ${className}`} style={style} />;
}
