# Trading UI Lab

**[Live demo →](https://trading-ui-lab-dashboard.vercel.app)**

[![CI](https://github.com/DevKovan/trading-ui-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/DevKovan/trading-ui-lab/actions/workflows/ci.yml)

A real-time trading UI portfolio piece: the same live order book and trade
tape, built multiple times against a real Binance market-data feed, each
build demonstrating a different React state-management / rendering
technique and the tradeoffs behind choosing it. Full rationale for every
technique lives in [`PLAN.md`](./PLAN.md); measured results across variants
live in [`BENCHMARK.md`](./BENCHMARK.md).

## What's here

| Route | Status | Technique |
|---|---|---|
| [`/orderbook/zustand`](https://trading-ui-lab-dashboard.vercel.app/orderbook/zustand) | done | Zustand + per-index selectors, identity-preserving reconciliation |
| [`/orderbook/jotai`](https://trading-ui-lab-dashboard.vercel.app/orderbook/jotai) | done | Jotai, one atom per price level (`atomFamily`) |
| `/orderbook/canvas` | not started | Imperative `<canvas>` rendering, React only for chrome |
| `/multi-symbol/virtualized` | not started | `react-window` baseline over an unbounded symbol list |
| `/multi-symbol/windowed` | not started | Virtualization + windowed WS subscription lifecycle |

Each order book route is doc-first: it opens on an explainer page (what the
variant demonstrates, how its subscription model actually works, an
architecture diagram, an animated fine-grained-reactivity visualization,
and a real bug caught building it), with a link to the live, WS-connected
demo at `/live`.

Shared across every variant: a hand-rolled WS resilience layer
(`packages/ws-resilient-socket`) — connection state machine, snapshot +
diff resync on reconnect, `useSyncExternalStore`-based hooks — and a
trade tape that reuses the same feed/store regardless of which order book
variant is mounted alongside it.

## Repo structure

pnpm workspaces, no build-system monorepo tool:

```
apps/dashboard          single deployed Next.js app, one route per variant
packages/
  ws-resilient-socket    WS state machine, resync, shared by every variant
  orderbook-zustand      Order book variant A
  orderbook-jotai        Order book variant B
  orderbook-canvas       Order book variant C (not started)
  multi-symbol-virtualized  Multi-symbol dashboard variant A (not started)
  multi-symbol-windowed     Multi-symbol dashboard variant B (not started)
  shared-ui              Store-agnostic primitives shared across variants
                          (feed configs, presentational rows, trade tape)
```

## Local dev

```bash
pnpm install
pnpm --filter @trading-ui-lab/dashboard dev
```

Runs against the real Binance public market-data endpoints
(`data-api.binance.vision` / `data-stream.binance.vision` — the
geo-unrestricted mirror, see `packages/shared-ui/src/binanceDepthFeed.ts`),
no API key required.

## Checks

```bash
pnpm -r run typecheck
pnpm -r run test
pnpm --filter @trading-ui-lab/dashboard exec playwright test   # e2e
pnpm --filter @trading-ui-lab/dashboard run lhci               # Lighthouse
```

All four run in CI on every push to `main` and every PR; a deploy to
production follows once they pass.
