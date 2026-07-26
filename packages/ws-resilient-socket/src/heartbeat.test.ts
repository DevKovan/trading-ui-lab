import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHeartbeatMonitor } from "./heartbeat";

describe("createHeartbeatMonitor", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("fires onTimeout after timeoutMs of silence", () => {
    const onTimeout = vi.fn();
    createHeartbeatMonitor({ timeoutMs: 1000, onTimeout });

    vi.advanceTimersByTime(999);
    expect(onTimeout).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });

  it("resets the clock on markAlive so a live connection never times out", () => {
    const onTimeout = vi.fn();
    const monitor = createHeartbeatMonitor({ timeoutMs: 1000, onTimeout });

    vi.advanceTimersByTime(800);
    monitor.markAlive();
    vi.advanceTimersByTime(800);
    monitor.markAlive();
    vi.advanceTimersByTime(800);

    expect(onTimeout).not.toHaveBeenCalled();
  });

  it("keeps firing onTimeout on a recurring cadence during prolonged silence", () => {
    const onTimeout = vi.fn();
    createHeartbeatMonitor({ timeoutMs: 1000, onTimeout });

    vi.advanceTimersByTime(1000);
    expect(onTimeout).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1000);
    expect(onTimeout).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(2000);
    expect(onTimeout).toHaveBeenCalledTimes(4);
  });

  it("stop() prevents any further timeout from firing", () => {
    const onTimeout = vi.fn();
    const monitor = createHeartbeatMonitor({ timeoutMs: 1000, onTimeout });

    monitor.stop();
    vi.advanceTimersByTime(5000);

    expect(onTimeout).not.toHaveBeenCalled();
  });
});
