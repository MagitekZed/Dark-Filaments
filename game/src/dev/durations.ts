// dev/durations.ts — how the dev panel writes a time. Dev-only.

/** "3d 4h", "5h 12m", "12m 30s". */
export function lasting(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '—';
  const s = Math.floor(sec % 60), m = Math.floor((sec / 60) % 60), h = Math.floor((sec / 3600) % 24), d = Math.floor(sec / 86400);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

/** In hours, to a few seconds. */
export const hoursOf = (sec: number): string => String(+(sec / 3600).toFixed(3));
