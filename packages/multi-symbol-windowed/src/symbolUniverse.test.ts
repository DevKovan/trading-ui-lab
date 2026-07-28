import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchSymbolUniverse, parseSymbolUniverseResponse } from "./symbolUniverse";

describe("parseSymbolUniverseResponse", () => {
  it("converts string fields to numbers and sorts by symbol", () => {
    const result = parseSymbolUniverseResponse([
      { symbol: "ETHUSDT", lastPrice: "3456.78", priceChangePercent: "-2.51" },
      { symbol: "BTCUSDT", lastPrice: "64512.34", priceChangePercent: "1.87" },
    ]);

    expect(result).toEqual([
      { symbol: "BTCUSDT", price: 64512.34, changePercent: 1.87 },
      { symbol: "ETHUSDT", price: 3456.78, changePercent: -2.51 },
    ]);
  });
});

describe("fetchSymbolUniverse", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requests /ticker/24hr with no symbol param and parses the response", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      expect(url).toBe("https://example.test/api/v3/ticker/24hr");
      return {
        ok: true,
        json: async () => [{ symbol: "BTCUSDT", lastPrice: "100", priceChangePercent: "1" }],
      } as Response;
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchSymbolUniverse({ restBase: "https://example.test/api/v3" });

    expect(result).toEqual([{ symbol: "BTCUSDT", price: 100, changePercent: 1 }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws when the response is not ok", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 451 }) as Response),
    );

    await expect(fetchSymbolUniverse({ restBase: "https://example.test/api/v3" })).rejects.toThrow("451");
  });
});
