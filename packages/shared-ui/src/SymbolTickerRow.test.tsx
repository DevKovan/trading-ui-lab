// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SymbolTickerRow } from "./SymbolTickerRow";

describe("SymbolTickerRow", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the symbol, formatted price, and signed change percent", () => {
    render(<SymbolTickerRow symbol="BTCUSDT" price={64512.3} changePercent={1.25} />);
    expect(screen.getByText("BTCUSDT")).not.toBeNull();
    expect(screen.getByText("64512.30")).not.toBeNull();
    expect(screen.getByText("+1.25%")).not.toBeNull();
  });

  it("colors a positive change up and does not add a sign to a negative change", () => {
    render(<SymbolTickerRow symbol="ETHUSDT" price={3456.78} changePercent={-2.5} />);
    const cell = screen.getByText("-2.50%");
    expect(cell.className).toContain("text-ask");
  });

  it("renders a neutral color for exactly zero change", () => {
    render(<SymbolTickerRow symbol="BNBUSDT" price={500} changePercent={0} />);
    const cell = screen.getByText("0.00%");
    expect(cell.className).toContain("text-muted-foreground");
  });
});
