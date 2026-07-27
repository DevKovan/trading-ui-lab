// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PriceLevelRowSkeleton } from "./PriceLevelRowSkeleton";

describe("PriceLevelRowSkeleton", () => {
  it("renders a row hidden from the accessibility tree", () => {
    const { getByRole } = render(<PriceLevelRowSkeleton />);
    expect(getByRole("row", { hidden: true }).getAttribute("aria-hidden")).toBe("true");
  });
});
