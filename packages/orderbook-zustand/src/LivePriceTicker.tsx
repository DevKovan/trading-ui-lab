import { Skeleton } from "@trading-ui-lab/shared-ui";
import { useEffect, useRef, useState } from "react";
import { useTradeTapeStore } from "./tradeTapeStore";

const FLASH_DURATION_MS = 500;

/**
 * The most recent trade's price, prominently displayed — same flash
 * pattern as PriceLevelRow (prevRef + useEffect + setTimeout cleanup),
 * just keyed off the trade tape's own latest price instead of a book
 * level. Reads directly from useTradeTapeStore rather than taking props,
 * since there's exactly one of these per page and no reuse case that
 * needs it decoupled from the store.
 */
export function LivePriceTicker() {
  const price = useTradeTapeStore((s) => s.trades[0]?.price);
  const prevRef = useRef<number | undefined>(undefined);
  const [flash, setFlash] = useState<"up" | "down" | null>(null);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = price;

    if (price === undefined || prev === undefined || prev === price) {
      return;
    }

    setFlash(price > prev ? "up" : "down");
    const timer = setTimeout(() => setFlash(null), FLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [price]);

  if (price === undefined) {
    // Same box as the real price (text-2xl line-height, roughly a
    // 6-digit price's width) rather than nothing — this is what used to
    // make the header jump in height the instant the first trade landed,
    // since the h1 above had nothing below it to hold that space open.
    return <Skeleton className="h-8 w-32" />;
  }

  return (
    <span
      data-flash={flash ?? undefined}
      className={`font-mono text-2xl font-semibold tabular-nums transition-colors duration-500 ${
        flash === "up" ? "text-bid" : flash === "down" ? "text-ask" : "text-foreground"
      }`}
    >
      {price.toFixed(2)}
    </span>
  );
}
