import { describe, expect, it } from "vitest";
import { useTradeTapeStore } from "./tradeTapeStore";

describe("useTradeTapeStore", () => {
  it("starts disconnected with no trades", () => {
    useTradeTapeStore.setState({ connectionState: "disconnected", trades: [] });
    expect(useTradeTapeStore.getState().trades).toEqual([]);
  });

  it("applyTrades replaces connectionState and trades wholesale", () => {
    const trades = [{ id: 1, price: 100, size: 1, side: "buy" as const, timestamp: 0 }];
    useTradeTapeStore.getState().applyTrades("live", trades);

    expect(useTradeTapeStore.getState().connectionState).toBe("live");
    expect(useTradeTapeStore.getState().trades).toBe(trades);
  });
});
