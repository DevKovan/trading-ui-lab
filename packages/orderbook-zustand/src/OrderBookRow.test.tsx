// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { OrderBookRow } from "./OrderBookRow";
import { useOrderBookStore } from "./store";

describe("OrderBookRow loading state", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders a skeleton row (not nothing) before its level has arrived", () => {
    useOrderBookStore.setState({ connectionState: "connecting", bids: [], asks: [] });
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
    useOrderBookStore.setState({
      connectionState: "live",
      bids: [
        { price: 102, size: 1 },
        { price: 101, size: 1 },
        { price: 100, size: 1 },
      ],
      asks: [],
    });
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

    expect(counts).toEqual({ 0: 1, 1: 1, 2: 1 });

    act(() => {
      useOrderBookStore.getState().applyBook(
        "live",
        [
          { price: 102, size: 1 },
          { price: 101, size: 9 },
          { price: 100, size: 1 },
        ],
        [],
      );
    });

    // Row 1 commits twice for this one update: once for the actual size
    // prop change, once more for PriceLevelRow's own flash-on-update
    // effect setting its flash state (a separate commit Profiler still
    // counts, since it wraps the whole subtree). The invariant this test
    // actually cares about — rows 0 and 2 never re-render from an update
    // that isn't theirs — still holds regardless of that count.
    expect(counts).toEqual({ 0: 1, 1: 3, 2: 1 });
  });
});
