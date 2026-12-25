import assert from "node:assert/strict";
import { test } from "node:test";
import { PREVIEW_PATH } from "../../src/theme-studio/paths.ts";
import {
  MESSAGE_TYPE,
  previewMessage,
  previewUrl,
  readQuery,
} from "../../src/theme-studio/preview/bridge.ts";

const preview = {
  scene: "orders/PO-1042",
  mode: "dark",
  layout: "header",
  theme: "sample",
} as const;

test("full screen keeps the selected scene, mode and theme at one static URL", () => {
  const url = new URL(previewUrl(PREVIEW_PATH, { ...preview, offer: [] }), "https://example.test");
  assert.equal(url.pathname, PREVIEW_PATH);
  assert.deepEqual(readQuery(url.search), { ...preview, proposed: false });
});

test("both entrypoints default to Components for unavailable scene IDs", () => {
  const { theme: _, ...state } = preview;
  const message = { type: MESSAGE_TYPE, css: "", ...state, scene: "brand", proposed: false };
  assert.equal(readQuery("?scene=brand").scene, "components");
  assert.equal(previewMessage(message)?.scene, "components");
  assert.equal(readQuery("?scene=brand&offer=proposed-output").scene, "brand");
  assert.equal(previewMessage({ ...message, proposed: true })?.scene, "brand");
  assert.equal(readQuery("?scene=/unknown").scene, "components");
  assert.equal(previewMessage({ ...message, mode: "unknown" }), null);
});
