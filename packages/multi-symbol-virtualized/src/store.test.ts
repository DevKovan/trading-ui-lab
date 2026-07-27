import { beforeEach, describe, expect, it } from "vitest";
import { useMultiSymbolStore } from "./store";

describe("useMultiSymbolStore", () => {
  beforeEach(() => {
    useMultiSymbolStore.setState({ connectionState: "disconnected", symbolIds: [], symbols: {} });
  });

  it("applies a batch of ticker updates and stores the connection state", () => {
    useMultiSymbolStore.getState().applyTickers("live", [
      { symbol: "BTCUSDT", price: 64512.34, changePercent: 1.25 },
    ]);

    const state = useMultiSymbolStore.getState();
    expect(state.connectionState).toBe("live");
    expect(state.symbolIds).toEqual(["BTCUSDT"]);
    expect(state.symbols.BTCUSDT).toEqual({ price: 64512.34, changePercent: 1.25 });
  });

  it("preserves identity of an untouched symbol across two applyTickers calls", () => {
    useMultiSymbolStore.getState().applyTickers("live", [{ symbol: "BTCUSDT", price: 100, changePercent: 1 }]);
    const firstEntry = useMultiSymbolStore.getState().symbols.BTCUSDT;

    useMultiSymbolStore.getState().applyTickers("live", [{ symbol: "ETHUSDT", price: 50, changePercent: -1 }]);
    const secondEntry = useMultiSymbolStore.getState().symbols.BTCUSDT;

    expect(secondEntry).toBe(firstEntry);
  });
});
