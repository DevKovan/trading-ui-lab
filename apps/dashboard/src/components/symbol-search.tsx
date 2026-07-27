"use client";

import { AVAILABLE_SYMBOLS, TokenPair, type SymbolInfo } from "@trading-ui-lab/orderbook-zustand";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface SymbolSearchProps {
  value: SymbolInfo;
  onSelect: (symbol: SymbolInfo) => void;
}

/**
 * Filters AVAILABLE_SYMBOLS client-side. Global Cmd/Ctrl+K focuses and
 * opens this from anywhere on the page (the standard "jump to search"
 * convention), Escape closes the results and blurs the input entirely —
 * two separate steps a keyboard user would otherwise need two different
 * keys for.
 */
export function SymbolSearch({ value, onSelect }: SymbolSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Computed after mount, not during render: `navigator` isn't available
  // during SSR, and computing it in a lazy useState initializer would
  // make the client's first (hydration) render disagree with the
  // server-rendered markup. Starting at `false` and correcting after
  // mount avoids that mismatch at the cost of one harmless frame showing
  // the non-Mac hint on a Mac.
  const [isMac, setIsMac] = useState(false);
  useEffect(() => {
    setIsMac(/Mac|iPhone|iPod|iPad/.test(navigator.platform || navigator.userAgent));
  }, []);

  useEffect(() => {
    function onGlobalKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, []);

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
            ref={inputRef}
            role="combobox"
            aria-expanded={open}
            aria-controls="symbol-search-results"
            aria-label="Search trading pairs"
            className="h-9 w-full rounded-md border border-input bg-background pl-8 pr-14 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            placeholder="Search"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setOpen(false);
                event.currentTarget.blur();
              }
              if (event.key === "Enter" && results[0]) select(results[0]);
            }}
          />
          {!open && query === "" ? (
            <kbd
              aria-hidden
              className="pointer-events-none absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-0.5 rounded border border-input bg-muted px-1.5 py-0.5 font-medium leading-none text-muted-foreground"
            >
              {/* The ⌘ glyph renders noticeably smaller than a same-font-size
                 letter in most fonts — a literal same-font-size "⌘K" string
                 reads as visually mismatched (K looks bold/large, ⌘ looks
                 tiny/faint). Sizing the symbol up on its own span is the
                 standard fix, so the two "keys" read as equal weight. */}
              {isMac ? <span className="text-sm leading-none">⌘</span> : <span className="text-[10px] leading-none">Ctrl+</span>}
              <span className="text-[10px] leading-none">K</span>
            </kbd>
          ) : null}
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
              <TokenPair base={s.base} quote={s.quote} size={18} />
              {s.label}
            </button>
          ))
        )}
      </PopoverContent>
    </Popover>
  );
}
