# Trading UI Lab

**Subscription granularity — not state library choice — determines whether a real-time UI survives high-frequency updates.**

A rendering-performance lab built around one question: when a WebSocket feed pushes thousands of updates per second, what actually keeps a trading UI's frame rate intact? Four working implementations and a benchmark harness test that directly, instead of assuming an answer.

**[Live site →](https://trading-ui-lab-dashboard.vercel.app/)**

## The finding

Across four variants — two state libraries, two rendering strategies — frame rate never dropped, even at 5,000 messages/sec into a 20-row order book. What varied was how each variant decided which row gets to re-render when one price level changes. That decision mattered far more than whether the store was Zustand or Jotai. A separate study on the multi-symbol dashboard variants found the same underlying principle applies to network cost too: subscribing only to visible symbols cut at-rest bandwidth 15 to 20x versus subscribing to everything. Full numbers and method for both studies: [`/benchmark`](https://trading-ui-lab-dashboard.vercel.app/benchmark).

## Variants — read in this order

Each one builds on a constraint the last one exposed: bounded list → unbounded list → unbounded feed, not just an unbounded list.

| # | Variant | Problem it isolates | Link |
|---|---|---|---|
| 1 | Order Book — Zustand + selectors | Fine-grained re-renders via array reconciliation that preserves object identity for unchanged rows | [`/orderbook/zustand`](https://trading-ui-lab-dashboard.vercel.app/orderbook/zustand) |
| 2 | Order Book — Jotai atom-per-level | Same problem, solved by giving every price level its own atom instead of reconciling an array | [`/orderbook/jotai`](https://trading-ui-lab-dashboard.vercel.app/orderbook/jotai) |
| 3 | Multi-Symbol — react-window + Zustand | DOM cost of an unbounded symbol list (hundreds of live rows) via virtualization | [`/multi-symbol/virtualized`](https://trading-ui-lab-dashboard.vercel.app/multi-symbol/virtualized) |
| 4 | Multi-Symbol — windowed subscriptions | Network/parse cost, not just DOM cost — subscribing only to symbols in the visible viewport | [`/multi-symbol/windowed`](https://trading-ui-lab-dashboard.vercel.app/multi-symbol/windowed) |

## Shared mechanism across all four

- **rAF batching** — the socket layer can emit 50+ times a second; every variant buffers the latest snapshot and flushes at most once per animation frame, decoupling network rate from React commit rate.
- **Identity-preserving updates** — unchanged rows/symbols keep the same object reference across updates, so `useSyncExternalStore`-backed selectors (Zustand's and Jotai's alike) skip re-rendering them.
- **Primitive props + `React.memo`** on leaf row components, so memoization is a cheap `Object.is` check, not an object comparison.

## Field notes — real bugs this caught

- Zustand v5 silently dropped the equality-fn argument from `create()`; caught by reading the type definitions before wiring up a row, fixed by switching to `createWithEqualityFn`.
- Jotai's `atomFamily` never garbage-collects on its own — a long-running book leaks one atom per price level ever seen unless `.remove()` is called explicitly when a level drops out of view.
- A flex-column layout silently collapsed a virtualized list to zero height, a side effect of `min-height: auto`'s default on flex children — no error, just an empty box.
- A REST snapshot and a live WS connection race on mount; a naive merge could let a slow REST response overwrite an already-live price. Caught by a unit test before it became a flicker in a live demo.

## Methodology and current limitations

Benchmarks run via Playwright (Chromium), 30-second soaks per (variant, load) cell after a 5-second warmup, sampling FPS and row-renders/sec every 3 seconds. The deployed site splits the two studies into their own pages, [`/benchmark/order-book`](https://trading-ui-lab-dashboard.vercel.app/benchmark/order-book) and [`/benchmark/multi-symbol`](https://trading-ui-lab-dashboard.vercel.app/benchmark/multi-symbol), each leading with its production-build pass (`next build && next start`, averaged over 3 runs per cell) and keeping the earlier dev-mode pass in a collapsed disclosure rather than deleting it. Full method and both sets of numbers: [`BENCHMARK.md`](./BENCHMARK.md).

## Stack

Next.js · React 18 · TypeScript · Zustand · Jotai · react-window · Playwright · a custom WS load generator emitting Binance-shaped depth/ticker messages (`packages/load-generator`)

## Running locally

```bash
git clone https://github.com/DevKovan/trading-ui-lab.git
cd trading-ui-lab
pnpm install
pnpm dev
```

## Roadmap

- [x] Re-run benchmark in production build, averaged over multiple runs
- [ ] Add a third contender: raw `useSyncExternalStore` with manual selector memoization, no library
- [ ] Extend soak duration to the originally planned 5-minute window

## License

MIT
