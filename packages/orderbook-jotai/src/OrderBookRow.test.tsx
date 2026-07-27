// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { getDefaultStore } from "jotai";
import { Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { OrderBookRow } from "./OrderBookRow";
import { applyBookAtom, resetBookAtom } from "./store";

const store = getDefaultStore();

describe("OrderBookRow loading state", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders a skeleton row (not nothing) before its level has arrived", () => {
    store.set(resetBookAtom);
    const { getByRole } = render(<OrderBookRow index={0} side="bid" />);
    expect(getByRole("row", { hidden: true })).not.toBeNull();
  });
});

function bumpCount(counts: Record<number, number>, index: number) {
  counts[index] = (counts[index] ?? 0) + 1;
}

function renderCountingRow(index: number, counts: Record<number, number>) {
  counts[index] = 0;
  return (
    <Profiler id={`row-${index}`} onRender={() => bumpCount(counts, index)}>
      <OrderBookRow index={index} side="bid" />
    </Profiler>
  );
}

describe("OrderBookRow", () => {
  beforeEach(() => {
    store.set(resetBookAtom);
    store.set(
      applyBookAtom,
      "live",
      [
        { price: 102, size: 1 },
        { price: 101, size: 1 },
        { price: 100, size: 1 },
      ],
      [],
    );
  });

  it("re-renders only the row whose level changed, not its siblings", () => {
    const counts: Record<number, number> = {};

    render(
      <>
        {renderCountingRow(0, counts)}
        {renderCountingRow(1, counts)}
        {renderCountingRow(2, counts)}
      </>,
    );

    // Jotai's Provider-less useAtomValue commits twice on mount regardless
    // of how many atoms a component reads (verified in isolation with a
    // single atom) — a framework characteristic of its useSyncExternalStore
    // wiring, not something this component's subscriptions cause. So the
    // baseline is captured after mount rather than asserted as a literal
    // count, and what's actually under test is the *delta* from an update.
    const baseline = { ...counts };

    act(() => {
      store.set(
        applyBookAtom,
        "live",
        [
          { price: 102, size: 1 },
          { price: 101, size: 9 },
          { price: 100, size: 1 },
        ],
        [],
      );
    });

    // Rows 0 and 2 get zero additional commits from an update that only
    // touched row 1's level; row 1 gets at least one more (its own size
    // change, plus PriceLevelRow's separate flash-on-update effect commit).
    expect(counts[0]).toBe(baseline[0]);
    expect(counts[2]).toBe(baseline[2]);
    expect(counts[1]).toBeGreaterThan(baseline[1] ?? 0);
  });

  it("re-renders a row when the price at its index changes (a reorder), not just on a size change", () => {
    const counts: Record<number, number> = {};

    render(
      <>
        {renderCountingRow(0, counts)}
        {renderCountingRow(1, counts)}
        {renderCountingRow(2, counts)}
      </>,
    );

    const baseline = { ...counts };

    act(() => {
      // A new best bid pushes every existing level down one slot — index
      // 0's price atom selector must fire even though no *level's* size
      // changed, since a different price now occupies that slot.
      store.set(
        applyBookAtom,
        "live",
        [
          { price: 103, size: 2 },
          { price: 102, size: 1 },
          { price: 101, size: 1 },
        ],
        [],
      );
    });

    expect(counts[0]).toBeGreaterThan(baseline[0] ?? 0);
  });
});
