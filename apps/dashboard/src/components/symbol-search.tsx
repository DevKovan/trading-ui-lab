"use client";

import { AVAILABLE_SYMBOLS, TokenIcon, type SymbolInfo } from "@trading-ui-lab/orderbook-zustand";
import { Search } from "lucide-react";
import { useState } from "react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface SymbolSearchProps {
  value: SymbolInfo;
  onSelect: (symbol: SymbolInfo) => void;
}

/**
 * Filters AVAILABLE_SYMBOLS client-side — only BTC/USDT exists today, so
 * every query currently either matches it or shows "No pairs found".
 * Adding a market later is adding an entry to that list; this component
 * doesn't change.
 */
export function SymbolSearch({ value, onSelect }: SymbolSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const results = AVAILABLE_SYMBOLS.filter((s) => {
    const q = query.trim().toLowerCase();
    return q === "" || s.label.toLowerCase().includes(q) || s.base.toLowerCase().includes(q);
  });

  function select(symbol: SymbolInfo) {
    onSelect(symbol);
    setQuery("");
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="relative w-56">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            role="combobox"
            aria-expanded={open}
            aria-controls="symbol-search-results"
            aria-label="Search trading pairs"
            className="h-9 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            placeholder={value.label}
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpen(false);
              if (event.key === "Enter" && results[0]) select(results[0]);
            }}
          />
        </div>
      </PopoverAnchor>
      <PopoverContent
        id="symbol-search-results"
        role="listbox"
        aria-label="Trading pair results"
        align="start"
        className="w-56 p-1"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        {results.length === 0 ? (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">No pairs found</p>
        ) : (
          results.map((s) => (
            <button
              key={s.symbol}
              type="button"
              role="option"
              aria-selected={s.symbol === value.symbol}
              className={cn(
                "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground",
                s.symbol === value.symbol && "bg-accent text-accent-foreground",
              )}
              onClick={() => select(s)}
            >
              <TokenIcon token={s.base} size={18} />
              {s.label}
            </button>
          ))
        )}
      </PopoverContent>
    </Popover>
  );
}
