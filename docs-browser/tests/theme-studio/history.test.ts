import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_INPUT, type ThemeInput } from "../../src/theme-studio/engine/model.ts";
import { reduce } from "../../src/theme-studio/studio/history.ts";

const brand = (hex: string): ThemeInput => ({ ...DEFAULT_INPUT, brand: hex });
type State = Parameters<typeof reduce>[0];
const start: State = { past: [], present: brand("#000001"), future: [], changedAt: 0 };
const set = (s: State, hex: string, at: number, merge = true) =>
  reduce(s, { type: "set", next: brand(hex), at, merge });

test("undo goes back one change and redo returns to it", () => {
  let s = set(start, "#000002", 1000);
  s = set(s, "#000003", 5000);
  s = reduce(s, { type: "undo" });
  assert.equal(s.present.brand, "#000002");
  s = reduce(s, { type: "undo" });
  assert.equal(s.present.brand, "#000001");
  s = reduce(s, { type: "undo" });
  assert.equal(s.present.brand, "#000001", "nothing before the first state");
  s = reduce(s, { type: "redo" });
  s = reduce(s, { type: "redo" });
  assert.equal(s.present.brand, "#000003");
});

test("a burst of changes is one step", () => {
  let s = set(start, "#000002", 1000);
  s = set(s, "#000003", 1100);
  s = set(s, "#000004", 1200);
  s = reduce(s, { type: "undo" });
  assert.equal(s.present.brand, "#000001");
});

test("Random is its own step even right after another change", () => {
  let s = set(start, "#000002", 1000);
  s = set(s, "#000003", 1050, false);
  s = set(s, "#000004", 1100, false);
  s = reduce(s, { type: "undo" });
  assert.equal(s.present.brand, "#000003");
  s = reduce(s, { type: "undo" });
  assert.equal(s.present.brand, "#000002");
});

test("a new change after undo drops the redo steps", () => {
  let s = set(start, "#000002", 1000);
  s = reduce(s, { type: "undo" });
  s = set(s, "#000009", 9000);
  assert.equal(reduce(s, { type: "redo" }).present.brand, "#000009");
});
