import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveDocumentLink } from "../src/document-links.ts";

test("resolves links relative to the generated Markdown, not the browser route", () => {
  const output = "docs/concepts/styling-theming.md";
  const routes = new Map([
    [output, "/concepts/styling-theming"],
    ["docs/quickstart.md", "/guides/quickstart"],
  ]);
  const resolve = (href) => resolveDocumentLink(href, output, routes);

  assert.equal(
    resolve("../quickstart.md?ref=theme#setup").href,
    "/guides/quickstart?ref=theme#setup",
  );
  assert.deepEqual(resolve("../api/"), { kind: "doc", href: "/components" });
  assert.deepEqual(resolve("../components/"), { kind: "doc", href: "/components" });
  assert.deepEqual(resolve("../pages/"), { kind: "doc", href: "/patterns" });
  assert.deepEqual(resolve("../patterns/"), { kind: "doc", href: "/patterns" });
  assert.equal(resolve("#tokens").href, "#tokens");
  assert.equal(resolve("https://example.com").kind, "external");
  assert.equal(resolve("../%2Fquickstart.md").kind, "invalid");
});

test("links to repository files go to GitHub rather than the docs router", () => {
  const repo = "https://github.com/tailor-platform/app-shell/blob/main";
  for (const [output, href, path] of [
    ["docs/migrations.md", "../packages/core/CHANGELOG.md", "packages/core/CHANGELOG.md"],
    ["docs/migrations.md", "../examples/vite-app/src/index.css", "examples/vite-app/src/index.css"],
    [
      "docs/components/data-table.md",
      "../../examples/vite-app/src/pages/showcase/data-table-lab/inline-editing-demo.tsx",
      "examples/vite-app/src/pages/showcase/data-table-lab/inline-editing-demo.tsx",
    ],
  ]) {
    assert.deepEqual(resolveDocumentLink(href, output, new Map()), {
      kind: "repo",
      href: `${repo}/${path}`,
    });
  }
});
