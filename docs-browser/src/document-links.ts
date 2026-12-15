import corePackage from "@tailor-platform/app-shell/package.json" with { type: "json" };
import { sections } from "./sections.ts";

const repoUrl = `${corePackage.repository.url}/blob/main`;
const docOrigin = "https://docs.invalid";
const sectionRoutes = new Map([
  ["docs", "/guides"],
  ...sections.flatMap(({ path, categories }) =>
    categories.map((category): [string, string] => [`docs/${category}`, `/${path}`]),
  ),
]);

export function resolveDocumentLink(
  href: string,
  output: string,
  routes: ReadonlyMap<string, string>,
) {
  if (href.startsWith("#")) return { kind: "fragment", href } as const;
  if (!href || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) {
    return { kind: "external", href } as const;
  }

  // Resolve against the generated file, not its docs-browser route.
  try {
    const { origin, pathname, search, hash } = new URL(href, `${docOrigin}/${output}`);
    if (origin !== docOrigin || /%2f|%5c/i.test(pathname)) return { kind: "invalid" } as const;
    const target = decodeURIComponent(pathname.slice(1));
    const route = routes.get(target) ?? sectionRoutes.get(target.replace(/\/$/, ""));
    return route
      ? ({ kind: "doc", href: `${route}${search}${hash}` } as const)
      : ({ kind: "repo", href: `${repoUrl}${pathname}${search}${hash}` } as const);
  } catch {
    return { kind: "invalid" } as const;
  }
}
