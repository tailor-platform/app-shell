const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

const units = [
  [365 * DAY_MS, "year"],
  [30 * DAY_MS, "month"],
  [7 * DAY_MS, "week"],
  [DAY_MS, "day"],
  [HOUR_MS, "hour"],
  [MINUTE_MS, "minute"],
] as const;

/** Formats a signed offset from now in milliseconds. Returns `null` within a minute. */
export function formatRelativeTime(offset: number, locale: string, { dayNames = false } = {}) {
  const magnitude = Math.abs(offset);
  const interval = units.find(([size]) => magnitude >= size);
  if (!interval) return null;

  const [size, unit] = interval;
  const count = Math.floor(magnitude / size);
  const numeric = dayNames && unit === "day" && count === 1 ? "auto" : "always";
  return new Intl.RelativeTimeFormat(locale, { numeric }).format(Math.sign(offset) * count, unit);
}
