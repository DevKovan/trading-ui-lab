import { afterEach, describe, expect, it } from "vitest";
import { consumeRenderCount, recordRender, resetRenderCount } from "./renderStats";

describe("renderStats", () => {
  afterEach(() => {
    resetRenderCount();
  });

  it("counts each recordRender call", () => {
    recordRender();
    recordRender();
    recordRender();
    expect(consumeRenderCount()).toBe(3);
  });

  it("resets the counter to zero after consuming it", () => {
    recordRender();
    consumeRenderCount();
    expect(consumeRenderCount()).toBe(0);
  });

  it("resetRenderCount clears any pending count without returning it", () => {
    recordRender();
    recordRender();
    resetRenderCount();
    expect(consumeRenderCount()).toBe(0);
  });
});
