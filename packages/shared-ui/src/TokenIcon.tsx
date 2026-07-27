import type { CSSProperties } from "react";

export interface TokenIconProps {
  token: string;
  size?: number;
  /** For composing overlapping icon stacks (e.g. a pair's base+quote logos) — merged onto the root span. */
  className?: string;
  /** For a size-scaled overlap offset (e.g. TokenPair's negative margin) that a static className can't express. */
  style?: CSSProperties;
}

/**
 * Real brand marks, not theme tokens — a Bitcoin icon is orange in every
 * preset, the same way a real BTC logo would be. Falls back to a neutral
 * monogram (first letter, on the muted token) for anything not in the
 * table, so adding a new symbol to AVAILABLE_SYMBOLS never renders blank.
 */
const TOKEN_STYLES: Record<string, { bg: string; fg: string; glyph: string }> = {
  BTC: { bg: "#F7931A", fg: "#FFFFFF", glyph: "₿" },
  USDT: { bg: "#26A17B", fg: "#FFFFFF", glyph: "₮" },
  ETH: { bg: "#627EEA", fg: "#FFFFFF", glyph: "Ξ" },
  BNB: { bg: "#F3BA2F", fg: "#000000", glyph: "B" },
  SOL: { bg: "#9945FF", fg: "#FFFFFF", glyph: "◎" },
  XRP: { bg: "#23292F", fg: "#FFFFFF", glyph: "✕" },
};

export function TokenIcon({ token, size = 20, className = "", style }: TokenIconProps) {
  const tokenStyle = TOKEN_STYLES[token];
  const bg = tokenStyle?.bg ?? "hsl(var(--muted))";
  const fg = tokenStyle?.fg ?? "hsl(var(--muted-foreground))";
  const glyph = tokenStyle?.glyph ?? token.slice(0, 1).toUpperCase();

  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold leading-none ${className}`}
      style={{ width: size, height: size, backgroundColor: bg, color: fg, fontSize: size * 0.55, ...style }}
    >
      {glyph}
    </span>
  );
}
