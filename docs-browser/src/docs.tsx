import manifestJson from "../../docs-manifest.json";
import { type Example, prepareExamples } from "./document-examples";
import { repoFileBaseUrl } from "./document-links";

// Glob the generated docs IN PLACE (repo-root docs/, outside this app). Vite
// resolves these at build time; in dev they are served straight from source.
// NOTE: import.meta.glob's options must be an inline object literal — Vite
// parses them statically, so a shared const is rejected.
const markdown = import.meta.glob("../../docs/**/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
// Live example components are authored alongside each outline, outside docs/.
const exampleModule = import.meta.glob("../../docs-src/**/*.docs.examples.tsx", {
  eager: true,
}) as Record<string, Record<string, unknown>>;

interface ManifestEntry {
  slug: string;
  kind: string;
  output: string;
  examples: string | null;
}
const manifest = manifestJson as { units: Record<string, ManifestEntry> };

export type DocExample = Example & { sourceHref: string };

export interface DocUnit {
  slug: string;
  kind: string;
  category: string;
  /** Repo-relative generated markdown, e.g. `docs/api/guards/hidden.md`. Relative
   * links inside a doc are written against this, not against the route. */
  output: string;
  /** Browser route, e.g. `/api/guards/hidden`. */
  route: string;
  title: string | null;
  description: string | null;
  markdown: string;
  copyMarkdown: string;
  examples: DocExample[];
}

const key = (repoRel: string): string => `../../${repoRel}`;

/** Nav category from a unit's output path. Outputs nested under the docs root
 * take their directory (`docs/api/...` → `api`); the root guides sit directly
 * in `docs/` and are grouped under `guides`. */
function categoryOf(output: string): string {
  const segments = output.split("/");
  return segments.length > 2 ? segments[1] : "guides";
}

/** Read a single-line field from the generated frontmatter. */
function frontmatterField(md: string, field: "title" | "description"): string | null {
  const block = md.match(/^---\n([\s\S]*?)\n---/);
  const line = block?.[1].match(new RegExp(`^${field}:[ \\t]*(.+)$`, "m"));
  return line ? line[1].trim() : null;
}

/** Remove HTML comments, repeating until the string stops changing so an
 * overlapping or nested `<!--` can't leave a residual comment opener behind. */
function stripHtmlComments(s: string): string {
  let prev: string;
  do {
    prev = s;
    s = s.replace(/<!--[\s\S]*?-->/g, "");
  } while (s !== prev);
  return s;
}

export const units: DocUnit[] = Object.values(manifest.units).map((entry) => {
  const mod = entry.examples ? exampleModule[key(entry.examples)] : undefined;
  const raw = markdown[key(entry.output)] ?? "";
  const body = stripHtmlComments(raw.replace(/^---\n[\s\S]*?\n---\n/, "")).trim();
  const content = prepareExamples(body, mod ?? {});
  const sourceHref = entry.examples ? `${repoFileBaseUrl}/${entry.examples}` : null;
  return {
    slug: entry.slug,
    kind: entry.kind,
    output: entry.output,
    route: `/${categoryOf(entry.output)}/${entry.slug}`,
    category: categoryOf(entry.output),
    title: frontmatterField(raw, "title"),
    description: frontmatterField(raw, "description"),
    copyMarkdown: content.copyMarkdown,
    examples: sourceHref ? content.examples.map((example) => ({ ...example, sourceHref })) : [],
    // Keep the H1 in the copied Markdown; the browser renders it in the layout header.
    markdown: content.markdown.replace(/^#\s+[^\n]*\n+/, "").trim(),
  };
});
