import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// A date formatted without `timeZone` uses the browser's zone, not the one set
// on `<AppShell timeZone>`. Components resolve it with `useTimeZone()` and pass
// it on (or pin "UTC" for calendar dates). This covers the native formatters
// and `DateFormatter` from @internationalized/date. `toDateString()` and
// `toTimeString()` take no zone, so they always fail. `toLocaleString` is left
// out: it also formats numbers, and none of the components use it for dates.
const here = dirname(fileURLToPath(import.meta.url));
const componentsDir = join(here, "../src/components");

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.(test|stories)\.tsx?$/.test(entry.name) ? [path] : [];
  });

// The argument list of the call whose opening parenthesis is at `open`.
function callArguments(text: string, open: number): string {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")" && --depth === 0) return text.slice(open, i + 1);
  }
  return text.slice(open);
}

const dateFormatCall =
  /\.to(?:Locale)?(?:Date|Time)String\(|(?:new )?Intl\.DateTimeFormat\(|new DateFormatter\(/g;

// Calls whose zone the argument text can't show, by file and the call's first line.
const allowed = new Set([
  // Only reads the locale's hour cycle, which doesn't depend on the zone.
  'date-field/use-date-field-state.ts: const opts = new DateFormatter(locale, { hour: "numeric" }).resolvedOptions();',
  // The zone comes in through the spread `shared` options.
  "date-field/use-date-field-state.ts: const parts = new DateFormatter(locale, {",
]);

describe("time zone usage", () => {
  it("passes timeZone to every date formatting call in components", () => {
    const offenders = sourceFiles(componentsDir).flatMap((path) => {
      const text = readFileSync(path, "utf8");
      return [...text.matchAll(dateFormatCall)]
        .filter((m) => !callArguments(text, m.index + m[0].length - 1).includes("timeZone"))
        .map((m) => {
          const lineStart = text.lastIndexOf("\n", m.index) + 1;
          const lineEnd = text.indexOf("\n", m.index);
          const line = text.slice(lineStart, lineEnd === -1 ? undefined : lineEnd).trim();
          return `${relative(componentsDir, path)}: ${line}`;
        })
        .filter((call) => !allowed.has(call));
    });
    expect(offenders).toEqual([]);
  });
});
