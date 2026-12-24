import { DAY_MS, formatRelativeTime } from "@/lib/relative-time";

/** Relative within a week, then a date. `null` under a minute: the caller says "just now". */
export function formatArrival(
  date: Date,
  { locale, timeZone, now = Date.now() }: { locale: string; timeZone: string; now?: number },
): string | null {
  // A server clock slightly ahead of the browser must not read as "in 1 minute".
  const offset = Math.min(0, date.getTime() - now);
  if (offset <= -7 * DAY_MS) {
    return date.toLocaleDateString(locale, {
      timeZone,
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
  return formatRelativeTime(offset, locale);
}
