import type { ConnectionState } from "@trading-ui-lab/ws-resilient-socket";

export interface ConnectionStatusBadgeProps {
  state: ConnectionState;
}

const STYLES: Record<ConnectionState, { label: string; className: string; dot: string }> = {
  live: { label: "LIVE", className: "bg-bid/15 text-bid", dot: "bg-bid" },
  stale: { label: "STALE", className: "bg-warning/15 text-warning", dot: "bg-warning" },
  connecting: { label: "CONNECTING", className: "bg-warning/15 text-warning", dot: "bg-warning animate-pulse" },
  syncing: { label: "SYNCING", className: "bg-warning/15 text-warning", dot: "bg-warning animate-pulse" },
  reconnecting: { label: "RECONNECTING", className: "bg-ask/15 text-ask", dot: "bg-ask animate-pulse" },
  disconnected: { label: "DISCONNECTED", className: "bg-muted text-muted-foreground", dot: "bg-muted-foreground" },
};

/**
 * Renders every ws-resilient-socket connection state as a pill — one
 * source of truth for what each state looks like, so the order book,
 * the future chart feed, and any other consumer of ConnectionState agree
 * on what "live" vs "reconnecting" looks like without each inventing its
 * own styling.
 */
export function ConnectionStatusBadge({ state }: ConnectionStatusBadgeProps) {
  const { label, className, dot } = STYLES[state];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
