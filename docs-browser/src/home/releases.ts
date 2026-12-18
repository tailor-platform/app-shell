// Recent releases, read from AppShell's own changelog at build time so the home
// page never goes stale: every `changeset version` updates CHANGELOG.md, and the
// next docs build picks it up. vite.config.ts runs parseReleases() at build time
// and serves the result as `virtual:recent-releases`, so only the few parsed
// entries ship to the browser, not the whole changelog.

export type Release = {
  version: string;
  /** First sentence of the changeset entry, markdown backticks kept. */
  summary: string;
};

const PACKAGE = "@tailor-platform/app-shell";

// "- 994a699: Add optional ..." -> "Add optional ..."
const ENTRY = /^- (?:[0-9a-f]{7,}: )?(.+)$/;

function firstSentence(text: string) {
  // Stop at the first ". " that is outside backticks, so `a.b` paths stay whole.
  let inCode = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "`") inCode = !inCode;
    if (!inCode && text[i] === "." && (i === text.length - 1 || text[i + 1] === " ")) {
      return text.slice(0, i + 1);
    }
  }
  return text;
}

/**
 * Newest feature entries (major and minor changes; patches are left out),
 * newest first.
 */
export function parseReleases(markdown: string, limit = 5): Release[] {
  const releases: Release[] = [];
  let version: string | null = null;
  let inFeatures = false;

  for (const line of markdown.split("\n")) {
    const heading = line.match(/^## (\d+\.\d+\.\d+\S*)\s*$/);
    if (heading) {
      version = heading[1];
      inFeatures = false;
      continue;
    }
    if (line.startsWith("### ")) {
      inFeatures = /^### (Major|Minor) Changes/.test(line);
      continue;
    }
    const entry = inFeatures && version ? line.match(ENTRY) : null;
    if (entry && version) {
      releases.push({ version, summary: firstSentence(entry[1].trim()) });
      if (releases.length >= limit) break;
    }
  }
  return releases;
}

/** The GitHub release page for a version. */
export function releaseHref(repositoryUrl: string, version: string) {
  return `${repositoryUrl}/releases/tag/${PACKAGE}@${version}`;
}
