import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareExamples } from "../src/document-examples.ts";

const anchor = (id) => `<example-preview name="${id}"></example-preview>`;
const tsx = (code) => ["```tsx", code, "```"].join("\n");
const pair = (id, code) => `${anchor(id)}\n\n${tsx(code)}`;

const BasicUsage = () => null;
const IconButton = () => null;

test("pairs previews with their exact snippets and keeps each example once in document order", () => {
  const code = "function BasicUsage() {\n  return <button />;\n}";
  const inline = tsx("<Button />");
  const input = [
    pair("basic-usage", code),
    inline,
    pair("icon-button", "<Icon />"),
    pair("basic-usage", code),
  ].join("\n\n");
  const result = prepareExamples(input, { BasicUsage, IconButton, Unlisted: () => null });

  assert.deepEqual(result.examples, [
    { id: "basic-usage", label: "Basic Usage", code, Component: BasicUsage },
    { id: "icon-button", label: "Icon Button", code: "<Icon />", Component: IconButton },
  ]);
  assert.equal(
    result.markdown,
    `${anchor("basic-usage")}\n\n\n${inline}\n\n${anchor("icon-button")}\n\n\n${anchor("basic-usage")}\n`,
  );
});

test("leaves missing examples, markers inside other fences, and unmatched fences alone", () => {
  const input = [
    pair("missing", "<Missing />"),
    ["````md", pair("basic-usage", "<Button />"), "````"].join("\n"),
    ["~~~md", pair("basic-usage", "<Button />"), "~~~"].join("\n"),
    `${anchor("basic-usage")}\n\n\`\`\`tsx\n<Button />`,
  ].join("\n\n");
  assert.deepEqual(prepareExamples(input, { BasicUsage }), {
    markdown: input,
    copyMarkdown: input.replace(pair("missing", "<Missing />"), tsx("<Missing />")),
    examples: [],
  });
});

test("page copy preserves the title, prose, and fenced code in document order", () => {
  const literal = ["````md", pair("basic-usage", "<Literal />"), "````"].join("\n");
  const input = [
    "# Button",
    "Intro with a [link](./link.md).",
    pair("basic-usage", "<Button />"),
    literal,
    "Closing prose.",
  ].join("\n\n");
  assert.equal(
    prepareExamples(input, { BasicUsage }).copyMarkdown,
    [
      "# Button",
      "Intro with a [link](./link.md).",
      tsx("<Button />"),
      literal,
      "Closing prose.",
    ].join("\n\n"),
  );
});
