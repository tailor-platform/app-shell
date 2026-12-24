import { describe, expect, it } from "vitest";
import { formatArrival } from "./format-arrival";

const now = Date.parse("2025-03-20T12:00:00Z");
const format = (iso: string, locale = "en", timeZone = "UTC") =>
  formatArrival(new Date(iso), { locale, timeZone, now });

describe("formatArrival", () => {
  it.each([
    ["2025-03-20T11:59:30Z", null],
    ["2025-03-20T12:05:00Z", null], // clock skew
    ["2025-03-20T11:59:00Z", "1 minute ago"],
    ["2025-03-20T09:30:00Z", "2 hours ago"],
    ["2025-03-18T12:00:00Z", "2 days ago"],
    ["2025-03-01T12:00:00Z", "Mar 1, 2025"],
  ])("formats %s as %s", (iso, expected) => {
    expect(format(iso)).toBe(expected);
  });

  it("follows the locale and time zone", () => {
    expect(format("2025-03-20T11:55:00Z", "ja")).toBe("5 分前");
    expect(format("2025-03-01T20:00:00Z", "en", "Asia/Tokyo")).toBe("Mar 2, 2025");
  });
});
