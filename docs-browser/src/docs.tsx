import manifestJson from "../../docs-manifest.json";
import { type Example, prepareExamples } from "./document-examples";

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
  intro: string | null;
  markdown: string;
  examples: Example[];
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

/** Strip the generated frontmatter block and HTML comments before rendering —
 * react-markdown would otherwise show them as literal text — and drop the
 * leading H1 (the page header renders the title instead, so keeping it would
 * duplicate it). */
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

function cleanMarkdown(md: string): string {
  return stripHtmlComments(md.replace(/^---\n[\s\S]*?\n---\n/, ""))
    .trim()
    .replace(/^#\s+[^\n]*\r?\n+/, "")
    .trim();
}

export const units: DocUnit[] = Object.values(manifest.units).map((entry) => {
  const mod = entry.examples ? exampleModule[key(entry.examples)] : undefined;
  const raw = markdown[key(entry.output)] ?? "";
  const body = cleanMarkdown(raw);
  const [opening] = body.split(/\r?\n[ \t]*\r?\n/, 1);
  // shortcut: preview the leading prose block; use the summary instead of scanning past headings or lists.
  const intro =
    opening && !/^(?:#|`{3,}|~{3,}|>|<|[-+*]\s|\d+[.)]\s)/.test(opening)
      ? opening
      : frontmatterField(raw, "description");
  const content = mod ? prepareExamples(body, mod) : { markdown: body, examples: [] };
  return {
    slug: entry.slug,
    kind: entry.kind,
    output: entry.output,
    route: `/${categoryOf(entry.output)}/${entry.slug}`,
    category: categoryOf(entry.output),
    title: frontmatterField(raw, "title"),
    intro,
    ...content,
  };
});
