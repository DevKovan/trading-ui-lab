// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TokenIcon } from "./TokenIcon";

describe("TokenIcon", () => {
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
});
