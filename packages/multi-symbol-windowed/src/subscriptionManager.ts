export interface SubscriptionManagerOptions {
  /** Called once per settled flush with every symbol newly entering the visible set. */
  onSubscribe: (symbols: string[]) => void;
  /** Called once per settled flush with every symbol leaving the visible set. */
  onUnsubscribe: (symbols: string[]) => void;
  /** Trailing debounce applied to `setVisibleSymbols` before it diffs and fires. Defaults to 300ms. */
  debounceMs?: number;
}

export interface SubscriptionManager {
  /** The full desired visible set (react-window's overscan range), replacing any previous call. */
  setVisibleSymbols: (symbols: string[]) => void;
  /** Re-issues SUBSCRIBE for every symbol currently considered active, without changing membership. Call after a reconnect: a fresh socket has no memory of prior SUBSCRIBE calls. */
  resync: () => void;
  /** Cancels any pending debounce and unsubscribes everything currently active. */
  dispose: () => void;
}

/**
 * Ref-counted-by-membership map of symbol -> active/not, sitting between
 * react-window's `onItemsRendered` and the socket's SUBSCRIBE/UNSUBSCRIBE
 * wire messages. `setVisibleSymbols` is called on every rendered-range
 * change, which during a fast scroll or fling can be many times a second —
 * without debouncing, that becomes a SUBSCRIBE+UNSUBSCRIBE pair per symbol
 * per intermediate frame the list passes through, most of which the user
 * never actually looked at.
 *
 * The debounce is trailing-only and applied to the whole diff step, not
 * per-symbol: `setVisibleSymbols` just records the latest requested set and
 * (re)arms one timer. Only once scrolling settles for `debounceMs` does the
 * manager diff the settled set against what's currently active and fire the
 * (batched, single-message-per-direction) SUBSCRIBE/UNSUBSCRIBE calls. The
 * tradeoff this trades away: a symbol scrolled past mid-fling never gets a
 * live update during the fling itself (it shows whatever price it already
 * had, from the initial REST snapshot or a previous subscription) — worth
 * it, because the alternative is a socket message for nearly every frame of
 * a fast scroll, almost all of it for rows the user was never actually
 * looking at long enough to read.
 */
export function createSubscriptionManager({
  onSubscribe,
  onUnsubscribe,
  debounceMs = 300,
}: SubscriptionManagerOptions): SubscriptionManager {
  const active = new Set<string>();
  let pendingVisible: string[] | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function applyDiff(desiredIds: string[]): void {
    const desired = new Set(desiredIds);
    const added: string[] = [];
    const removed: string[] = [];

    for (const symbol of desired) {
      if (!active.has(symbol)) {
        active.add(symbol);
        added.push(symbol);
      }
    }
    for (const symbol of active) {
      if (!desired.has(symbol)) {
        active.delete(symbol);
        removed.push(symbol);
      }
    }

    if (added.length > 0) {
      onSubscribe(added);
    }
    if (removed.length > 0) {
      onUnsubscribe(removed);
    }
  }

  return {
    setVisibleSymbols(symbols) {
      pendingVisible = symbols;
      if (timer !== undefined) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        timer = undefined;
        const settled = pendingVisible;
        pendingVisible = null;
        if (settled !== null) {
          applyDiff(settled);
        }
      }, debounceMs);
    },
    resync() {
      if (active.size > 0) {
        onSubscribe([...active]);
      }
    },
    dispose() {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      pendingVisible = null;
      if (active.size > 0) {
        const symbols = [...active];
        active.clear();
        onUnsubscribe(symbols);
      }
    },
  };
}
