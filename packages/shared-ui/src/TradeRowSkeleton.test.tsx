// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TradeRowSkeleton } from "./TradeRowSkeleton";

describe("TradeRowSkeleton", () => {
  it("renders a row hidden from the accessibility tree", () => {
    const { getByRole } = render(<TradeRowSkeleton />);
    expect(getByRole("row", { hidden: true }).getAttribute("aria-hidden")).toBe("true");
  });
});
