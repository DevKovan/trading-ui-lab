// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LivePriceTicker } from "./LivePriceTicker";
import { useTradeTapeStore } from "./tradeTapeStore";

describe("LivePriceTicker", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useTradeTapeStore.setState({ connectionState: "disconnected", trades: [] });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("renders nothing before any trade has arrived", () => {
    const { container } = render(<LivePriceTicker />);
    expect(container.firstChild).toBeNull();
  });

  it("renders the latest trade price", () => {
    useTradeTapeStore.setState({ trades: [{ id: 1, price: 64512.3, size: 1, side: "buy", timestamp: 0 }] });
    render(<LivePriceTicker />);
    expect(screen.getByText("64512.30")).not.toBeNull();
  });

  it("flashes up when the price rises", () => {
    useTradeTapeStore.setState({ trades: [{ id: 1, price: 100, size: 1, side: "buy", timestamp: 0 }] });
    render(<LivePriceTicker />);

    act(() => {
      useTradeTapeStore.setState({ trades: [{ id: 2, price: 101, size: 1, side: "buy", timestamp: 1 }] });
    });

    expect(screen.getByText("101.00").getAttribute("data-flash")).toBe("up");
  });

  it("flashes down when the price falls", () => {
    useTradeTapeStore.setState({ trades: [{ id: 1, price: 100, size: 1, side: "buy", timestamp: 0 }] });
    render(<LivePriceTicker />);

    act(() => {
      useTradeTapeStore.setState({ trades: [{ id: 2, price: 99, size: 1, side: "sell", timestamp: 1 }] });
    });

    expect(screen.getByText("99.00").getAttribute("data-flash")).toBe("down");
  });

  it("clears the flash after the flash duration", () => {
    useTradeTapeStore.setState({ trades: [{ id: 1, price: 100, size: 1, side: "buy", timestamp: 0 }] });
    render(<LivePriceTicker />);

    act(() => {
      useTradeTapeStore.setState({ trades: [{ id: 2, price: 101, size: 1, side: "buy", timestamp: 1 }] });
    });
    expect(screen.getByText("101.00").getAttribute("data-flash")).toBe("up");

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByText("101.00").getAttribute("data-flash")).toBeNull();
  });
});
