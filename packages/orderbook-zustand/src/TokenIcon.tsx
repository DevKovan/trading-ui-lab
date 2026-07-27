export interface TokenIconProps {
  token: string;
  size?: number;
  /** For composing overlapping icon stacks (e.g. a pair's base+quote logos) — merged onto the root span. */
  className?: string;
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
};

export function TokenIcon({ token, size = 20, className = "" }: TokenIconProps) {
  const style = TOKEN_STYLES[token];
  const bg = style?.bg ?? "hsl(var(--muted))";
  const fg = style?.fg ?? "hsl(var(--muted-foreground))";
  const glyph = style?.glyph ?? token.slice(0, 1).toUpperCase();

  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold leading-none ${className}`}
      style={{ width: size, height: size, backgroundColor: bg, color: fg, fontSize: size * 0.55 }}
    >
      {glyph}
    </span>
  );
}
