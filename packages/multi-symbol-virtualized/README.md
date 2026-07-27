# @trading-ui-lab/multi-symbol-virtualized

Multi-Symbol Dashboard — Variant A: `react-window` + Zustand. See
`PLAN.md` §2.A at the repo root for the spec this implements.

## Architecture

```
Binance !miniTicker@arr (combined stream, batches of symbols, ~1/sec) ──▶ ws-resilient-socket (StreamManager)
                                                                        │  no REST resync — every message
                                                                        │  is already a full batch
                                                                        ▼
                                                                 useMultiSymbolFeed
                                                                        │  frameBatcher: buffers the
                                                                        │  latest batch, flushes once
                                                                        │  per requestAnimationFrame
                                                                        ▼
                                                          applyTickerUpdates (write-only)
                                                                        │  writes only the symbols whose
                                                                        │  price/change actually moved;
                                                                        │  symbolIds only changes when a
                                                                        │  symbol is added/removed
                                                                        ▼
                                                          useMultiSymbolStore (Zustand, keyed by symbol)
                                                             │                        │
                                                             ▼                        ▼
                                                      SymbolList (reads          SymbolRow (reads
                                                      symbolIds only)            symbols[id] only)
                                                                                       │
                                                                                       ▼
                                                                          SymbolTickerRow (shared-ui,
                                                                          React.memo, primitive props)
```

`ws-resilient-socket`'s `createStreamManager` (the same append-only stream
manager the trade tape uses) already handles reconnects, backoff, and
heartbeat/staleness detection. This package owns everything downstream of
that: batching updates for React, keyed-by-symbol storage, and the
`react-window` list that renders it.

## Why virtualize here, when the order book variants explicitly didn't

Both order book variants (Zustand and Jotai) deliberately skip
virtualization: a live book is bounded to ~20 rows a side, already fits
the viewport, and `react-window` would only add scroll-position math and
measured row heights on top of rows that would've rendered anyway. See
either order book README's "considered and rejected" section.

The multi-symbol list is the opposite case, and that contrast is the
whole reason this variant exists. Binance's combined all-market ticker
streams (see the endpoint substitution note below) cover every symbol it
spot-trades, well into the hundreds within a normal session and climbing
toward the low thousands the longer a connection stays open — genuinely
unbounded relative to any viewport. Mounting a real DOM row per symbol
would mean thousands of live-updating rows sitting in the DOM at once,
almost all of them scrolled out of view and doing nothing but costing
memory and layout/paint work. `FixedSizeList` (uniform row height, so no
per-row measurement is needed) mounts only the rows inside the viewport
plus a small overscan buffer, and swaps their content as the user
scrolls. This is the case PLAN.md points at when it says virtualization
"earns its place" on the multi-symbol dashboard specifically.

## How the subscription model avoids parent re-renders

The critical rule this variant is built around, called out explicitly in
PLAN.md: **the list container must never subscribe to symbol data
itself, only rows do.** It would be easy to virtualize the *DOM* while
still accidentally re-rendering the *whole list* on every price tick if
the container component reads anything from `symbols`.

- `useMultiSymbolStore` keeps two separate pieces of state: `symbolIds`
  (an ordered array of ids — identity/membership only) and `symbols`
  (a map of id → `{ price, changePercent }` — the actual live data).
- `SymbolList` (the component owning `FixedSizeList` + `AutoSizer` + the
  filter input) subscribes to `symbolIds` only. `applyTickerUpdates`
  (`reconcileSymbols.ts`) only produces a new `symbolIds` array reference
  when a symbol is actually added or removed — a batch of pure price
  updates reuses the previous array untouched, so `SymbolList` doesn't
  re-render on a price tick at all, regardless of how many symbols moved.
- `SymbolRow` — the component `react-window` actually mounts per visible
  index — is what subscribes to one entry: `useMultiSymbolStore(s =>
  s.symbols[symbolId], symbolEqual)`. `applyTickerUpdates` preserves
  object identity for any symbol whose price/change didn't move in that
  batch (the same reconciliation pattern as the order book variants'
  `reconcileLevels`), so a batch touching 40 symbols only re-renders those
  40 rows — not the ~2000 mounted-or-not symbols in the full list, and
  never the container itself.

**rAF batching.** Same rationale as the order book/trade tape feeds:
`useMultiSymbolFeed` buffers the latest ticker batch from the stream
manager and flushes at most once per `requestAnimationFrame`, decoupling
message arrival from React's commit rate.

**`useDeferredValue` on the filter input.** `useFilteredSymbolIds` reads
`symbolIds`, keeps the input's own `query` state updating on every
keystroke (so typing never feels laggy), and derives the actual filtered
array from `useDeferredValue(query)` instead. Re-filtering a list that
can be hundreds of ids long is cheap in isolation, but this list is also
receiving background WS-driven re-renders constantly; deferring the
filter computation is what keeps a keystroke from ever competing with an
in-flight price-update render for the same frame.

## Endpoint substitution: `!miniTicker@arr`, not `!ticker@arr`

Both are documented Binance combined all-market streams; `!ticker@arr`'s
per-symbol payload carries roughly twice `!miniTicker@arr`'s fields
(best bid/ask, weighted average price, trade count, ...) that this UI
never renders. In testing against both the `.vision` mirror and
`stream.binance.com` directly, `!ticker@arr` never delivered a single
frame in 45+ seconds on an otherwise-healthy connection (the same
connection's `open` event fired immediately), while `!miniTicker@arr`
delivered its first frame within milliseconds. The likely cause is frame
size: `!ticker@arr`'s batches are large enough to get silently dropped
somewhere in the network path, with no error and no close event, just
silence. That is a real reliability risk for a deployment target this
app doesn't control the network path to, on top of `!miniTicker@arr`
already being the objectively smaller payload for the two fields
(`c` close/last price, `o` period-open price, from which `changePercent`
is derived) this dashboard actually shows. See `binanceTickerFeed.ts` for
the full parsing.

## A real gotcha hit while building this

`AutoSizer` measures its parent via a `ResizeObserver` and renders
`FixedSizeList` at `{ height: 0, width: 0 }` until that parent actually
has a nonzero size. The instinctive layout — a flex column with the list
as `flex-1` — doesn't give it one: a flex item's default `min-height` is
`auto`, which for a block-level child means "at least as tall as my
content," and `FixedSizeList`'s own reported content height is 0 (it
hasn't been given a height to size its rows against yet). The two zero
out each other and the list collapses entirely, even though the *page*
has plenty of room.

The fix is `min-h-0` on the flex chain wrapping the list (`SymbolList`'s
outer container and the `role="table"` wrapper both carry it) — that
overrides the default `auto` and lets the flex item actually shrink to
the space `flex-1` allocates it, which is what `AutoSizer` then measures.
Worth calling out explicitly because the failure mode is silent: no
error, no console warning, just an empty box where the list should be.

## itemKey, not the default index key

`FixedSizeList`'s default row key is positional (`index`). That's fine
while the list is static, but the filter input changes `filteredIds`'
length and order on every keystroke — index 3 can be a different symbol
entirely from one render to the next. Without an explicit `itemKey`
keyed off `data[index]` (the actual symbol id), React would reuse row
3's mounted instance for whatever symbol now lands at index 3, which
would show that row's previous state (an in-flight transition, stale
local state) briefly attached to the wrong symbol's content. `SymbolList`
passes `itemKey={(index, data) => data[index]}` for exactly this reason.
