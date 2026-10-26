/** YYYY-MM-DD in local time (sessions are grouped by her calendar day, not UTC). */
export function localDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** YYYY-MM in local time. */
export function localMonthKey(d: Date): string {
  return localDateKey(d).slice(0, 7);
}

/** The last `n` local days, oldest first, ending today. */
export function lastDays(n: number, now: Date): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (n - 1 - i));
    return localDateKey(d);
  });
}

/** Whole days since the Unix epoch in local time — a stable counter for daily rotation. */
export function dayNumber(d: Date): number {
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000);
}

/** Week counter (Monday-based) for weekly rotation, e.g. painting of the week. */
export function weekNumber(d: Date): number {
  // 1970-01-01 was a Thursday; shift so weeks start on Monday.
  return Math.floor((dayNumber(d) + 3) / 7);
}

/** Current time in ms — for event handlers and effects (never during render). */
export function nowMs(): number {
  return Date.now();
}
