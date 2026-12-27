import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";

import { codeFence, rehypeDocumentStructure } from "../src/document-structure.ts";

test("the ToC points to unique rendered headings and ignores fenced code", () => {
  let toc;
  const html = renderToStaticMarkup(
    createElement(ReactMarkdown, {
      rehypePlugins: [rehypeRaw, rehypeDocumentStructure],
      components: {
        "doc-body": ({ node, children }) => {
          toc = node.data.toc;
          return createElement("article", null, children);
        },
        "example-preview": () => createElement("div", null, "Live example"),
      },
      children: [
        "## **Install** `Button`",
        "### Install Button",
        "## 使い方",
        "```md\n## Not a heading\n```",
        '<example-preview name="basic"></example-preview>',
      ].join("\n\n"),
    }),
  );

  assert.deepEqual(toc, [
    { id: "install-button", label: "Install Button", depth: 0 },
    { id: "install-button-1", label: "Install Button", depth: 1 },
    { id: "使い方", label: "使い方", depth: 0 },
  ]);
  for (const { id } of toc) assert.ok(html.includes(`id="${id}"`));
  assert.match(html, /<div>Live example<\/div>/);
  assert.doesNotMatch(html, /<p>\s*<div>Live example/);
});

test("code fences keep their source and language", () => {
  const fences = [];
  renderToStaticMarkup(
    createElement(ReactMarkdown, {
      rehypePlugins: [rehypeRaw, rehypeDocumentStructure],
      components: {
        "doc-body": ({ children }) => createElement("article", null, children),
        pre: ({ node }) => {
          fences.push(codeFence(node));
          return null;
        },
      },
      children: '```tsx\n<Link to="/">\n  Home\n</Link>\n```\n\n```\nplain\n```',
    }),
  );

  assert.deepEqual(fences, [
    { code: '<Link to="/">\n  Home\n</Link>', lang: "tsx" },
    { code: "plain", lang: "text" },
  ]);
});
