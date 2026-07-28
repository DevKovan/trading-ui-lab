# @trading-ui-lab/multi-symbol-windowed

Multi-Symbol Dashboard — Variant B: windowed subscriptions. See
`PLAN.md` §2.B at the repo root for the spec this implements, and
`packages/multi-symbol-virtualized/README.md` (Variant A) for the sibling
this one is contrasted against throughout.

## The gap this variant closes

Variant A virtualizes the DOM (`FixedSizeList` mounts only the visible
rows) but subscribes to *every* symbol Binance spot-trades, all the time,
via the combined `!miniTicker@arr` firehose — hundreds of symbols'
messages parsed and written into the store every second, regardless of
whether a single row showing any of them is currently on screen. That's
"I virtualized a list": the DOM cost is capped, but the network + parsing
cost was never actually addressed, it just moved from "renders wastefully"
to "receives and processes wastefully instead."

This variant addresses that second cost directly: only the symbols
currently inside the visible scroll range (+ a small overscan buffer) have
an active subscription. Scroll to a different part of the list and the
previously-visible symbols' subscriptions are torn down, the newly-visible
ones' are opened. The symbol *count* rendered is the same as variant A's
list could show; the message *volume* actually flowing over the wire and
through `JSON.parse` at any given moment is proportional to viewport
height, not total symbol count.

## Architecture

```
REST /ticker/24hr (once, on mount)                Binance /ws (persistent, one connection)
  │  full symbol universe + last price/24h change    │  SUBSCRIBE/UNSUBSCRIBE JSON-RPC,
  ▼                                                   │  targeted per-symbol @ticker pushes
useWindowedSymbolStore.loadUniverse                   ▼
  │  seeds symbolIds (full list) + symbols       windowedSocketManager
  │  (merge-safe: never stomps a symbol            │  parses each push, emits ticker/
  │  that already has live data)                   │  connectionState/opened events
  ▼                                                 ▼
WindowedSymbolList (react-window)              useWindowedSymbolFeed
  │  reads symbolIds only, renders                │  rAF-batches ticker events into
  │  FixedSizeList + AutoSizer                     │  useWindowedSymbolStore.applyTickers
  │
  │  onItemsRendered(overscanStartIndex, overscanStopIndex)
  ▼
subscriptionManager.setVisibleSymbols(visibleIds)
  │  debounced diff against currently-active symbols
  ▼
windowedSocketManager.sendSubscribe/sendUnsubscribe
  │  one batched JSON-RPC message per direction
  ▼
Binance /ws SUBSCRIBE / UNSUBSCRIBE
```

`WindowedSymbolRow` (the component react-window actually mounts per
visible index) subscribes to one store entry each, same fine-grained
pattern as variant A's `SymbolRow` — this variant's contribution is
upstream of rendering entirely, in what data is even being kept live.

## Why a persistent `/ws` connection with dynamic SUBSCRIBE, not `createStreamManager`

`ws-resilient-socket`'s `createStreamManager` (what variant A and the
trade tape use) bakes the subscribed stream(s) into the connection URL
itself and never sends anything after opening — the right shape for "one
fixed subscription for the connection's lifetime." It has no `send`
method, because nothing using it has ever needed to change what it's
subscribed to mid-connection.

This variant's entire premise is a subscription set that changes
continuously as the user scrolls, so it needs a persistent connection to
Binance's *base* `/ws` endpoint (`wss://data-stream.binance.vision/ws`,
no stream name in the path) plus the ability to send `{"method":
"SUBSCRIBE", "params": [...], "id": n}` / `"UNSUBSCRIBE"` messages over
it at any time. That's `windowedSocketManager.ts` — a small, separate
manager scoped to this package rather than a modification to
`ws-resilient-socket`'s core (out of scope for this variant, and that
package's other four consumers have no use for a dynamic-subscription
connection). Its reconnect/backoff logic is deliberately the same full-jitter
formula `ws-resilient-socket`'s internal (unexported) backoff module uses,
duplicated rather than imported, since only `createStreamManager` and
`createSocketManager` — not their internals — are that package's public
surface.

One consequence of a fresh connection replacing a dropped one: it has no
memory of what was previously subscribed. `windowedSocketManager` emits an
`"opened"` event after every successful open (first connect and every
reconnect alike), and `useWindowedSymbolFeed` reacts to it by calling
`subscriptionManager.resync()`, which re-issues one SUBSCRIBE covering
everything currently considered active — without touching membership, so
a resync never fires a spurious UNSUBSCRIBE for anything.

## The subscription manager: ref-counting + the debounce tradeoff

`subscriptionManager.ts` sits between react-window's `onItemsRendered` and
the socket's SUBSCRIBE/UNSUBSCRIBE calls. Conceptually it holds a
`symbol -> subscriber count` map: a symbol becomes active (fires one
SUBSCRIBE) the moment its count goes from 0 to 1, and becomes inactive
(fires one UNSUBSCRIBE) the moment its count drops back to 0. In this
app there's exactly one consumer of that count today — the single visible
scroll range — so in practice a symbol's count is always 0 or 1; the
map is written as a genuine ref count (not a boolean `Set`) so a second
independent consumer (a pinned/favorites list showing some of the same
symbols, say) could increment the same symbol's count without the code
changing shape, though nothing in this package exercises that yet.

**Why debounce, and why on the diff step specifically.**
`onItemsRendered` fires on every rendered-range change, which during a
fast scroll or a fling can be many times a second. Without debouncing,
each of those intermediate ranges would independently diff against the
previous one and fire its own SUBSCRIBE+UNSUBSCRIBE pair — a burst of wire
messages for rows the user's eye was never actually on long enough to
read, immediately followed by tearing most of those subscriptions back
down again a frame later.

`setVisibleSymbols` is debounced as a whole: every call just records the
latest requested visible set and (re)arms one trailing timer (default
300ms). Only once scrolling settles for that long does the manager diff
the *settled* set against what's currently active and fire the
(single-message-per-direction, batched) SUBSCRIBE/UNSUBSCRIBE calls. Scroll
past a symbol and back within one debounce window, and it never generates
a message at all — the diff only ever sees the two endpoints, not every
intermediate range in between.

**The tradeoff this trades away.** A symbol scrolled past mid-fling shows
whatever price it already had (the REST snapshot's, or a previous live
value) for up to `debounceMs` after it comes to rest, not a price live
from the instant it entered the viewport. That's a deliberate, small
staleness window traded for not spamming the connection — the alternative
is a SUBSCRIBE/UNSUBSCRIBE round trip for nearly every frame of a fast
scroll, which is exactly the waste this variant exists to avoid on the
*receiving* side (parsing and storing updates for symbols nobody is
looking at) but would reintroduce on the *sending* side instead. 300ms is
long enough to absorb a fling, short enough that a screenshot taken a
moment after scrolling stops still looks live.

## Symbol universe: REST snapshot, seeded once, never stomped

The full scroll universe still has to exist up front — a virtualized list
needs an item count before there's anything to scroll through, and this
variant has no firehose to grow that list from organically the way variant
A does (see that package's README: it starts empty and accumulates
`symbolIds` purely from `!miniTicker@arr` batches). `symbolUniverse.ts`
fetches Binance's `/ticker/24hr` with no `symbol` query param — the same
snapshot-style REST endpoint variant A's README points at as the thing
that variant deliberately doesn't need — once, on mount, and seeds every
row's initial price and 24h change from it.

`loadUniverse` merges into the store rather than replacing it wholesale:
the REST request and the WS connection race each other from the moment
the page mounts, so in principle a live ticker update could land before
the snapshot response resolves. `loadUniverse` only ever seeds a symbol
that doesn't already have live data, so a slow snapshot response can never
stomp a price that's already live — a real ordering bug caught by a unit
test (`store.test.ts`) before it ever had a chance to show up as an
occasional flicker back to a stale price during a demo.

## `!miniTicker@arr` vs. individual `@ticker`: the payload tradeoff runs the other way here

Variant A's README explains why it uses `!miniTicker@arr` over the fuller
`!ticker@arr`: at "every symbol, all the time" scale, the smaller
per-symbol payload (and the reliability difference documented there) wins
even though it means deriving `changePercent` from open/close manually.

This variant subscribes to at most a viewport's worth of symbols, so that
scale argument doesn't apply the same way — and the individual `<symbol>
@ticker` stream (not `!ticker@arr`, its all-market combined form; the
per-symbol version is a normal, reliably-delivered raw stream, not the
combined firehose the other README's reliability testing was specifically
about) already carries `P`, Binance's own precomputed 24h price-change
percent, saving a derivation this app would otherwise have to redo per
update. See `windowedTickerFeed.ts`.

## A real subtlety: `/ws` combined SUBSCRIBE delivers unwrapped payloads

Binance's `/stream?streams=...` combined-stream endpoint wraps every
message as `{"stream": "<name>", "data": <payload>}`. The base `/ws`
endpoint used here does not, even when multiple streams are active on it
via SUBSCRIBE: each message arrives as the raw event payload directly, the
same shape as connecting to a single raw stream would produce. The only
messages that don't fit that shape are the `{"result": null, "id": n}`
acks SUBSCRIBE/UNSUBSCRIBE calls receive — `parseWindowedTickerMessage`
returns `null` for those rather than a `TickerUpdate`, and
`windowedSocketManager` simply doesn't emit a `ticker` event for a `null`
parse.
