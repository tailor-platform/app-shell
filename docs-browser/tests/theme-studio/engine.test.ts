// What a user of the engine can observe: for any brand colour, the generated
// theme keeps the contrast the rules promise. The 39 colours
// (fixtures/brand-colours.json) are a grid over hue and lightness, not a
// sample of real brand colours.
//
// The themes are built for the proposed output, because the ring as a step and
// the brand roles exist only there. The other tokens read the same steps in
// both outputs. In the output for AppShell as published the ring stays
// AppShell's own alias, which does not reach 3:1.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
  DEFAULT_INPUT,
  MODES,
  type Mode,
  type ThemeInput,
  type TokenName,
} from "../../src/theme-studio/engine/model.ts";
import { contrast, hueScale } from "../../src/theme-studio/engine/scales.ts";
import {
  buildTheme,
  over,
  resolveRef,
  type BuiltTheme,
} from "../../src/theme-studio/engine/theme.ts";

const DIR = path.dirname(new URL(import.meta.url).pathname);
const primaries = new Map<string, string>(
  Object.entries(
    JSON.parse(fs.readFileSync(path.join(DIR, "fixtures/brand-colours.json"), "utf8")),
  ),
);

const inputs: ThemeInput[] = [];
for (const hex of primaries.values())
  for (const tint of ["neutral", "brand"] as const)
    for (const neutral of ["neutral", "slate", "brand"] as const)
      inputs.push({
        ...DEFAULT_INPUT,
        target: "proposed",
        brand: hex,
        tint,
        neutral,
        overrides: { light: {}, dark: {} },
      });
const themes = inputs.map((input) => buildTheme(input));

/** The colour a token shows when painted over `under` (alpha composited). */
const shown = (t: BuiltTheme, mode: Mode, token: TokenName, under: string) =>
  over(resolveRef(t, mode, t.assign[mode][token]), under);

const channels = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

function check(name: string, min: number, pick: (t: BuiltTheme, mode: Mode) => [string, string]) {
  test(`${name} reaches ${min}:1 for every colour, tint and neutral family`, () => {
    const bad: string[] = [];
    for (const t of themes) {
      const input = t.input;
      for (const mode of MODES) {
        const [fg, bg] = pick(t, mode);
        const c = contrast(fg, bg);
        if (c < min)
          bad.push(`${input.brand} ${input.tint}/${input.neutral} ${mode}: ${c.toFixed(2)}`);
      }
    }
    assert.deepEqual(bad, []);
  });
}

const page = (t: BuiltTheme, m: Mode) =>
  shown(t, m, "background", m === "dark" ? "#000000" : "#ffffff");
const card = (t: BuiltTheme, m: Mode) => shown(t, m, "card", page(t, m));

test("the survey grid has 39 colours", () => assert.equal(primaries.size, 39));
check("text on the primary fill", 4.5, (t, m) => {
  const fill = shown(t, m, "primary", card(t, m));
  return [shown(t, m, "primary-foreground", fill), fill];
});
check("proposed output: brand text on the page", 4.5, (t, m) => [
  shown(t, m, "brand-text", page(t, m)),
  page(t, m),
]);
check("proposed output: brand text on the card", 4.5, (t, m) => [
  shown(t, m, "brand-text", card(t, m)),
  card(t, m),
]);
check("proposed output: brand text on the brand surface", 4.5, (t, m) => {
  const s = shown(t, m, "brand-surface", card(t, m));
  return [shown(t, m, "brand-text", s), s];
});
check("proposed output: text on the brand fill hover", 4.5, (t, m) => {
  const fill = shown(t, m, "brand-solid-hover", card(t, m));
  return [shown(t, m, "brand-contrast", fill), fill];
});
check("muted text on the muted fill", 4.5, (t, m) => {
  const s = shown(t, m, "muted", card(t, m));
  return [shown(t, m, "muted-foreground", s), s];
});
check("muted text on the page", 4.5, (t, m) => [
  shown(t, m, "muted-foreground", page(t, m)),
  page(t, m),
]);
check("proposed output: focus ring against the card", 3, (t, m) => [
  shown(t, m, "ring", card(t, m)),
  card(t, m),
]);
check("proposed output: focus ring against the page", 3, (t, m) => [
  shown(t, m, "ring", page(t, m)),
  page(t, m),
]);
for (const i of [1, 2, 3, 4, 5] as const)
  check(`chart-${i} against the card`, 3, (t, m) => [
    shown(t, m, `chart-${i}`, card(t, m)),
    card(t, m),
  ]);

test("in dark mode the primary fill keeps 3:1 against the card (default setting)", () => {
  const bad: string[] = [];
  for (const t of themes) {
    const c = contrast(shown(t, "dark", "primary", card(t, "dark")), card(t, "dark"));
    if (c < 3) bad.push(`${t.input.brand}: ${c.toFixed(2)}`);
  }
  assert.deepEqual(bad, []);
});

test("a Variables override wins over the rule in both outputs", () => {
  const overrides = { light: { primary: "brand-11" }, dark: {} };
  const proposed = buildTheme({ ...DEFAULT_INPUT, target: "proposed", overrides });
  assert.equal(proposed.assign.light.primary, "brand-11");
  assert.equal(proposed.defaults.light.primary, "brand-9");
  assert.match(proposed.css, /--primary: var\(--primitive-brand-11\)/);
  const current = buildTheme({ ...DEFAULT_INPUT, target: "current", overrides });
  assert.ok(current.css.includes(`--primary: ${current.primitives.light["brand-11"]};`));
});

// ── output targets ──
const declared = (css: string) => [...css.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)].map((m) => m[1]);
const templateTokens = new Set(
  [
    ...fs
      .readFileSync(
        path.join(DIR, "../../node_modules/@tailor-platform/app-shell/dist/themes/_template.css"),
        "utf8",
      )
      .matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm),
  ].map((m) => m[1]),
);

test("the output for today's AppShell sets only tokens the AppShell theme template lists", () => {
  for (const neutral of ["neutral", "slate", "brand"] as const)
    for (const shell of [false, true]) {
      const t = buildTheme({ ...DEFAULT_INPUT, target: "current", neutral, shell, tint: "brand" });
      const outside = [...new Set(declared(t.css))].filter((name) => !templateTokens.has(name));
      assert.deepEqual(outside, [], `neutral ${neutral}, shell ${shell}`);
      assert.doesNotMatch(t.css, /var\(--primitive-/);
    }
});

test("the output for today's AppShell has every brand and system token in both modes", () => {
  const t = buildTheme({ ...DEFAULT_INPUT, target: "current" });
  const names = declared(t.css);
  for (const token of [
    "--primary",
    "--primary-foreground",
    "--secondary",
    "--accent",
    "--background",
    "--foreground",
    "--card",
    "--muted",
    "--muted-foreground",
    "--border",
    "--input",
    "--sidebar",
    "--chart-1",
    "--chart-5",
  ])
    assert.equal(names.filter((n) => n === token).length, 2, token);
});

test("the proposed output carries the scales, the ring and the brand roles", () => {
  const t = buildTheme({ ...DEFAULT_INPUT, target: "proposed" });
  const names = new Set(declared(t.css));
  for (const token of [
    "--primitive-brand-9",
    "--primitive-brand-a3",
    "--primitive-brand-contrast",
    "--ring",
    "--brand-text",
    "--brand-surface",
  ])
    assert.ok(names.has(token), token);
});

test("the preview always gets the brand scale and roles, so the Brand roles scene renders for either target", () => {
  for (const target of ["current", "proposed"] as const) {
    const names = new Set(declared(buildTheme({ ...DEFAULT_INPUT, target }).previewCss));
    for (const token of ["--primitive-brand-9", "--brand-text", "--brand-surface", "--brand-solid"])
      assert.ok(names.has(token), `${target} ${token}`);
  }
});

test("for today's AppShell the preview does not get a ring the exported file would not set", () => {
  assert.ok(
    !declared(buildTheme({ ...DEFAULT_INPUT, target: "current" }).previewCss).includes("--ring"),
  );
});

// ── adjustable values ──
test("tint strength 0 gives plain grays for the brand-tinted family, and a higher strength gives more colour", () => {
  const chroma = (hex: string) =>
    Math.max(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))) -
    Math.min(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  const step = (tint: number) =>
    buildTheme({ ...DEFAULT_INPUT, neutral: "brand", neutralTint: tint }).primitives.light[
      "gray-500"
    ];
  assert.equal(chroma(step(0)), 0);
  assert.ok(chroma(step(2)) > chroma(step(1)) && chroma(step(1)) > 0);
});

test("custom chart colours keep 3:1 against the card, whatever colours are given", () => {
  const seeds = ["#fef08a", "#ffffff", "#000000", "#bbf7d0", "#1e3a8a"];
  const t = buildTheme({ ...DEFAULT_INPUT, chart: "custom", chartSeeds: seeds });
  for (const m of MODES)
    for (const i of [1, 2, 3, 4, 5] as const)
      assert.ok(
        contrast(shown(t, m, `chart-${i}`, card(t, m)), card(t, m)) >= 3,
        `${m} chart-${i}`,
      );
});

test("both outputs give the same colours for the tokens AppShell themes set today", () => {
  for (const hex of ["#4f46e5", "#facc15", "#1e3a8a"]) {
    const a = buildTheme({
      ...DEFAULT_INPUT,
      target: "current",
      brand: hex,
      tint: "brand",
      neutral: "slate",
    });
    const b = buildTheme({
      ...DEFAULT_INPUT,
      target: "proposed",
      brand: hex,
      tint: "brand",
      neutral: "slate",
    });
    for (const m of MODES)
      for (const token of [
        "primary",
        "primary-foreground",
        "secondary",
        "accent",
        "background",
        "card",
        "muted",
        "muted-foreground",
        "border",
        "chart-1",
        "chart-3",
      ] as const)
        assert.equal(
          resolveRef(a, m, a.assign[m][token]),
          resolveRef(b, m, b.assign[m][token]),
          `${hex} ${m} ${token}`,
        );
  }
});

// ── coloured sidebar ──
const SIDEBAR_STYLES = ["tint", "brand", "inverse"] as const;
const sidebarThemes = [...primaries.values()].flatMap((hex) =>
  SIDEBAR_STYLES.map((sidebarStyle) => buildTheme({ ...DEFAULT_INPUT, brand: hex, sidebarStyle })),
);
const sidebarBg = (t: BuiltTheme, m: Mode) => shown(t, m, "sidebar", page(t, m));

function sidebarCheck(
  name: string,
  min: number,
  pick: (t: BuiltTheme, m: Mode) => [string, string],
) {
  test(`coloured sidebar: ${name} reaches ${min}:1 for every colour and style`, () => {
    const bad: string[] = [];
    for (const t of sidebarThemes)
      for (const m of MODES) {
        const [fg, bg] = pick(t, m);
        const c = contrast(fg, bg);
        if (c < min) bad.push(`${t.input.brand} ${t.input.sidebarStyle} ${m}: ${c.toFixed(2)}`);
      }
    assert.deepEqual(bad, []);
  });
}
sidebarCheck("its text", 4.5, (t, m) => [
  shown(t, m, "sidebar-foreground", sidebarBg(t, m)),
  sidebarBg(t, m),
]);
sidebarCheck("the text of the hovered or current item", 4.5, (t, m) => {
  const item = shown(t, m, "sidebar-accent", sidebarBg(t, m));
  return [shown(t, m, "sidebar-accent-foreground", item), item];
});
sidebarCheck("the search field's placeholder and the toggle icon", 4.5, (t, m) => [
  over(t.sidebarScope[m]!["muted-foreground"], sidebarBg(t, m)),
  sidebarBg(t, m),
]);
// AppShell draws the focus ring of the toggle, the search field and the app header's controls with the page token --ring.
sidebarCheck("the focus ring of the toggle and the search field", 3, (t, m) => [
  over(t.sidebarScope[m]!.ring, sidebarBg(t, m)),
  sidebarBg(t, m),
]);
// Apps put brand-coloured links and buttons in the sidebar (text-primary, bg-primary). Found with an ERP Kit
// app: on a brand sidebar its text-primary links had the sidebar's own colour.
sidebarCheck("the brand colour used as text inside the sidebar", 4.5, (t, m) => [
  over(t.sidebarScope[m]!.primary, sidebarBg(t, m)),
  sidebarBg(t, m),
]);
sidebarCheck("text on a brand-coloured button inside the sidebar", 4.5, (t, m) => [
  t.sidebarScope[m]!["primary-foreground"],
  over(t.sidebarScope[m]!.primary, sidebarBg(t, m)),
]);
sidebarCheck(
  "the hovered or current item against the sidebar (so it can be told apart)",
  1.1,
  (t, m) => [shown(t, m, "sidebar-accent", sidebarBg(t, m)), sidebarBg(t, m)],
);

test("Border strength also sets the border of a coloured sidebar", () => {
  for (const sidebarStyle of SIDEBAR_STYLES) {
    const borders = ([1, 2, 3] as const).map(
      (borderStrength) =>
        buildTheme({ ...DEFAULT_INPUT, sidebarStyle, borderStrength }).assign.light[
          "sidebar-border"
        ],
    );
    assert.equal(new Set(borders).size, 3, `${sidebarStyle}: ${borders.join(", ")}`);
  }
});

test("a coloured sidebar follows an override of --sidebar: its text and the values inside it are chosen for the colour it ends up with", () => {
  const t = buildTheme({
    ...DEFAULT_INPUT,
    sidebarStyle: "brand",
    overrides: { light: { sidebar: "white" }, dark: {} },
  });
  const bg = shown(t, "light", "sidebar", page(t, "light"));
  assert.equal(bg.toLowerCase(), "#ffffff");
  assert.ok(contrast(shown(t, "light", "sidebar-foreground", bg), bg) >= 4.5);
  assert.equal(t.sidebarScope.light!.background.toLowerCase(), "#ffffff");
  assert.ok(contrast(over(t.sidebarScope.light!["muted-foreground"], bg), bg) >= 4.5);
  // the rule's own choice is still what Variables shows as the default
  assert.equal(t.defaults.light.sidebar, "brand-9");
});

test("a neutral sidebar adds nothing: no extra sidebar tokens and no rules inside the sidebar", () => {
  const t = buildTheme({ ...DEFAULT_INPUT, sidebarStyle: "neutral" });
  assert.equal(t.sidebarScope.light, null);
  assert.doesNotMatch(t.css, /data-slot="sidebar"\]|--sidebar-accent|--sidebar-ring/);
});

test("a coloured sidebar for today's AppShell sets three sidebar tokens the template does not list, and rules inside the sidebar", () => {
  const t = buildTheme({ ...DEFAULT_INPUT, target: "current", sidebarStyle: "brand" });
  const outside = [...new Set(declared(t.css))].filter((name) => !templateTokens.has(name));
  assert.deepEqual(outside.filter((n) => n.startsWith("--sidebar-")).sort(), [
    "--sidebar-accent",
    "--sidebar-accent-foreground",
    "--sidebar-ring",
  ]);
  assert.match(
    t.css,
    /:root \[data-slot="sidebar"\],\n:root \[data-slot="sidebar-wrapper"\] > header \{/,
  );
  assert.match(
    t.css,
    /:root\.dark \[data-slot="sidebar"\],\n:root\.dark \[data-slot="sidebar-wrapper"\] > header \{/,
  );
  assert.doesNotMatch(t.css, /var\(--primitive-/);
});

test("with the shell gradient the sidebar stays neutral, because the gradient shows through a transparent sidebar", () => {
  const t = buildTheme({ ...DEFAULT_INPUT, shell: true, sidebarStyle: "brand" });
  assert.equal(t.sidebarScope.light, null);
  assert.equal(t.assign.light.sidebar, DEFAULT_INPUT.surfaces.light.sidebar);
  assert.ok(t.notes.some((n) => /sidebar/i.test(n.text)));
});

test("a coloured sidebar whose text falls below 4.5:1 at 60% opacity says so in the notes, with the opacity it holds down to", () => {
  // Apps draw secondary text at reduced opacity (the ERP Kit template draws a user's email at 60%).
  // On a mid-tone sidebar no text colour keeps 4.5:1 at that opacity.
  const note = (input: Partial<ThemeInput>, mode: Mode) =>
    buildTheme({ ...DEFAULT_INPUT, ...input }).notes.find(
      (n) => n.mode === mode && /opacity/.test(n.text),
    );
  assert.match(
    note({ brand: "#e11d48", sidebarStyle: "brand" }, "light")?.text ?? "",
    /any reduced opacity/,
  );
  assert.match(
    note({ brand: "#1e3a8a", sidebarStyle: "brand" }, "dark")?.text ?? "",
    /down to \d+%/,
  );
  // passes at 70% (5.41:1) and fails at 60% (4.14:1): found in review, the first rule only looked at 70%
  assert.ok(note({ brand: "#fd9cba", sidebarStyle: "brand" }, "dark"));
  // a dark sidebar keeps 4.5:1 at 60%, so it has no such note
  assert.equal(note({ sidebarStyle: "inverse" }, "light"), undefined);
});

test("inside a coloured sidebar, an override of --primary is the brand colour used there", () => {
  const t = buildTheme({
    ...DEFAULT_INPUT,
    sidebarStyle: "tint",
    overrides: { light: { primary: "brand-11" }, dark: {} },
  });
  assert.equal(
    t.sidebarScope.light!.primary.toLowerCase(),
    t.primitives.light["brand-11"].toLowerCase(),
  );
});

test("a black or white brand colour is moved until its fill reaches 3:1 on the card", () => {
  for (const brand of ["#000000", "#ffffff"]) {
    const t = buildTheme({
      ...DEFAULT_INPUT,
      brand,
      solid: { light: "contrast", dark: "contrast" },
      overrides: { light: {}, dark: {} },
    });
    for (const mode of MODES) {
      const surface = card(t, mode);
      const c = contrast(shown(t, mode, "primary", surface), surface);
      assert.ok(c >= 3, `${brand} ${mode}: ${c.toFixed(2)}`);
    }
  }
});

test("an alpha step drawn over its background gives the solid step", () => {
  // #fb0000 over #fafafa is lighter in red and darker in green and blue.
  for (const brand of ["#fb0000", "#00fb00", ...primaries.values()])
    for (const [mode, background] of [
      ["light", "#fafafa"],
      ["dark", "#0a0a0a"],
    ] as const) {
      const scale = hueScale(brand, mode, background);
      scale.alpha.forEach((alpha, i) => {
        const got = channels(over(alpha, background));
        const want = channels(scale.steps[i]);
        const off = Math.max(...got.map((x, k) => Math.abs(x - want[k])));
        assert.ok(off <= 1, `${brand} ${mode} step ${i + 1}: ${got} instead of ${want}`);
      });
    }
});
