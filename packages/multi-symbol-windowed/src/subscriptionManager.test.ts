import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSubscriptionManager } from "./subscriptionManager";

describe("createSubscriptionManager", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does nothing until the debounce settles", () => {
    const onSubscribe = vi.fn();
    const onUnsubscribe = vi.fn();
    const manager = createSubscriptionManager({ onSubscribe, onUnsubscribe, debounceMs: 200 });

    manager.setVisibleSymbols(["BTCUSDT", "ETHUSDT"]);
    vi.advanceTimersByTime(199);

    expect(onSubscribe).not.toHaveBeenCalled();
  });

  it("subscribes the settled visible set in a single batched call", () => {
    const onSubscribe = vi.fn();
    const onUnsubscribe = vi.fn();
    const manager = createSubscriptionManager({ onSubscribe, onUnsubscribe, debounceMs: 200 });

    manager.setVisibleSymbols(["BTCUSDT", "ETHUSDT"]);
    vi.advanceTimersByTime(200);

    expect(onSubscribe).toHaveBeenCalledTimes(1);
    expect(onSubscribe).toHaveBeenCalledWith(["BTCUSDT", "ETHUSDT"]);
    expect(onUnsubscribe).not.toHaveBeenCalled();
  });

  it("collapses rapid successive calls (fast scroll) into one flush of only the last settled set", () => {
    const onSubscribe = vi.fn();
    const onUnsubscribe = vi.fn();
    const manager = createSubscriptionManager({ onSubscribe, onUnsubscribe, debounceMs: 200 });

    manager.setVisibleSymbols(["BTCUSDT"]);
    vi.advanceTimersByTime(50);
    manager.setVisibleSymbols(["ETHUSDT"]);
    vi.advanceTimersByTime(50);
    manager.setVisibleSymbols(["BNBUSDT"]);
    vi.advanceTimersByTime(200);

    expect(onSubscribe).toHaveBeenCalledTimes(1);
    expect(onSubscribe).toHaveBeenCalledWith(["BNBUSDT"]);
    expect(onUnsubscribe).not.toHaveBeenCalled();
  });

  it("only subscribes symbols newly entering the set, not ones already active", () => {
    const onSubscribe = vi.fn();
    const onUnsubscribe = vi.fn();
    const manager = createSubscriptionManager({ onSubscribe, onUnsubscribe, debounceMs: 200 });

    manager.setVisibleSymbols(["BTCUSDT", "ETHUSDT"]);
    vi.advanceTimersByTime(200);
    onSubscribe.mockClear();

    manager.setVisibleSymbols(["ETHUSDT", "BNBUSDT"]);
    vi.advanceTimersByTime(200);

    expect(onSubscribe).toHaveBeenCalledTimes(1);
    expect(onSubscribe).toHaveBeenCalledWith(["BNBUSDT"]);
  });

  it("unsubscribes a symbol once it drops out of the visible set (count hits zero)", () => {
    const onSubscribe = vi.fn();
    const onUnsubscribe = vi.fn();
    const manager = createSubscriptionManager({ onSubscribe, onUnsubscribe, debounceMs: 200 });

    manager.setVisibleSymbols(["BTCUSDT", "ETHUSDT"]);
    vi.advanceTimersByTime(200);

    manager.setVisibleSymbols(["ETHUSDT"]);
    vi.advanceTimersByTime(200);

    expect(onUnsubscribe).toHaveBeenCalledTimes(1);
    expect(onUnsubscribe).toHaveBeenCalledWith(["BTCUSDT"]);
  });

  it("scrolling away and back within one debounce window never fires a message for that symbol", () => {
    const onSubscribe = vi.fn();
    const onUnsubscribe = vi.fn();
    const manager = createSubscriptionManager({ onSubscribe, onUnsubscribe, debounceMs: 200 });

    manager.setVisibleSymbols(["BTCUSDT"]);
    vi.advanceTimersByTime(200);
    onSubscribe.mockClear();

    manager.setVisibleSymbols([]);
    vi.advanceTimersByTime(50);
    manager.setVisibleSymbols(["BTCUSDT"]);
    vi.advanceTimersByTime(200);

    expect(onSubscribe).not.toHaveBeenCalled();
    expect(onUnsubscribe).not.toHaveBeenCalled();
  });

  it("resync re-issues SUBSCRIBE for the currently active set without changing membership", () => {
    const onSubscribe = vi.fn();
    const onUnsubscribe = vi.fn();
    const manager = createSubscriptionManager({ onSubscribe, onUnsubscribe, debounceMs: 200 });

    manager.setVisibleSymbols(["BTCUSDT", "ETHUSDT"]);
    vi.advanceTimersByTime(200);
    onSubscribe.mockClear();

    manager.resync();

    expect(onSubscribe).toHaveBeenCalledTimes(1);
    expect(onSubscribe).toHaveBeenCalledWith(expect.arrayContaining(["BTCUSDT", "ETHUSDT"]));
    expect(onUnsubscribe).not.toHaveBeenCalled();
  });

  it("resync is a no-op when nothing is active", () => {
    const onSubscribe = vi.fn();
    const onUnsubscribe = vi.fn();
    const manager = createSubscriptionManager({ onSubscribe, onUnsubscribe });

    manager.resync();

    expect(onSubscribe).not.toHaveBeenCalled();
  });

  it("dispose unsubscribes everything active and cancels a pending debounce", () => {
    const onSubscribe = vi.fn();
    const onUnsubscribe = vi.fn();
    const manager = createSubscriptionManager({ onSubscribe, onUnsubscribe, debounceMs: 200 });

    manager.setVisibleSymbols(["BTCUSDT", "ETHUSDT"]);
    vi.advanceTimersByTime(200);
    onSubscribe.mockClear();

    manager.setVisibleSymbols(["BNBUSDT"]);
    manager.dispose();
    vi.advanceTimersByTime(200);

    expect(onSubscribe).not.toHaveBeenCalled();
    expect(onUnsubscribe).toHaveBeenCalledTimes(1);
    expect(onUnsubscribe).toHaveBeenCalledWith(expect.arrayContaining(["BTCUSDT", "ETHUSDT"]));
  });

  it("dispose is a no-op when nothing is active", () => {
    const onSubscribe = vi.fn();
    const onUnsubscribe = vi.fn();
    const manager = createSubscriptionManager({ onSubscribe, onUnsubscribe });

    manager.dispose();

    expect(onUnsubscribe).not.toHaveBeenCalled();
  });
});
