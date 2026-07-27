import { TokenIcon } from "./TokenIcon";

export interface TokenPairProps {
  base: string;
  quote: string;
  size?: number;
}

/**
 * Overlapping base+quote logos — the standard "pair" avatar-stack look.
 * Shared by the page header and the symbol search results list so both
 * render the exact same treatment, not two hand-rolled copies of the
 * same overlap math.
 */
export function TokenPair({ base, quote, size = 20 }: TokenPairProps) {
  return (
    <div className="flex items-center">
      <TokenIcon token={base} size={size} />
      {/* Offset scales with size (not a fixed/percentage margin) so the
         overlap looks right whether this is the small search-result icon
         or the large header one. */}
      <TokenIcon token={quote} size={size} className="ring-2 ring-background" style={{ marginLeft: -size * 0.4 }} />
    </div>
  );
}
