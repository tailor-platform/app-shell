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
  assert.equal(resolve("../api/").href, "/components");
  assert.equal(resolve("../pages/").href, "/patterns");
  assert.equal(
    resolve("../../packages/core/CHANGELOG.md").href,
    "https://github.com/tailor-platform/app-shell/blob/main/packages/core/CHANGELOG.md",
  );
  assert.equal(resolve("#tokens").href, "#tokens");
  assert.equal(resolve("https://example.com").kind, "external");
  assert.equal(resolve("../%2Fquickstart.md").kind, "invalid");
});
