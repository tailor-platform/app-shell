const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Relative within a week, then a date. `null` under a minute: the caller says "just now". */
export function formatArrival(
  date: Date,
  { locale, timeZone, now = Date.now() }: { locale: string; timeZone: string; now?: number },
): string | null {
  // A server clock slightly ahead of the browser must not read as "in 1 minute".
  const elapsed = Math.max(0, now - date.getTime());
  if (elapsed < MINUTE) return null;
  if (elapsed >= 7 * DAY) {
    return date.toLocaleDateString(locale, {
      timeZone,
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "always" });
  if (elapsed < HOUR) return relative.format(-Math.floor(elapsed / MINUTE), "minute");
  if (elapsed < DAY) return relative.format(-Math.floor(elapsed / HOUR), "hour");
  return relative.format(-Math.floor(elapsed / DAY), "day");
}
