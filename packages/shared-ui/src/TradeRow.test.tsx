// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TradeRow } from "./TradeRow";

describe("TradeRow flash-on-mount", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("flashes buy-side green on mount", () => {
    render(<TradeRow price={100} size={1} side="buy" time={0} />);
    expect(screen.getByText("1.0000").getAttribute("data-flash")).toBe("buy");
  });

  it("flashes sell-side red on mount", () => {
    render(<TradeRow price={100} size={1} side="sell" time={0} />);
    expect(screen.getByText("1.0000").getAttribute("data-flash")).toBe("sell");
  });

  it("clears the flash after the flash duration", () => {
    render(<TradeRow price={100} size={1} side="buy" time={0} />);
    expect(screen.getByText("1.0000").getAttribute("data-flash")).toBe("buy");

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByText("1.0000").getAttribute("data-flash")).toBeNull();
  });

  it("renders price, size, and time columns", () => {
    const time = new Date(2024, 0, 1, 9, 5, 3).getTime();
    render(<TradeRow price={64512.345} size={0.5} side="buy" time={time} />);

    expect(screen.getByText("64512.35")).not.toBeNull();
    expect(screen.getByText("0.5000")).not.toBeNull();
    expect(screen.getByText("09:05:03")).not.toBeNull();
  });

  it("gives the row an accessible name that states buy/sell in words, not just color", () => {
    render(<TradeRow price={64512.34} size={0.2841} side="sell" time={0} />);
    const row = screen.getByRole("row");
    expect(row.getAttribute("aria-label")).toMatch(/^Sell /);
  });

  it("does not tint the price cell's background, only the size cell", () => {
    render(<TradeRow price={100} size={1} side="buy" time={0} />);
    const priceCell = screen.getByText("100.00").closest('[role="cell"]');
    expect(priceCell?.className).not.toMatch(/bg-bid|bg-ask/);
  });
});
