// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useWindowedSymbolStore } from "./store";
import { useFilteredSymbolIds } from "./useFilteredSymbolIds";

describe("useFilteredSymbolIds", () => {
  beforeEach(() => {
    useWindowedSymbolStore.setState({
      connectionState: "live",
      symbolIds: ["BTCUSDT", "ETHUSDT", "BNBUSDT"],
      symbols: {},
    });
  });

  it("returns every id when the query is empty", () => {
    const { result } = renderHook(() => useFilteredSymbolIds());
    expect(result.current.filteredIds).toEqual(["BTCUSDT", "ETHUSDT", "BNBUSDT"]);
  });

  it("filters case-insensitively by substring", async () => {
    const { result } = renderHook(() => useFilteredSymbolIds());

    act(() => {
      result.current.setQuery("eth");
    });

    await act(async () => {});

    expect(result.current.filteredIds).toEqual(["ETHUSDT"]);
    expect(result.current.query).toBe("eth");
  });

  it("keeps the same filteredIds reference when only symbol ticker data changes", () => {
    const { result } = renderHook(() => useFilteredSymbolIds());
    const before = result.current.filteredIds;

    act(() => {
      useWindowedSymbolStore.setState({ symbols: { BTCUSDT: { price: 1, changePercent: 1 } } });
    });

    expect(result.current.filteredIds).toBe(before);
  });
});
