/**
 * HH:MM:SS in the viewer's local time — a trade tape shows dozens of rows
 * a second, so this stays a plain zero-padded getter rather than
 * `toLocaleTimeString`, which is both slower and inconsistent about
 * showing seconds across locales.
 */
export function formatTradeTime(timestampMs: number): string {
  const date = new Date(timestampMs);
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}
