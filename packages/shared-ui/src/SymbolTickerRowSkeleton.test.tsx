// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SymbolTickerRowSkeleton } from "./SymbolTickerRowSkeleton";

describe("SymbolTickerRowSkeleton", () => {
  it("renders a row hidden from the accessibility tree", () => {
    const { getByRole } = render(<SymbolTickerRowSkeleton />);
    expect(getByRole("row", { hidden: true }).getAttribute("aria-hidden")).toBe("true");
  });
});
