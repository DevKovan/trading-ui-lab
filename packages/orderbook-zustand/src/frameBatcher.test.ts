import { describe, expect, it } from "vitest";
import { createFrameBatcher } from "./frameBatcher";

function createManualScheduler() {
  const handles = new Map<number, FrameRequestCallback>();
  let nextHandle = 1;
  return {
    requestFrame: (callback: FrameRequestCallback) => {
      const handle = nextHandle++;
      handles.set(handle, callback);
      return handle;
    },
    cancelFrame: (handle: number) => {
      handles.delete(handle);
    },
    pendingCount: () => handles.size,
    runFrames: (time = 0) => {
      const callbacks = [...handles.values()];
      handles.clear();
      for (const callback of callbacks) {
        callback(time);
      }
    },
  };
}

describe("createFrameBatcher", () => {
  it("does not flush until a frame runs", () => {
    const scheduler = createManualScheduler();
    const flushed: number[] = [];
    const batcher = createFrameBatcher<number>((value) => flushed.push(value), scheduler);

    batcher.push(1);

    expect(flushed).toEqual([]);
  });

  it("flushes the most recently pushed value once the frame runs", () => {
    const scheduler = createManualScheduler();
    const flushed: number[] = [];
    const batcher = createFrameBatcher<number>((value) => flushed.push(value), scheduler);

    batcher.push(1);
    scheduler.runFrames();

    expect(flushed).toEqual([1]);
  });

  it("coalesces multiple pushes between frames into a single flush", () => {
    const scheduler = createManualScheduler();
    const flushed: number[] = [];
    const batcher = createFrameBatcher<number>((value) => flushed.push(value), scheduler);

    batcher.push(1);
    batcher.push(2);
    batcher.push(3);

    expect(scheduler.pendingCount()).toBe(1);

    scheduler.runFrames();

    expect(flushed).toEqual([3]);
  });

  it("schedules a fresh frame for pushes that arrive after a flush", () => {
    const scheduler = createManualScheduler();
    const flushed: number[] = [];
    const batcher = createFrameBatcher<number>((value) => flushed.push(value), scheduler);

    batcher.push(1);
    scheduler.runFrames();
    batcher.push(2);
    scheduler.runFrames();

    expect(flushed).toEqual([1, 2]);
  });

  it("stop() cancels a pending frame and drops the buffered value", () => {
    const scheduler = createManualScheduler();
    const flushed: number[] = [];
    const batcher = createFrameBatcher<number>((value) => flushed.push(value), scheduler);

    batcher.push(1);
    batcher.stop();
    scheduler.runFrames();

    expect(flushed).toEqual([]);
    expect(scheduler.pendingCount()).toBe(0);
  });
});
