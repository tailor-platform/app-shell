// Which of AppShell's own classes of tokens does an exported file touch?
// AppShell draws the line in themes/_template.css: the tokens a palette sets,
// and the list it says not to set. These tests state where each output of the
// studio falls, so a change that crosses the line shows up here.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  ALIAS_TOKENS,
  BRAND_ROLE_TOKENS,
  BRAND_TOKENS,
  CHART_TOKENS,
  DEFAULT_INPUT,
  SHELL_TOKENS,
  SIDEBAR_EXTRA_TOKENS,
  SYSTEM_TOKENS,
  type ThemeInput,
} from "../../src/theme-studio/engine/model.ts";
import { buildTheme } from "../../src/theme-studio/engine/theme.ts";
import { breakdown, readAppShell, TIERS, tierOf } from "../../src/theme-studio/engine/tiers.ts";

const themes = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../node_modules/@tailor-platform/app-shell/dist/themes",
);
const appShell = readAppShell(
  fs.readFileSync(path.join(themes, "_template.css"), "utf8"),
  fs.readFileSync(path.join(themes, "default.css"), "utf8"),
);
const of = (input: Partial<ThemeInput>) =>
  breakdown(buildTheme({ ...DEFAULT_INPUT, ...input }).css, appShell);
const counts = (b: ReturnType<typeof of>) =>
  Object.fromEntries(TIERS.map((t) => [t, b.root[t].length]).filter(([, n]) => n !== 0));

test("AppShell's template: 31 tokens a theme sets, and every token of default.css has a class", () => {
  assert.equal(appShell.section.size, 31);
  assert.deepEqual(
    [...new Set(appShell.section.values())],
    ["BRAND", "SHELL GRADIENT", "SYSTEM", "PALETTE"],
  );
  assert.ok(
    appShell.doNotSet.includes("--ring") &&
      appShell.doNotSet.includes("--sidebar-*") &&
      appShell.doNotSet.includes("--primitive-*"),
  );
  assert.deepEqual(
    [...appShell.inDefault].filter((name) => tierOf(name, appShell) === "unlisted"),
    [],
  );
});

test("the default output for today's AppShell stays inside the tokens a theme sets", () => {
  const b = of({ target: "current" });
  assert.deepEqual(counts(b), { theme: 25 });
  assert.deepEqual(b.scoped, []);
  assert.deepEqual(b.otherRules, []);
  assert.deepEqual(b.notWritten, [
    "--shell-gradient-base",
    "--shell-gradient-tint",
    "--semantic-shadow-xs",
    "--semantic-shadow-sm",
    "--semantic-shadow-md",
    "--semantic-shadow-lg",
  ]);
});

test("a sidebar colour sets three tokens the template says not to set, and ten values under AppShell's markup", () => {
  const b = of({ target: "current", sidebarStyle: "brand" });
  assert.deepEqual(counts(b), { theme: 25, inherit: 3 });
  assert.deepEqual(b.root.inherit, [
    "--sidebar-accent",
    "--sidebar-accent-foreground",
    "--sidebar-ring",
  ]);
  assert.equal(b.scoped.length, 1);
  assert.match(b.scoped[0].selector, /data-slot="sidebar"/);
  assert.equal(b.scoped[0].names.length, 10);
});

test("the shell gradient adds its two tokens and three rules without values", () => {
  const b = of({ target: "current", shell: true });
  assert.deepEqual(counts(b), { theme: 27 });
  assert.equal(b.otherRules.length, 3);
});

test("the proposed output sets --ring and 33 names AppShell does not have; another neutral family also writes the internal gray scale", () => {
  const b = of({ target: "proposed" });
  assert.deepEqual(counts(b), { theme: 25, inherit: 1, new: 33 });
  assert.deepEqual(b.root.inherit, ["--ring"]);
  assert.deepEqual(counts(of({ target: "proposed", neutral: "slate" })), {
    theme: 25,
    inherit: 1,
    internal: 11,
    new: 33,
  });
});

test("no output writes one of Tailwind's own theme values", () => {
  for (const input of [
    {},
    { sidebarStyle: "brand" as const },
    { shell: true },
    { target: "proposed" as const, neutral: "slate" as const },
  ]) {
    assert.deepEqual(of(input).root.tailwind, []);
  }
});

test("each group of tokens the studio assigns falls in one class, so Variables can label the group", () => {
  const classes = (tokens: readonly string[]) => [
    ...new Set(tokens.map((t) => tierOf(`--${t}`, appShell))),
  ];
  for (const tokens of [BRAND_TOKENS, SYSTEM_TOKENS, CHART_TOKENS, SHELL_TOKENS])
    assert.deepEqual(classes(tokens), ["theme"]);
  assert.deepEqual(classes(SIDEBAR_EXTRA_TOKENS), ["inherit"]);
  assert.deepEqual(classes(ALIAS_TOKENS), ["inherit"]);
  assert.deepEqual(classes(BRAND_ROLE_TOKENS), ["new"]);
});
