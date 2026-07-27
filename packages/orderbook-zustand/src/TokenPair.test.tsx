// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TokenPair } from "./TokenPair";

describe("TokenPair", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders both the base and quote glyphs", () => {
    render(<TokenPair base="BTC" quote="USDT" />);
    expect(screen.getByText("₿")).not.toBeNull();
    expect(screen.getByText("₮")).not.toBeNull();
  });

  it("offsets the quote icon to overlap the base icon, scaled to size", () => {
    render(<TokenPair base="ETH" quote="USDT" size={40} />);
    const quoteIcon = screen.getByText("₮");
    expect(quoteIcon.style.marginLeft).toBe("-16px");
  });
});
