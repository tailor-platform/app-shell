import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import matter from "gray-matter";
import { fromMarkdown } from "mdast-util-from-markdown";

import type { Finding } from "./coverage";

type MarkdownNode =
  | ReturnType<typeof fromMarkdown>
  | ReturnType<typeof fromMarkdown>["children"][number];

function markdownLinks(markdown: string) {
  const links = new Set<string>();
  const references = new Set<string>();
  const definitions = new Map<string, string>();
  function visit(node: MarkdownNode) {
    if (node.type === "link") links.add(node.url);
    if (node.type === "linkReference") references.add(node.identifier);
    if (node.type === "definition" && !definitions.has(node.identifier)) {
      definitions.set(node.identifier, node.url);
    }
    if ("children" in node) node.children.forEach(visit);
  }
  visit(fromMarkdown(matter(markdown).content));
  for (const id of references) {
    const url = definitions.get(id);
    if (url !== undefined) links.add(url);
  }
  return links;
}

const origin = "https://docs.invalid";

/** Validate Markdown link paths against the checkout, without resolving fragments or fetching URLs. */
export function checkLinks(
  repoRoot: string,
  units: readonly { output: string; slug: string }[],
): Finding[] {
  // Top-level document directories are navigable as landing pages in docs-browser.
  const docDirs = new Set(
    units.map(({ output }) => {
      const [root, category, file] = output.split("/");
      return file ? `${root}/${category}` : root;
    }),
  );
  docDirs.add("docs");
  const isFile = (path: string) =>
    statSync(resolve(repoRoot, `./${path}`), { throwIfNoEntry: false })?.isFile();
  const findings: Finding[] = [];
  for (const { output, slug } of units) {
    for (const href of markdownLinks(readFileSync(resolve(repoRoot, output), "utf8"))) {
      if (!href || /^(?:[?#]|[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) continue;
      try {
        const url = new URL(href, `${origin}/${output}`);
        if (url.origin === origin && !/%2f|%5c/i.test(url.pathname)) {
          const path = decodeURIComponent(url.pathname.slice(1));
          if (docDirs.has(path.replace(/\/$/, "")) || isFile(path)) continue;
        }
      } catch (error) {
        if (!(error instanceof URIError || error instanceof TypeError)) throw error;
      }
      findings.push({
        level: "block",
        slug,
        message: `${output}: ${href} (no such document or repository file)`,
      });
    }
  }
  return findings;
}
