// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { WindowedSymbolRow } from "./WindowedSymbolRow";
import { useWindowedSymbolStore } from "./store";

describe("WindowedSymbolRow loading state", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders a skeleton row (not nothing) before the REST snapshot has seeded it", () => {
    useWindowedSymbolStore.setState({ connectionState: "connecting", symbolIds: ["BTCUSDT"], symbols: {} });
    const { getByRole } = render(<WindowedSymbolRow index={0} style={{}} data={["BTCUSDT"]} />);
    expect(getByRole("row", { hidden: true })).not.toBeNull();
  });

  it("renders the real row once its ticker exists", () => {
    useWindowedSymbolStore.setState({
      connectionState: "live",
      symbolIds: ["BTCUSDT"],
      symbols: { BTCUSDT: { price: 64512.34, changePercent: 1.25 } },
    });
    render(<WindowedSymbolRow index={0} style={{}} data={["BTCUSDT"]} />);
    expect(screen.getByText("BTCUSDT")).not.toBeNull();
  });
});

function bumpCount(counts: Record<string, number>, id: string) {
  counts[id] = (counts[id] ?? 0) + 1;
}

describe("WindowedSymbolRow", () => {
  beforeEach(() => {
    useWindowedSymbolStore.setState({
      connectionState: "live",
      symbolIds: ["BTCUSDT", "ETHUSDT", "BNBUSDT"],
      symbols: {
        BTCUSDT: { price: 100, changePercent: 1 },
        ETHUSDT: { price: 50, changePercent: -1 },
        BNBUSDT: { price: 10, changePercent: 0 },
      },
    });
  });

  it("re-renders only the row whose symbol changed, not its siblings", () => {
    const counts: Record<string, number> = { BTCUSDT: 0, ETHUSDT: 0, BNBUSDT: 0 };
    const ids = ["BTCUSDT", "ETHUSDT", "BNBUSDT"];

    render(
      <>
        {ids.map((id, index) => (
          <Profiler key={id} id={id} onRender={() => bumpCount(counts, id)}>
            <WindowedSymbolRow index={index} style={{}} data={ids} />
          </Profiler>
        ))}
      </>,
    );

    expect(counts).toEqual({ BTCUSDT: 1, ETHUSDT: 1, BNBUSDT: 1 });

    act(() => {
      useWindowedSymbolStore.getState().applyTickers("live", [{ symbol: "ETHUSDT", price: 55, changePercent: 2 }]);
    });

    expect(counts.BTCUSDT).toBe(1);
    expect(counts.BNBUSDT).toBe(1);
    expect(counts.ETHUSDT).toBeGreaterThan(1);
  });
});
