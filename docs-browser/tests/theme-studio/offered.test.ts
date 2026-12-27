// Two features of the studio write values outside AppShell's theme template:
// the sidebar colour and the output for the proposed scales. The brand roles
// go with the proposed output, which is the only output that exports them. The
// editor offers a feature only when its address asks for it, and every input
// it holds passes `restrict`. These tests state what `restrict` does, and that an input which
// has passed it with nothing offered cannot give a file that goes outside the
// template, whatever the input was.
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
  NEUTRAL_FAMILIES,
  PRESETS,
  SHELL_TOKENS,
  SIDEBAR_EXTRA_TOKENS,
  SIDEBAR_STYLES,
  SYSTEM_TOKENS,
  type ChartSource,
  type Target,
  type ThemeInput,
} from "../../src/theme-studio/engine/model.ts";
import { normalizeInput } from "../../src/theme-studio/engine/share.ts";
import { buildTheme } from "../../src/theme-studio/engine/theme.ts";
import { breakdown, readAppShell, TIERS } from "../../src/theme-studio/engine/tiers.ts";
import { HELD, offeredFrom, restrict, type Held } from "../../src/theme-studio/studio/offered.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const themes = path.join(here, "../../node_modules/@tailor-platform/app-shell/dist/themes");
const appShell = readAppShell(
  fs.readFileSync(path.join(themes, "_template.css"), "utf8"),
  fs.readFileSync(path.join(themes, "default.css"), "utf8"),
);
const brandColours: string[] = Object.values(
  JSON.parse(fs.readFileSync(path.join(here, "fixtures/brand-colours.json"), "utf8")),
);

const NOTHING = new Set<Held>();
const BOTH = new Set<Held>(HELD);

/**
 * What a file sets that the template does not list: every name on :root in a
 * class other than `theme`, and every rule that sets values under another
 * selector. Empty means the file stays inside the template. Rules without
 * values (the shell gradient's structure, which the template says to copy) do
 * not count.
 */
function outsideTemplate(css: string): string[] {
  const b = breakdown(css, appShell);
  assert.ok(
    b.root.theme.length >= 25,
    "the file sets the template's tokens, so an empty result is not an empty file",
  );
  return [
    ...TIERS.filter((tier) => tier !== "theme").flatMap((tier) =>
      b.root[tier].map((name) => `${tier} ${name}`),
    ),
    ...b.scoped.map((rule) => `under ${rule.selector}: ${rule.names.join(" ")}`),
  ];
}

// ── offeredFrom ──

test("the address says which held features the editor offers, and by default it offers none", () => {
  assert.deepEqual([...offeredFrom("")], []);
  assert.deepEqual([...offeredFrom("?")], []);
  assert.deepEqual([...offeredFrom("?offer=sidebar-colour")], ["sidebar-colour"]);
  assert.deepEqual([...offeredFrom("?offer=proposed-output")], ["proposed-output"]);
  assert.deepEqual([...offeredFrom("?offer=proposed-output&offer=sidebar-colour")], [...HELD]);
  assert.deepEqual(
    [...offeredFrom("?scene=orders&offer=sidebar-colour&mode=dark")],
    ["sidebar-colour"],
  );
});

test("a name the studio does not know offers nothing", () => {
  for (const search of [
    "?offer=everything",
    "?offer=",
    "?offer",
    "?offer=Sidebar-Colour",
    "?offer=sidebar-colour,proposed-output",
    "?offered=sidebar-colour",
    "?sidebar-colour",
    "?x=proposed-output",
  ]) {
    assert.deepEqual([...offeredFrom(search)], [], search);
  }
  assert.deepEqual(
    [...offeredFrom("?offer=nope&offer=proposed-output&offer=sidebar")],
    ["proposed-output"],
  );
});

// ── restrict ──

/** Every field differs from the default, and both held features are in use, as a field and as overrides. */
const held: ThemeInput = {
  name: "Acme 2",
  target: "proposed",
  neutral: "brand",
  neutralTint: 1.5,
  brand: "#0d9488",
  surfaces: {
    light: { page: "white", card: "gray-50", sidebar: "gray-100" },
    dark: { page: "gray-900", card: "gray-800", sidebar: "gray-900" },
  },
  sidebarStyle: "inverse",
  borderStrength: 3,
  tint: "brand",
  shell: true,
  radius: 1,
  chart: "custom",
  chartSeeds: ["#111111", "#222222", "#333333", "#444444", "#555555"],
  solid: { light: "contrast", dark: "brand" },
  onSolid: "white",
  overrides: {
    light: {
      primary: "brand-10",
      "sidebar-accent": "#ff0000",
      ring: "brand-8",
      "brand-text": "brand-12",
    },
    dark: {
      "sidebar-accent-foreground": "gray-50",
      border: "#cccccc",
      "sidebar-ring": "white",
      "brand-solid": "brand-10",
    },
  },
};
const heldBefore = structuredClone(held);

test("the test input differs from the default in every field", () => {
  for (const key of Object.keys(DEFAULT_INPUT) as (keyof ThemeInput)[])
    assert.notDeepEqual(held[key], DEFAULT_INPUT[key], key);
});

test("without the proposed output, the output is for AppShell as published, the overrides of the brand roles are dropped in both modes, and nothing else changes", () => {
  assert.deepEqual(restrict(held, new Set<Held>(["sidebar-colour"])), {
    ...held,
    target: "current",
    overrides: {
      light: { primary: "brand-10", "sidebar-accent": "#ff0000", ring: "brand-8" },
      dark: { "sidebar-accent-foreground": "gray-50", border: "#cccccc", "sidebar-ring": "white" },
    },
  });
});

test("without the sidebar colour, the sidebar is neutral, the overrides of the three sidebar tokens are dropped in both modes, and nothing else changes", () => {
  assert.deepEqual(restrict(held, new Set<Held>(["proposed-output"])), {
    ...held,
    sidebarStyle: "neutral",
    overrides: {
      light: { primary: "brand-10", ring: "brand-8", "brand-text": "brand-12" },
      dark: { border: "#cccccc", "brand-solid": "brand-10" },
    },
  });
});

test("with nothing offered, both apply", () => {
  assert.deepEqual(restrict(held, NOTHING), {
    ...held,
    target: "current",
    sidebarStyle: "neutral",
    overrides: { light: { primary: "brand-10", ring: "brand-8" }, dark: { border: "#cccccc" } },
  });
});

test("an override of a sidebar token is dropped next to a neutral sidebar too, from either mode", () => {
  for (const token of SIDEBAR_EXTRA_TOKENS) {
    const light = restrict(
      { ...DEFAULT_INPUT, overrides: { light: { [token]: "#ff0000", card: "gray-50" }, dark: {} } },
      NOTHING,
    );
    assert.deepEqual(
      light,
      { ...DEFAULT_INPUT, overrides: { light: { card: "gray-50" }, dark: {} } },
      token,
    );
    const dark = restrict(
      {
        ...DEFAULT_INPUT,
        overrides: { light: {}, dark: { [token]: "brand-9", card: "gray-800" } },
      },
      NOTHING,
    );
    assert.deepEqual(
      dark,
      { ...DEFAULT_INPUT, overrides: { light: {}, dark: { card: "gray-800" } } },
      token,
    );
  }
});

test("an override of a brand role is dropped when the proposed output is not offered, from either mode", () => {
  for (const token of BRAND_ROLE_TOKENS) {
    const light = restrict(
      { ...DEFAULT_INPUT, overrides: { light: { [token]: "#ff0000", card: "gray-50" }, dark: {} } },
      NOTHING,
    );
    assert.deepEqual(
      light,
      { ...DEFAULT_INPUT, overrides: { light: { card: "gray-50" }, dark: {} } },
      token,
    );
    const dark = restrict(
      {
        ...DEFAULT_INPUT,
        overrides: { light: {}, dark: { [token]: "brand-9", card: "gray-800" } },
      },
      new Set<Held>(["sidebar-colour"]),
    );
    assert.deepEqual(
      dark,
      { ...DEFAULT_INPUT, overrides: { light: {}, dark: { card: "gray-800" } } },
      token,
    );
  }
});

test("the input that was passed in is not changed", () => {
  restrict(held, NOTHING);
  assert.deepEqual(held, heldBefore);
});

test("an input that already fits is returned as the same object, so the history does not gain a step", () => {
  assert.equal(restrict(DEFAULT_INPUT, NOTHING), DEFAULT_INPUT);
  const fits: ThemeInput = {
    ...held,
    target: "current",
    sidebarStyle: "neutral",
    overrides: { light: { primary: "brand-10", ring: "brand-8" }, dark: { border: "#cccccc" } },
  };
  assert.equal(restrict(fits, NOTHING), fits);
  const once = restrict(held, NOTHING);
  assert.equal(restrict(once, NOTHING), once);
  // each feature on its own: an input that only uses the one that is offered
  const proposedOnly: ThemeInput = {
    ...fits,
    target: "proposed",
    overrides: {
      light: { ...fits.overrides.light, "brand-text": "brand-12" },
      dark: { ...fits.overrides.dark, "brand-solid": "brand-10" },
    },
  };
  assert.equal(restrict(proposedOnly, new Set<Held>(["proposed-output"])), proposedOnly);
  const sidebarOnly: ThemeInput = {
    ...fits,
    sidebarStyle: "inverse",
    overrides: {
      light: { ...fits.overrides.light, "sidebar-accent": "#ff0000" },
      dark: { ...fits.overrides.dark, "sidebar-ring": "white" },
    },
  };
  assert.equal(restrict(sidebarOnly, new Set<Held>(["sidebar-colour"])), sidebarOnly);
});

test("with both features offered, any input is returned as the same object", () => {
  assert.equal(restrict(held, BOTH), held);
  assert.equal(restrict(DEFAULT_INPUT, BOTH), DEFAULT_INPUT);
});

// ── the property: with nothing offered, no file goes outside the template ──

// Written as records so that a value added to one of these types fails the type check here until the grid has it.
const TARGETS = Object.keys({ current: 1, proposed: 1 } satisfies Record<Target, 1>) as Target[];
const TINTS = Object.keys({ neutral: 1, brand: 1 } satisfies Record<
  ThemeInput["tint"],
  1
>) as ThemeInput["tint"][];
const CHARTS = Object.keys({ brand: 1, categorical: 1, custom: 1 } satisfies Record<
  ChartSource,
  1
>) as ChartSource[];
const SHELLS = [false, true];

/** The 39 survey colours x neutral family x chart source x tint x shell gradient x output x sidebar colour. */
const grid: ThemeInput[] = [];
for (const brand of brandColours)
  for (const neutral of NEUTRAL_FAMILIES)
    for (const chart of CHARTS)
      for (const tint of TINTS)
        for (const shell of SHELLS)
          for (const target of TARGETS)
            for (const sidebarStyle of SIDEBAR_STYLES)
              grid.push({
                ...DEFAULT_INPUT,
                brand,
                neutral,
                chart,
                tint,
                shell,
                target,
                sidebarStyle,
              });

/** Each preset as the studio applies it, x output x sidebar colour. */
const presets: ThemeInput[] = [];
for (const preset of PRESETS)
  for (const target of TARGETS)
    for (const sidebarStyle of SIDEBAR_STYLES)
      presets.push({ ...DEFAULT_INPUT, ...preset.input, target, sidebarStyle });

/**
 * Inputs as a shared link gives them: through normalizeInput, with an override
 * of every token the studio knows. Three kinds of value (a scale step, a colour,
 * a translucent colour), carried by both modes or by one, x shell gradient x
 * output x sidebar colour.
 */
const TOKENS = [
  ...BRAND_TOKENS,
  ...SYSTEM_TOKENS,
  ...ALIAS_TOKENS,
  ...SIDEBAR_EXTRA_TOKENS,
  ...CHART_TOKENS,
  ...SHELL_TOKENS,
  ...BRAND_ROLE_TOKENS,
];
const fromLinks: ThemeInput[] = [];
for (const ref of ["brand-9", "#123456", "rgba(0, 0, 0, 0.5)"])
  for (const carriedBy of ["both", "light", "dark"])
    for (const shell of SHELLS)
      for (const target of TARGETS)
        for (const sidebarStyle of SIDEBAR_STYLES) {
          const everyToken = Object.fromEntries(TOKENS.map((token) => [token, ref]));
          const overrides = {
            light: carriedBy === "dark" ? {} : everyToken,
            dark: carriedBy === "light" ? {} : everyToken,
          };
          fromLinks.push(
            normalizeInput({ ...DEFAULT_INPUT, shell, target, sidebarStyle, overrides }),
          );
        }

test("the inputs from links carry an override of every token the studio knows", () => {
  assert.equal(TOKENS.length, 38);
  for (const input of fromLinks) {
    const counts = [
      Object.keys(input.overrides.light).length,
      Object.keys(input.overrides.dark).length,
    ];
    assert.ok(
      counts.every((n) => n === 0 || n === TOKENS.length) &&
        counts.some((n) => n === TOKENS.length),
      counts.join(" / "),
    );
  }
});

const label = (input: ThemeInput) =>
  `${input.brand} ${input.neutral} chart:${input.chart} tint:${input.tint} shell:${input.shell} ${input.target} sidebar:${input.sidebarStyle} overrides:${Object.keys(input.overrides.light).length}/${Object.keys(input.overrides.dark).length}`;

test("with nothing offered, no input gives a file that sets a value outside the template", (t) => {
  const inputs = [...grid, ...presets, ...fromLinks];
  // buildTheme depends on the input alone, so inputs that are equal after `restrict` are built once.
  const built = new Map<string, string[]>();
  const bad: string[] = [];
  for (const input of inputs) {
    const restricted = restrict(input, NOTHING);
    const key = JSON.stringify(restricted);
    let outside = built.get(key);
    if (!outside) {
      outside = outsideTemplate(buildTheme(restricted).css);
      built.set(key, outside);
    }
    if (outside.length) bad.push(`${label(input)}: ${outside.join(", ")}`);
  }
  t.diagnostic(
    `${inputs.length} inputs checked (${grid.length} from the grid, ${presets.length} from presets, ${fromLinks.length} from links); ${built.size} different inputs after restrict, each built once`,
  );
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} of ${inputs.length} inputs`);
  assert.equal(grid.length, 39 * 6 * 3 * 2 * 2 * 2 * 4);
  assert.equal(presets.length, 7 * 2 * 4);
  assert.equal(fromLinks.length, 3 * 3 * 2 * 2 * 4);
  assert.equal(inputs.length, 22664);
});

test("the same check finds each held feature when the input has not passed restrict", () => {
  const cases: [string, ThemeInput, RegExp[]][] = [
    [
      "a brand sidebar",
      { ...DEFAULT_INPUT, sidebarStyle: "brand" },
      [
        /^inherit --sidebar-accent$/,
        /^inherit --sidebar-accent-foreground$/,
        /^inherit --sidebar-ring$/,
        /^under \[data-slot="sidebar"\]/,
      ],
    ],
    [
      "the proposed output",
      { ...DEFAULT_INPUT, target: "proposed" },
      [/^inherit --ring$/, /^new --primitive-brand-9$/, /^new --brand-text$/],
    ],
    [
      "an override of --sidebar-accent next to a neutral sidebar",
      { ...DEFAULT_INPUT, overrides: { light: {}, dark: { "sidebar-accent": "#ff0000" } } },
      [/^inherit --sidebar-accent$/],
    ],
  ];
  for (const [name, input, expected] of cases) {
    const outside = outsideTemplate(buildTheme(input).css);
    for (const pattern of expected)
      assert.ok(
        outside.some((found) => pattern.test(found)),
        `${name}: ${pattern} in ${outside.join(", ")}`,
      );
    assert.deepEqual(outsideTemplate(buildTheme(restrict(input, NOTHING)).css), [], name);
  }
  // every sidebar colour but Neutral, and the proposed output with every sidebar colour
  for (const sidebarStyle of SIDEBAR_STYLES) {
    for (const target of TARGETS) {
      const outside = outsideTemplate(buildTheme({ ...DEFAULT_INPUT, sidebarStyle, target }).css);
      assert.equal(
        outside.length === 0,
        sidebarStyle === "neutral" && target === "current",
        `${sidebarStyle} ${target}: ${outside.length} outside`,
      );
    }
  }
});
