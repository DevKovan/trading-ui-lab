// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { getBenchmarkFeedOverrides } from "./benchmarkFeedOverrides";

function setSearch(search: string): void {
  window.history.replaceState(null, "", `/orderbook/zustand${search}`);
}

describe("getBenchmarkFeedOverrides", () => {
  afterEach(() => {
    setSearch("");
  });

  it("returns undefined when ?bench=1 is absent", () => {
    setSearch("");
    expect(getBenchmarkFeedOverrides()).toBeUndefined();
  });

  it("returns undefined for any other bench value", () => {
    setSearch("?bench=true");
    expect(getBenchmarkFeedOverrides()).toBeUndefined();
  });

  it("points at the default synthetic host when ?bench=1 with no benchHost", () => {
    setSearch("?bench=1");
    expect(getBenchmarkFeedOverrides()).toEqual({
      wsBase: "ws://localhost:18787",
      restBase: "http://localhost:18787/api/v3/depth",
    });
  });

  it("honors a custom benchHost", () => {
    setSearch("?bench=1&benchHost=127.0.0.1:9000");
    expect(getBenchmarkFeedOverrides()).toEqual({
      wsBase: "ws://127.0.0.1:9000",
      restBase: "http://127.0.0.1:9000/api/v3/depth",
    });
  });
});
