export interface FrameBatcherOptions {
  requestFrame?: (callback: FrameRequestCallback) => number;
  cancelFrame?: (handle: number) => void;
}

export interface FrameBatcher<T> {
  /** Buffers the latest value; schedules a flush if one isn't already pending. */
  push: (value: T) => void;
  /** Cancels any pending flush and drops the buffered value. */
  stop: () => void;
}

/**
 * Coalesces high-frequency `push` calls into at most one `flush` per
 * animation frame, always using the most recently pushed value. This is
 * what decouples WS message rate (potentially 50+/sec) from React's commit
 * rate (capped at the display refresh rate) — messages arriving between
 * frames just overwrite the buffered value instead of each triggering a
 * store update.
 */
export function createFrameBatcher<T>(
  flush: (value: T) => void,
  { requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame }: FrameBatcherOptions = {},
): FrameBatcher<T> {
  let buffered: T | undefined;
  let hasBuffered = false;
  let frameHandle: number | null = null;

  function runFlush(): void {
    frameHandle = null;
    if (hasBuffered) {
      const value = buffered as T;
      hasBuffered = false;
      buffered = undefined;
      flush(value);
    }
  }

  return {
    push(value: T) {
      buffered = value;
      hasBuffered = true;
      if (frameHandle === null) {
        frameHandle = requestFrame(runFlush);
      }
    },
    stop() {
      if (frameHandle !== null) {
        cancelFrame(frameHandle);
        frameHandle = null;
      }
      hasBuffered = false;
      buffered = undefined;
    },
  };
}
