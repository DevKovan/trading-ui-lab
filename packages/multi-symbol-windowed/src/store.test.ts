import { beforeEach, describe, expect, it } from "vitest";
import { useWindowedSymbolStore } from "./store";

describe("useWindowedSymbolStore", () => {
  beforeEach(() => {
    useWindowedSymbolStore.setState({ connectionState: "disconnected", symbolIds: [], symbols: {} });
  });

  it("loadUniverse seeds symbolIds and symbols from the REST snapshot", () => {
    useWindowedSymbolStore.getState().loadUniverse([
      { symbol: "ETHUSDT", price: 50, changePercent: -1 },
      { symbol: "BTCUSDT", price: 100, changePercent: 1 },
    ]);

    const state = useWindowedSymbolStore.getState();
    expect(state.symbolIds).toEqual(["ETHUSDT", "BTCUSDT"]);
    expect(state.symbols).toEqual({
      ETHUSDT: { price: 50, changePercent: -1 },
      BTCUSDT: { price: 100, changePercent: 1 },
    });
  });

  it("applyTickers updates connectionState and merges into symbols without touching symbolIds", () => {
    useWindowedSymbolStore.getState().loadUniverse([{ symbol: "BTCUSDT", price: 100, changePercent: 1 }]);
    const idsBefore = useWindowedSymbolStore.getState().symbolIds;

    useWindowedSymbolStore.getState().applyTickers("live", [{ symbol: "BTCUSDT", price: 105, changePercent: 5 }]);

    const state = useWindowedSymbolStore.getState();
    expect(state.connectionState).toBe("live");
    expect(state.symbols.BTCUSDT).toEqual({ price: 105, changePercent: 5 });
    expect(state.symbolIds).toBe(idsBefore);
  });

  it("loadUniverse never overwrites a symbol that already has live data (REST snapshot arriving after a WS tick)", () => {
    useWindowedSymbolStore.getState().applyTickers("live", [{ symbol: "BTCUSDT", price: 999, changePercent: 9 }]);

    useWindowedSymbolStore.getState().loadUniverse([
      { symbol: "BTCUSDT", price: 100, changePercent: 1 },
      { symbol: "ETHUSDT", price: 50, changePercent: -1 },
    ]);

    const state = useWindowedSymbolStore.getState();
    expect(state.symbols.BTCUSDT).toEqual({ price: 999, changePercent: 9 });
    expect(state.symbols.ETHUSDT).toEqual({ price: 50, changePercent: -1 });
    expect(state.symbolIds).toEqual(["BTCUSDT", "ETHUSDT"]);
  });

  it("preserves identity of an untouched symbol across two applyTickers calls", () => {
    useWindowedSymbolStore.getState().loadUniverse([
      { symbol: "BTCUSDT", price: 100, changePercent: 1 },
      { symbol: "ETHUSDT", price: 50, changePercent: -1 },
    ]);
    const firstEntry = useWindowedSymbolStore.getState().symbols.BTCUSDT;

    useWindowedSymbolStore.getState().applyTickers("live", [{ symbol: "ETHUSDT", price: 55, changePercent: 2 }]);

    expect(useWindowedSymbolStore.getState().symbols.BTCUSDT).toBe(firstEntry);
  });
});
