// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import type { WebSocketLike } from "@trading-ui-lab/ws-resilient-socket";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TradeTape } from "./TradeTape";
import { useTradeTapeStore } from "./tradeTapeStore";

class FakeSocket implements WebSocketLike {
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  closed = false;

  send(): void {}

  close(): void {
    this.closed = true;
  }
}

describe("TradeTape", () => {
  beforeEach(() => {
    useTradeTapeStore.setState({ connectionState: "disconnected", trades: [] });
  });

  afterEach(() => {
    cleanup();
  });

  it("shows 20 skeleton rows (not a placeholder line) before any trades arrive", () => {
    render(
      <TradeTape
        config={{ wsUrl: "ws://test", parseMessage: (raw) => JSON.parse(raw), createSocket: () => new FakeSocket() }}
      />,
    );

    expect(screen.getAllByRole("row", { hidden: true })).toHaveLength(20);
  });

  it("fills the remaining slots with skeletons when only some of the 20 rows have real trades", () => {
    useTradeTapeStore.setState({
      connectionState: "live",
      trades: Array.from({ length: 8 }, (_, i) => ({
        id: i,
        price: 100 + i,
        size: 1,
        side: "buy" as const,
        timestamp: i,
      })),
    });

    render(
      <TradeTape
        config={{ wsUrl: "ws://test", parseMessage: (raw) => JSON.parse(raw), createSocket: () => new FakeSocket() }}
      />,
    );

    // 8 real (visible) rows, 12 skeleton rows filling the rest of the
    // fixed 20-row slot — a past bug left the remaining 12 as blank space
    // instead, since skeletons only ever appeared at zero trades, not on
    // a partial fill.
    expect(screen.getAllByRole("row")).toHaveLength(8);
    expect(screen.getAllByRole("row", { hidden: true })).toHaveLength(20);
  });

  it("renders trades from the store, newest first, without re-fetching them itself", () => {
    useTradeTapeStore.setState({
      connectionState: "live",
      trades: [
        { id: 2, price: 101, size: 0.5, side: "sell", timestamp: 0 },
        { id: 1, price: 100, size: 1, side: "buy", timestamp: 0 },
      ],
    });

    render(
      <TradeTape
        config={{ wsUrl: "ws://test", parseMessage: (raw) => JSON.parse(raw), createSocket: () => new FakeSocket() }}
      />,
    );

    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(2);
    expect(rows[0]?.textContent).toContain("101.00");
    expect(rows[1]?.textContent).toContain("100.00");
  });

  it("shows the connection state badge", () => {
    useTradeTapeStore.setState({ connectionState: "live", trades: [] });

    render(
      <TradeTape
        config={{ wsUrl: "ws://test", parseMessage: (raw) => JSON.parse(raw), createSocket: () => new FakeSocket() }}
      />,
    );

    expect(screen.getByText("LIVE")).not.toBeNull();
  });

  it("caps the scroll container to the given maxHeightPx regardless of row count", () => {
    useTradeTapeStore.setState({
      connectionState: "live",
      trades: Array.from({ length: 100 }, (_, i) => ({
        id: i,
        price: 100 + i,
        size: 1,
        side: "buy" as const,
        timestamp: i,
      })),
    });

    render(
      <TradeTape
        config={{ wsUrl: "ws://test", parseMessage: (raw) => JSON.parse(raw), createSocket: () => new FakeSocket() }}
        maxHeightPx={250}
      />,
    );

    expect(screen.getAllByRole("row")).toHaveLength(100);
    expect(screen.getByRole("table", { name: "Recent trades" }).style.maxHeight).toBe("250px");
  });

  it("falls back to a fixed cap when maxHeightPx isn't provided", () => {
    useTradeTapeStore.setState({
      connectionState: "live",
      trades: [{ id: 1, price: 100, size: 1, side: "buy", timestamp: 0 }],
    });

    render(
      <TradeTape
        config={{ wsUrl: "ws://test", parseMessage: (raw) => JSON.parse(raw), createSocket: () => new FakeSocket() }}
      />,
    );

    expect(screen.getByRole("table", { name: "Recent trades" }).style.maxHeight).toBe("420px");
  });
});
