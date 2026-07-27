// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TokenIcon } from "./TokenIcon";

describe("TokenIcon", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the known glyph for BTC", () => {
    render(<TokenIcon token="BTC" />);
    expect(screen.getByText("₿")).toBeTruthy();
  });

  it("renders the known glyph for USDT", () => {
    render(<TokenIcon token="USDT" />);
    expect(screen.getByText("₮")).toBeTruthy();
  });

  it("falls back to a first-letter monogram for an unknown token", () => {
    render(<TokenIcon token="ethereum" />);
    expect(screen.getByText("E")).toBeTruthy();
  });

  it.each([
    ["ETH", "Ξ"],
    ["BNB", "B"],
    ["SOL", "◎"],
    ["XRP", "✕"],
  ])("renders the known glyph for %s", (token, glyph) => {
    render(<TokenIcon token={token} />);
    expect(screen.getByText(glyph)).toBeTruthy();
  });

  it("merges a caller-provided className onto the root span", () => {
    render(<TokenIcon token="BTC" className="ring-2 ring-background" />);
    expect(screen.getByText("₿").className).toMatch(/ring-2 ring-background/);
  });
});
