import { describe, expect, it } from "vitest";
import { reconcileLevels } from "./reconcile";

describe("reconcileLevels", () => {
  it("returns next as-is when there is no previous state", () => {
    const next = [{ price: 100, size: 1 }];
    expect(reconcileLevels([], next)).toBe(next);
  });

  it("reuses the previous object reference for an unchanged level", () => {
    const prev = [{ price: 100, size: 1 }, { price: 99, size: 2 }];
    const next = [{ price: 100, size: 1 }, { price: 99, size: 2 }];

    const result = reconcileLevels(prev, next);

    expect(result[0]).toBe(prev[0]);
    expect(result[1]).toBe(prev[1]);
  });

  it("uses the new object for a level whose size changed", () => {
    const prev = [{ price: 100, size: 1 }];
    const next = [{ price: 100, size: 5 }];

    const result = reconcileLevels(prev, next);

    expect(result[0]).toBe(next[0]);
    expect(result[0]).not.toBe(prev[0]);
  });

  it("leaves levels at other prices untouched when one level changes", () => {
    const prev = [
      { price: 102, size: 1 },
      { price: 101, size: 1 },
      { price: 100, size: 1 },
    ];
    const next = [
      { price: 102, size: 1 },
      { price: 101, size: 9 },
      { price: 100, size: 1 },
    ];

    const result = reconcileLevels(prev, next);

    expect(result[0]).toBe(prev[0]);
    expect(result[1]).toBe(next[1]);
    expect(result[1]).not.toBe(prev[1]);
    expect(result[2]).toBe(prev[2]);
  });

  it("uses the new object for a price level that just entered the book", () => {
    const prev = [{ price: 100, size: 1 }];
    const next = [{ price: 100, size: 1 }, { price: 98, size: 3 }];

    const result = reconcileLevels(prev, next);

    expect(result[0]).toBe(prev[0]);
    expect(result[1]).toBe(next[1]);
  });
});
