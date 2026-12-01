import assert from "node:assert/strict";
import { test } from "node:test";

import { ALL_EXAMPLES, prepareExamples, selectedExample } from "../src/document-examples.ts";

const anchor = (id) => `<example-preview name="${id}"></example-preview>`;
const tsx = (code) => ["```tsx", code, "```"].join("\n");
const pair = (id, code) => `${anchor(id)}\n\n${tsx(code)}`;

const BasicUsage = () => null;
const IconButton = () => null;

test("defaults to all examples without overriding a selection or an explicit clear", () => {
  const { examples } = prepareExamples(
    [pair("basic-usage", "<Button />"), pair("icon-button", "<Icon />")].join("\n\n"),
    { BasicUsage, IconButton },
  );

  assert.equal(selectedExample(examples, "icon-button"), examples[1]);
  assert.equal(selectedExample(examples, "*"), ALL_EXAMPLES);
  assert.equal(selectedExample(examples, "stale-id"), ALL_EXAMPLES);
  assert.equal(selectedExample(examples, null), ALL_EXAMPLES);
  assert.equal(selectedExample([], null), null);
  assert.equal(selectedExample(examples, ""), null);
  assert.equal(selectedExample([], "icon-button"), null);
  assert.equal(selectedExample([], "*"), null);
});

test("pairs buttons with their exact snippets and lists each example once in document order", () => {
  const code = "function BasicUsage() {\n  return <button />;\n}";
  const inline = tsx("<Button />");
  const input = [
    pair("basic-usage", code),
    inline,
    pair("icon-button", "<Icon />"),
    pair("basic-usage", code),
  ].join("\n\n");
  const result = prepareExamples(input, { IconButton, BasicUsage, Unlisted: () => null });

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
  assert.deepEqual(prepareExamples(input, { BasicUsage }), { markdown: input, examples: [] });
});
