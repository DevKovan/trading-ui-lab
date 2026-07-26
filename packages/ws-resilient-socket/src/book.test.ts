import { describe, expect, it } from "vitest";
import { applyDiffToBook, bookFromSnapshot, bookToLevels } from "./book";
import type { DepthSnapshot } from "./types";

const snapshot: DepthSnapshot = {
  lastUpdateId: 1,
  bids: [
    { price: 100, size: 1 },
    { price: 99, size: 2 },
  ],
  asks: [
    { price: 101, size: 1 },
    { price: 102, size: 3 },
  ],
};

describe("bookFromSnapshot / bookToLevels", () => {
  it("round-trips a snapshot, sorting bids desc and asks asc", () => {
    const book = bookFromSnapshot(snapshot);
    expect(bookToLevels(book)).toEqual({
      bids: [
        { price: 100, size: 1 },
        { price: 99, size: 2 },
      ],
      asks: [
        { price: 101, size: 1 },
        { price: 102, size: 3 },
      ],
    });
  });
});

describe("applyDiffToBook", () => {
  it("updates the size of an existing level", () => {
    const book = bookFromSnapshot(snapshot);
    applyDiffToBook(book, { firstUpdateId: 2, finalUpdateId: 2, bids: [{ price: 100, size: 5 }], asks: [] });
    expect(bookToLevels(book).bids[0]).toEqual({ price: 100, size: 5 });
  });

  it("inserts a new level not present in the snapshot", () => {
    const book = bookFromSnapshot(snapshot);
    applyDiffToBook(book, { firstUpdateId: 2, finalUpdateId: 2, bids: [], asks: [{ price: 103, size: 4 }] });
    expect(bookToLevels(book).asks).toEqual([
      { price: 101, size: 1 },
      { price: 102, size: 3 },
      { price: 103, size: 4 },
    ]);
  });

  it("removes a level when its size drops to 0", () => {
    const book = bookFromSnapshot(snapshot);
    applyDiffToBook(book, { firstUpdateId: 2, finalUpdateId: 2, bids: [{ price: 99, size: 0 }], asks: [] });
    expect(bookToLevels(book).bids).toEqual([{ price: 100, size: 1 }]);
  });
});
