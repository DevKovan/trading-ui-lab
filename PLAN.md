# Real-Time Trading UI Portfolio — Detailed Build Plan

Framing: a Principal Front-End Engineer portfolio piece for real-time trading UI work — built as a general-purpose experiment, not tied to one employer or application.
Focus: real-time data handling, rendering performance, state management under constant updates.

---

## 0. Repo Structure (pnpm workspaces, no Nx)

```
/apps
  /dashboard                    ← single deployed Next.js app, tabs/routes per variant
/packages
  /ws-resilient-socket           ← Project 3, shared by everything
  /orderbook-zustand             ← Project 1, variant A
  /orderbook-jotai                ← Project 1, variant B
  /orderbook-canvas               ← Project 1, variant C (stretch)
  /multi-symbol-virtualized       ← Project 2, variant A
  /multi-symbol-windowed          ← Project 2, variant B
  /shared-ui                      ← shared primitives (price cell, flash animation, FPS overlay)
pnpm-workspace.yaml
BENCHMARK.md
```

One live URL, e.g. `dashboard.vercel.app`, with nav: `/orderbook/zustand`, `/orderbook/jotai`, `/orderbook/canvas`, `/multi-symbol/virtualized`, `/multi-symbol/windowed`.

---

## 1. Project 1 — Live Order Book + Trade Tape

### Data shape
Binance `depth20@100ms` (or full `depth` diff stream) gives ~20 bid/ask levels. This matters: **order book depth is naturally small and bounded (~20–50 rows)**. That changes the technique choice vs. the trade tape / symbol list, which are unbounded/scrolling.

### React techniques to apply, per variant

**A. Zustand + selectors**
- Store: `{ bids: PriceLevel[], asks: PriceLevel[] }` keyed by price as Map internally, array for render.
- Each row subscribes via `useStore(s => s.bids[i])` with a custom equality function (`shallow` or manual) so a change to level 5 doesn't re-render level 12.
- Since depth is bounded (~20 rows), **skip virtualization here** — react-window adds overhead (scroll math, measured rows) for no benefit on a fixed 20-row grid. Virtualizing a list smaller than the viewport is a common overcorrection; worth noting explicitly in your README that you *considered and rejected* it.
- Use `React.memo` on the row component + primitive props only (price, size, side) so memo comparison is cheap (no object identity churn).
- Batch incoming WS messages: buffer diffs in a ref, flush into the store once per `requestAnimationFrame` — decouples network message rate (could be 50+/sec) from React commit rate (capped at 60fps).

**B. Jotai atom-per-price-level**
- `atomFamily(price => atom(level))` — each row is its own atom.
- Row component: `const level = useAtomValue(priceAtom)` — only that atom's subscribers re-render.
- Cleanup matters: call `atomFamily.remove(price)` when a level leaves the book, or you leak atoms during a long-running demo (a real bug worth catching and writing up).
- Still no virtualization — same reasoning as A, bounded row count.
- This variant is where `useSyncExternalStore` under the hood (Jotai/Zustand both use it) is worth understanding and mentioning: it's the React 18 primitive that makes external-store subscriptions tear-free under concurrent rendering.

**C. Canvas / imperative (stretch)**
- Order book grid drawn on `<canvas>`, driven by a plain event emitter, React only renders the surrounding chrome (header, controls).
- Redraw driven by `requestAnimationFrame` loop reading latest state from a ref — never triggers React reconciliation for the hot path.
- Worth building specifically to demonstrate you know **when to leave React entirely** — a genuinely senior signal, but keep it as the third variant, not the default.

### Trade tape (shared across variants)
- Unbounded stream, but only last ~50–100 trades are shown → fixed-length array (`slice(-100)`), not full virtualization needed either.
- New trade insertion: prepend + CSS transform slide-in, use `key={tradeId}` (not index) so React correctly tracks identity through the animation.
- Flash-on-update: color flash via CSS class toggle + `useEffect` cleanup timeout, not inline style thrash.

---

## 2. Project 2 — Multi-Symbol Dashboard

This is genuinely unbounded (could be 500+ symbols), so **this is where react-window/react-virtual earns its place** — contrast this directly with Project 1 in your README to show you're choosing tools per-problem, not applying one pattern everywhere.

### A. react-window (or `@tanstack/react-virtual`) baseline
- `FixedSizeList` (rows are uniform height — ticker rows) over `AutoSizer` for responsive height.
- WS updates flow into a Zustand store keyed by symbol; each row does `useStore(s => s.symbols[symbolId])`.
- Even virtualized, if the store update triggers the *parent* list to re-render, you lose the benefit — so the list container must **not** subscribe to symbol data at all, only row components do.
- Watch for the classic virtualization bug: if row height varies (e.g. some symbols show extra info), use `VariableSizeList` with measured heights, or you get scroll jank.

### B. Windowed subscriptions (virtualization + subscription lifecycle)
- Combine `react-window`'s `onItemsRendered` callback with WS subscribe/unsubscribe: only symbols currently in the visible range (+ small overscan buffer) have active WS channels.
- Requires a subscription manager: ref-counted map of `symbol → subscriberCount`, unsubscribe from the exchange stream when count hits 0, debounce on fast scroll to avoid subscribe/unsubscribe thrashing.
- This is the technique that separates "I virtualized a list" from "I understood the actual cost was network + parsing, not just DOM nodes" — call this out explicitly in the write-up.

### C. Web Worker ingestion (stretch, pairs with either A or B)
- WS connection + JSON parsing + diffing happens inside a Worker.
- Worker posts back **pre-batched, already-diffed** updates (e.g. every 16ms) rather than raw messages — main thread never parses JSON or does book math.
- `postMessage` payloads should be small, structured deltas, not full snapshots, to avoid serialization cost eating the gain.

### Concurrent React features worth demonstrating here
- `useDeferredValue` on a symbol search/filter input, so typing stays instant even while the underlying list is receiving high-frequency updates.
- `useTransition` when switching between "all symbols" and "favorites" view, marking the list swap as non-urgent so it doesn't block a paint that's mid-flight from a price update.

---

## 3. Project 3 — WebSocket Resilience Layer

Not React-rendering-specific, but the hook design is:

- Implemented as a custom hook wrapping `useSyncExternalStore` (the same primitive Zustand/Jotai use internally) so the socket's connection state and latest data are exposed to React in a tear-safe way, without needing Zustand/Jotai as a dependency for this package specifically.
- State machine (`disconnected → connecting → syncing → live → stale → reconnecting`) modeled explicitly — plain hand-rolled reducer is enough, XState is optional polish.
- Snapshot + diff resync on reconnect or sequence-gap detection (matches Binance's documented reconnection procedure): fetch REST snapshot, buffer live diffs during fetch, replay buffered diffs on top once snapshot lands.
- This package is imported by both Project 1 and Project 2 — that reuse is itself evidence for the "shared library, not copy-pasted" claim in your README.

---

## 4. Cross-Cutting Rendering Techniques (apply throughout)

| Technique | Where it applies | Why |
|---|---|---|
| `requestAnimationFrame` batching | Order book, trade tape | Decouples WS message rate from React commit rate |
| Row-level memoization (`React.memo` + primitive props) | All lists/grids | Cheap prop comparison, avoids parent-driven re-renders |
| Selector-based external store subscriptions | Zustand/Jotai variants | Fine-grained reactivity, avoids whole-store re-renders |
| List virtualization (react-window / react-virtual) | Multi-symbol dashboard only | Unbounded row count; **not** used on bounded order book |
| Web Worker offloading | Multi-symbol ingestion (stretch) | Keeps parsing/diffing off main thread |
| `useDeferredValue` / `useTransition` | Symbol search/filter | Keeps input responsive under background update load |
| `useSyncExternalStore` | Resilience hook, understanding Zustand/Jotai internals | Tear-safe external state under concurrent rendering |
| `key` by stable ID, not index | Trade tape insertions | Correct animation/identity tracking on prepend |
| CSS `content-visibility` / `contain` | Off-screen dashboard rows (optional) | Cheap paint containment as a secondary optimization |

---

## 5. Measurement — how you prove any of this actually worked

- **React DevTools Profiler**: record a session per variant under identical synthetic load, compare commit counts and durations.
- **Custom FPS + render-count overlay**: small always-on HUD in each variant (dev-only), screenshot it for the README.
- **Synthetic load generator** (Node WS server, configurable msg/sec: 100 / 500 / 2000 / 5000) — same load script run against every variant so comparisons are apples-to-apples.
- **`why-did-you-render`** (dev dependency) during development to catch unexpected re-renders before they become part of the "final" benchmark numbers.

`BENCHMARK.md` at repo root should be a table: variant × load level × (avg FPS, re-renders/sec, memory after 5 min). This table is the single most persuasive artifact in the whole portfolio.

---

## 6. Suggested Build Order

1. `ws-resilient-socket` package (needed by everything else)
2. Order book variant A (Zustand) — get something live and deployed fast
3. Trade tape (shared component)
4. Order book variant B (Jotai) + first benchmark comparison vs A
5. Multi-symbol variant A (react-window baseline)
6. Multi-symbol variant B (windowed subscriptions) + benchmark vs A
7. `BENCHMARK.md` write-up, deploy dashboard shell tying all routes together
8. Stretch: Canvas order book variant, Web Worker ingestion variant

Steps 1–7 are enough to submit. Step 8 is what pushes it from "strong" to "clearly principal-level."

---

## 7. UI Library Choice

**shadcn/ui** (Radix primitives + Tailwind CSS, components copied into the
repo under `apps/dashboard/src/components/ui` rather than installed as an
opaque dependency), for three reasons:

- **Components live in repo source, fully editable.** A trading UI needs
  hand-tuned dense table rows, flash animations, and tight spacing that a
  boxed component library resists. Owning the component source means
  those tweaks are normal edits, not overrides fighting the library.
- **Radix primitives handle accessibility at the primitive level** — focus
  management, ARIA roles, keyboard nav — so the a11y requirements (WCAG
  AA contrast, keyboard navigability, screen-reader labels) are inherited
  from the primitives rather than bolted on after the fact.
- **Tailwind + CSS variables map directly onto the multi-theme
  requirement.** Each theme preset is a set of CSS custom properties
  (`--background`, `--foreground`, `--primary`, plus trading-specific
  tokens: `--bid`, `--ask`, `--warning`) swapped via a `data-theme`
  attribute/class on `<html>`. Switching themes is a class swap the
  browser repaints, not a theme object flowing through React context —
  no runtime re-render cost the way some CSS-in-JS theming libraries have.

Also: components are unstyled by default, so the visual result is
actually yours — a stronger UI/UX portfolio signal than a recognizably
"default MUI" or "default Ant Design" look.

**Alternatives considered:**
- **MUI** — stronger dense-data components out of the box (DataGrid in
  particular would fit the order book / multi-symbol grids well without
  extra work). Rejected because its component internals aren't meant to
  be edited in place, and its runtime theming (emotion-based) doesn't map
  as cleanly onto the CSS-variable theme-switching approach here.
- **Chakra UI** — simpler theming API than hand-rolling CSS variables.
  Rejected for the same reason as MUI: styling happens through a JS theme
  object and CSS-in-JS at runtime, not static CSS variables toggled by a
  class — more runtime cost per theme switch, and less direct control
  over individual component markup than copied-in source gives.

**Data grid:** shadcn ships a `Table` primitive but no data-grid logic
(sorting, column sizing, virtualization hooks). `@tanstack/react-table`
is used alongside it for the order book and multi-symbol grids —
headless, so it drives table *logic* while shadcn/Tailwind still own all
the markup and styling.
