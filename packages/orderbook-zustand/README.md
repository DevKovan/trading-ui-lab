# @trading-ui-lab/orderbook-zustand

Order Book — Variant A: Zustand + selectors. See `PLAN.md` §1.A at the repo root for the spec this implements.

## Architecture

```
Binance depth stream ──▶ ws-resilient-socket (SocketManager)
                              │  connection state machine, resync, book merge
                              ▼
                        useOrderBookFeed
                              │  frameBatcher: buffer latest snapshot,
                              │  flush once per requestAnimationFrame
                              ▼
                        useOrderBookStore (Zustand)
                              │  reconcileLevels: preserve object identity
                              │  for unchanged price levels
                              ▼
                   OrderBookRow (per-index, custom equality)
                              │
                              ▼
                   PriceLevelRow (React.memo, primitive props)
```

`ws-resilient-socket` already merges diffs into fully sorted `{ bids, asks }`
arrays keyed by price internally (its own `Map<price, size>`) — this package
doesn't re-merge the book. What it owns is everything downstream of that:
batching updates for React, and making sure only the rows that actually
changed re-render.

## Techniques

**rAF batching.** `frameBatcher.ts` buffers the latest snapshot from the
socket manager's `subscribe` callback and flushes at most once per
`requestAnimationFrame`. The manager can notify on every WS message — up
to 50+/sec on a busy book — but only one of those notifications per frame
ever reaches `applyBook`, which is the thing that actually triggers a
Zustand/React update. This is wired directly against the manager's
`subscribe`/`getSnapshot`, not through the `useResilientSocket` hook —
that hook re-renders its caller on every notify via
`useSyncExternalStore`, which is exactly the per-message re-render this
package exists to avoid.

**Per-row subscription + identity-preserving reconciliation.**
`useOrderBookStore` doesn't just store whatever array `ws-resilient-socket`
hands it — `reconcileLevels` rebuilds the array so a price level whose
price/size didn't change keeps the *exact same object reference* as last
render. `OrderBookRow` subscribes with `useStore(s => s.bids[index],
levelEqual)`; when a diff only touches level 5, level 12's selector
returns the identical object it returned before, so React skips that row
entirely.

**React.memo + primitive props.** `OrderBookRow` (the subscribing
component) hands off to `PriceLevelRow` — memoized, three primitive props
(`price`, `size`, `side`). No object identity to worry about there; memo's
default comparison is just `Object.is` on numbers and a string.

## No virtualization — considered and rejected

Order book depth is bounded: this variant renders a fixed 20 rows per
side. `react-window` (or any windowed-list library) buys you cheap
rendering by only mounting the rows currently in the scroll viewport —
that's a win when the list is much larger than the viewport (see the
multi-symbol dashboard variants, where it's the right call). Here the
*entire* list already fits in the viewport with room to spare. Adding
virtualization would mean paying for scroll-position math and measured
row heights to render... the same 20 rows that would've rendered anyway.
It's overhead with no corresponding benefit, and it was worth ruling out
explicitly rather than reaching for it by default.

The underlying diff stream can technically carry a far deeper book than
20 levels (`ws-resilient-socket` merges the full diff stream, not
`depth20@100ms`), but the dashboard route caps what's *displayed* to the
top 20 — the same bounded-window idea as the trade tape's `slice(-100)`,
not a claim that the book itself is small.

The trade tape's case is slightly different, worth calling out separately:
its ~100 rows *don't* all fit in the viewport — `TradeTape` scrolls a
capped-height panel internally, unlike the order book's 20 rows which
never scroll at all. Virtualization is still skipped there because the
row cost is what actually matters, not whether it scrolls: each row is a
handful of `<span>`s with no images or measured content, `TradeRow` is
memoized on primitive props, and every trade is keyed by its own stable
`id` so a new arrival only ever costs one mount (+ one row falling off
the tail) rather than a re-render of the other 99. At that per-row cost,
100 mounted-but-off-screen rows is cheap enough that virtualization's own
overhead (scroll math, measured heights) wouldn't pay for itself — the
same conclusion as the order book, reached from row cost rather than row
count.

## Real bug caught along the way

Zustand v5 removed the equality-fn argument from the plain `create()` —
`useStore(selector, equalityFn)` is a v4 pattern; `create`'s v5 type
signature doesn't accept a second argument at all. Caught this by reading
zustand's own `.d.ts` before wiring up the row component, rather than
finding out the hard way — switched the store to `createWithEqualityFn`
from `zustand/traditional`, which is what actually supports it, before any
row ever depended on it.
