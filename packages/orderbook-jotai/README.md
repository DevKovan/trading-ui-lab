# @trading-ui-lab/orderbook-jotai

Order Book — Variant B: Jotai atom-per-price-level. See `PLAN.md` §1.B at the repo root for the spec this implements.

## Architecture

```
Binance depth stream ──▶ ws-resilient-socket (SocketManager)
                              │  connection state machine, resync, book merge
                              ▼
                        useOrderBookFeed
                              │  frameBatcher: buffer latest snapshot,
                              │  flush once per requestAnimationFrame
                              ▼
                        applyBookAtom (write-only)
                              │  writes only the price atoms whose size
                              │  actually changed; updates bookOrderAtom
                              │  (price order) only if the order changed
                              ▼
              bidLevelAtomFamily / askLevelAtomFamily (per price)
                              │
                              ▼
                   OrderBookRow (per-index, per-price subscription)
                              │
                              ▼
                   PriceLevelRow (React.memo, primitive props)
```

`ws-resilient-socket` already merges diffs into fully sorted `{ bids, asks }`
arrays keyed by price internally — this package doesn't re-merge the book.
What it owns is everything downstream: batching updates for React, and
making sure only the rows whose own level actually changed re-render.

## Techniques

**rAF batching.** Same rationale and wiring as the Zustand variant's
`useOrderBookFeed`: the socket manager can notify on every WS message (up
to 50+/sec on a busy book), but `frameBatcher` buffers the latest snapshot
and flushes at most once per `requestAnimationFrame` into `applyBookAtom`.

**Atom-per-price-level.** Where the Zustand variant reconciles a `bids`
array so unchanged levels keep referential identity, this variant skips
reconciliation entirely: each price gets its own atom
(`atomFamily(price => atom<PriceLevel>(...))`), so a size change at $50000
only notifies whatever's subscribed to `bidLevelAtomFamily(50000)` — every
other price's atom is never written to in the first place. `bookOrderAtom`
holds only the sorted list of *prices* (the index → price mapping a row
needs), separately from the levels themselves.

**Two-atom subscription per row.** `OrderBookRow` reads two atoms: a
`selectAtom` over `bookOrderAtom` for "what price is at this index right
now" (fires on a reorder), and the price-keyed level atom itself (fires on
a size change to that specific level). A size-only update to level 5 never
touches level 12's price-at-index selector or its level atom.

**React.memo + primitive props.** Same as the Zustand variant:
`OrderBookRow` hands off to `PriceLevelRow`, memoized with three primitive
props (`price`, `size`, `side`).

**`useSyncExternalStore` underneath.** Jotai's `useAtomValue` (like
Zustand's `useStore`) is built on `useSyncExternalStore` — the React 18
primitive that makes external-store subscriptions tear-free under
concurrent rendering. Neither library reimplements that guarantee; both
lean on the same primitive `ws-resilient-socket`'s own hook uses directly.

## No virtualization — considered and rejected

Same reasoning as the Zustand variant: order book depth is bounded to a
fixed 20 rows per side, which already fits the viewport. Virtualization
would add scroll-position math and measured row heights to render the same
20 rows that would've rendered anyway. See the Zustand package's README for
the fuller writeup (equally applicable here, since neither variant's
row count or row cost differs).

## Real bug caught along the way

`atomFamily` entries are never garbage collected on their own. A price
level that leaves the book (a filled or cancelled order at the edge of
the visible depth) still leaves its atom sitting in the family's internal
cache unless something calls `.remove()` on it. Over a long-running demo
session, a live book churns through many thousands of distinct prices; not
removing bumped-out atoms leaks one atom per price forever. `applySide` in
`store.ts` diffs the previous and next price lists on every book update and
calls `bidLevelAtomFamily.remove(price)` / `askLevelAtomFamily.remove(price)`
for anything that dropped out; `resetBookAtom` does the same for the whole
book on symbol switch.
