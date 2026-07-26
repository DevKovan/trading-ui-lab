// @vitest-environment jsdom
import { act, render } from "@testing-library/react";
import { Profiler } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { OrderBookRow } from "./OrderBookRow";
import { useOrderBookStore } from "./store";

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

    expect(counts).toEqual({ 0: 1, 1: 2, 2: 1 });
  });
});
