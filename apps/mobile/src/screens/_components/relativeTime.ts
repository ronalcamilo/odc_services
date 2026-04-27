/**
 * Format a millisecond timestamp as a short relative-time string:
 *   < 60s         → "now"
 *   < 60min       → "Xm ago"
 *   < 24h         → "Xh ago"
 *   otherwise     → locale date string
 */
export function relativeTime(ms: number, now: number = Date.now()): string {
  const diffMs = Math.max(0, now - ms);
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return "now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(ms).toLocaleDateString();
}
