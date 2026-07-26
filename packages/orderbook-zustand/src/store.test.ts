import { beforeEach, describe, expect, it } from "vitest";
import { useOrderBookStore } from "./store";

describe("useOrderBookStore", () => {
  beforeEach(() => {
    useOrderBookStore.setState({ connectionState: "disconnected", bids: [], asks: [] });
  });

  it("stores the connection state and sorted levels applied to it", () => {
    const bids = [{ price: 100, size: 1 }];
    const asks = [{ price: 101, size: 1 }];

    useOrderBookStore.getState().applyBook("live", bids, asks);

    const state = useOrderBookStore.getState();
    expect(state.connectionState).toBe("live");
    expect(state.bids).toEqual(bids);
    expect(state.asks).toEqual(asks);
  });

  it("preserves identity of unchanged levels across two applyBook calls", () => {
    useOrderBookStore.getState().applyBook("live", [{ price: 100, size: 1 }], []);
    const firstBids = useOrderBookStore.getState().bids;

    useOrderBookStore.getState().applyBook("live", [{ price: 100, size: 1 }], []);
    const secondBids = useOrderBookStore.getState().bids;

    expect(secondBids[0]).toBe(firstBids[0]);
  });
});
