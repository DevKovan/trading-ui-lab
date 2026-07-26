// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PriceLevelRow } from "./PriceLevelRow";

describe("PriceLevelRow flash-on-update", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("flashes up when the same level's size increases", () => {
    const { rerender } = render(<PriceLevelRow price={100} size={1} side="bid" />);
    rerender(<PriceLevelRow price={100} size={2} side="bid" />);

    expect(screen.getByText("2.0000").getAttribute("data-flash")).toBe("up");
  });

  it("flashes down when the same level's size decreases", () => {
    const { rerender } = render(<PriceLevelRow price={100} size={2} side="bid" />);
    rerender(<PriceLevelRow price={100} size={1} side="bid" />);

    expect(screen.getByText("1.0000").getAttribute("data-flash")).toBe("down");
  });

  it("does not flash when the price changes — a different level swapped into this row", () => {
    const { rerender } = render(<PriceLevelRow price={100} size={1} side="bid" />);
    rerender(<PriceLevelRow price={99} size={5} side="bid" />);

    expect(screen.getByText("5.0000").getAttribute("data-flash")).toBeNull();
  });

  it("does not flash on the initial render", () => {
    render(<PriceLevelRow price={100} size={1} side="bid" />);
    expect(screen.getByText("1.0000").getAttribute("data-flash")).toBeNull();
  });

  it("clears the flash after the flash duration", () => {
    const { rerender } = render(<PriceLevelRow price={100} size={1} side="bid" />);
    rerender(<PriceLevelRow price={100} size={2} side="bid" />);
    expect(screen.getByText("2.0000").getAttribute("data-flash")).toBe("up");

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByText("2.0000").getAttribute("data-flash")).toBeNull();
  });
});
