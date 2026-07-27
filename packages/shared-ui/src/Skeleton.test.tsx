// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Skeleton } from "./Skeleton";

describe("Skeleton", () => {
  it("renders an aria-hidden pulsing bar", () => {
    const { container } = render(<Skeleton className="h-4 w-16" />);
    const el = container.firstElementChild;
    expect(el?.getAttribute("aria-hidden")).toBe("true");
    expect(el?.className).toMatch(/animate-pulse/);
    expect(el?.className).toMatch(/h-4 w-16/);
  });

  it("applies an inline style for sizes a className can't express", () => {
    const { container } = render(<Skeleton style={{ height: "42%" }} />);
    expect((container.firstElementChild as HTMLElement).style.height).toBe("42%");
  });
});
