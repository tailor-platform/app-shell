type ResolvedHref = { kind: "internal" | "external"; href: string };

// Any origin works as the base; only "does the path stay on it" matters.
const BASE = "https://app.invalid";

/**
 * Accepts app paths and `https://` URLs only. Backslashes and control characters are
 * refused because browsers normalise them (`/\host`, `/\n/host`) into another origin.
 */
export function resolveHref(value: string | null | undefined): ResolvedHref | null {
  // oxlint-disable-next-line no-control-regex
  if (!value || /[\\\u0000-\u001f\u007f]/.test(value)) return null;
  const isPath = value.startsWith("/");
  if (!isPath && !/^https:\/\//i.test(value)) return null;
  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return null;
  }
  if (isPath) return url.origin === BASE ? { kind: "internal", href: value } : null;
  // `https://trusted.example@attacker.example` reads as the wrong site.
  return url.username || url.password ? null : { kind: "external", href: value };
}
