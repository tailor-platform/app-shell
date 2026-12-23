// buildTheme: inputs -> scales -> assignment table -> CSS.
//
// Rules that pick a step by contrast are written out here and nowhere else.
// They come from scale/results-scale.md (39 colours x 2 modes):
// - text on the primary fill: the Radix contrast colour fails 4.5:1 in 38% of
//   rows, so the text is chosen by WCAG contrast (white, else a dark text).
// - primary used as text: step 11 passes on page and card, so `brand-text`
//   reads 11, or 12 where 11 on the tinted surface is below 4.5:1.
// - step 9 against a dark card fails 3:1 for dark brand colours, so the dark
//   fill can move up the scale (input.solid).
// - step 8 never reaches 3:1 as a ring in light mode, so the ring takes the
//   first step from 8 upward that does.
import Color from "colorjs.io";
import {
  ALIAS_TOKENS,
  BRAND_ROLE_TOKENS,
  BRAND_TOKENS,
  CHART_TOKENS,
  MODES,
  NEUTRAL_STEPS,
  SHELL_TOKENS,
  SIDEBAR_EXTRA_TOKENS,
  SIDEBAR_SCOPE_TOKENS,
  SYSTEM_TOKENS,
  type Assignment,
  type Mode,
  type NeutralStep,
  type Ref,
  type SidebarScope,
  type ThemeInput,
  type TokenName,
} from "./model.ts";
import {
  chartSeeds,
  contrast,
  deltaE,
  hueScale,
  mixSrgb,
  neutralScale,
  type HueScale,
} from "./scales.ts";

export interface Note {
  mode: Mode | "both";
  text: string;
}

export interface BuiltTheme {
  input: ThemeInput;
  /** primitive name (without the `--primitive-` prefix) -> colour, per mode */
  primitives: Record<Mode, Record<string, string>>;
  /** token -> ref, rule output before overrides */
  defaults: Record<Mode, Assignment>;
  /** token -> ref, after overrides */
  assign: Record<Mode, Assignment>;
  /** Values of page tokens inside a coloured sidebar, per mode. null for a neutral sidebar. */
  sidebarScope: Record<Mode, SidebarScope | null>;
  /** the brand colour the scale was generated from (differs from input.brand when onSolid = "white") */
  seed: string;
  notes: Note[];
  /** The file to export, written for `input.target`. */
  css: string;
  /**
   * What the preview loads: `css`, plus what only the Brand roles scene reads
   * (the neutral scale under its own names, and the brand scale and proposed
   * brand roles when the exported file does not carry them). It never adds a
   * token that an AppShell component reads.
   */
  previewCss: string;
}

const PRIMITIVE_REF = /^(gray-\d+|white(-a\d+)?|black-a\d+|brand-(a?\d+|contrast))$/;
export const isPrimitiveRef = (ref: Ref) => PRIMITIVE_REF.test(ref);
export const refToCss = (ref: Ref) => (isPrimitiveRef(ref) ? `var(--primitive-${ref})` : ref);

const ALPHA = [0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95];

/** Composite a (possibly translucent) colour over an opaque one, in sRGB. */
export function over(fg: string, bg: string): string {
  const f = new Color(fg).to("srgb");
  const a = f.alpha ?? 1;
  if (a >= 1) return f.toString({ format: "hex", collapse: false });
  const b = new Color(bg).to("srgb");
  const mix = [0, 1, 2].map((i) => (f.coords[i] ?? 0) * a + (b.coords[i] ?? 0) * (1 - a)) as [
    number,
    number,
    number,
  ];
  return new Color("srgb", mix).toString({ format: "hex", collapse: false });
}

function darkenUntilWhitePasses(brand: string): string {
  const c = new Color(brand).to("oklch");
  let l = c.coords[0] ?? 0.5;
  const hex = (x: number) =>
    new Color("oklch", [x, c.coords[1] ?? 0, Number.isNaN(c.coords[2]) ? 0 : (c.coords[2] ?? 0)])
      .to("srgb")
      .toGamut({ method: "clip" })
      .toString({ format: "hex", collapse: false });
  let out = hex(l);
  while (contrast("#ffffff", out) < 4.5 && l > 0.2) {
    l -= 0.005;
    out = hex(l);
  }
  return out;
}

const withAlpha = (color: string, alpha: number) => {
  const c = new Color(color).to("srgb");
  c.alpha = alpha;
  return c.toString({ format: "rgba" });
};

function shiftLightness(color: string, by: number): string {
  const c = new Color(color).to("oklch");
  return new Color("oklch", [
    Math.min(0.98, Math.max(0.05, (c.coords[0] ?? 0.5) + by)),
    c.coords[1] ?? 0,
    Number.isNaN(c.coords[2]) ? 0 : (c.coords[2] ?? 0),
  ])
    .to("srgb")
    .toGamut({ method: "clip" })
    .toString({ format: "hex", collapse: false });
}

/** Move a colour in OKLCH lightness (dir +1 lighter, -1 darker) until it reaches `target` contrast against `bg`. */
function shiftUntilContrast(color: string, bg: string, dir: 1 | -1, target: number): string {
  const c = new Color(color).to("oklch");
  let l = c.coords[0] ?? 0.5;
  const hex = (x: number) =>
    new Color("oklch", [x, c.coords[1] ?? 0, Number.isNaN(c.coords[2]) ? 0 : (c.coords[2] ?? 0)])
      .to("srgb")
      .toGamut({ method: "clip" })
      .toString({ format: "hex", collapse: false });
  let out = hex(l);
  // Only the bound ahead counts, so black can get lighter and white can get darker.
  while (contrast(out, bg) < target && (dir > 0 ? l < 0.97 : l > 0.05)) {
    l += dir * 0.005;
    out = hex(l);
  }
  return out;
}

/**
 * Text on a fill. `fills[0]` is the rest state and must reach 4.5:1 (one of
 * white / black always does). The other entries are hover states: among the
 * colours that pass at rest, take the first that also passes on hover, or the
 * one that is best on hover.
 */
function textOn(fills: string[], gray950: string): Ref {
  const candidates: [Ref, string][] = [
    ["white", "#ffffff"],
    ["gray-950", gray950],
    ["#000000", "#000000"],
  ];
  const worst = (c: string, on: string[]) => Math.min(...on.map((f) => contrast(c, f)));
  const rest = candidates.filter(([, c]) => contrast(c, fills[0]) >= 4.5);
  const all = rest.find(([, c]) => worst(c, fills) >= 4.5);
  if (all) return all[0];
  const pool = rest.length ? rest : candidates;
  return pool.reduce((best, cur) => (worst(cur[1], fills) > worst(best[1], fills) ? cur : best))[0];
}

export function buildTheme(input: ThemeInput): BuiltTheme {
  const neutral = neutralScale(input.neutral, input.brand, input.neutralTint);
  const notes: Note[] = [];

  let seed = input.brand;
  if (input.onSolid === "white") {
    seed = darkenUntilWhitePasses(input.brand);
    if (
      seed.toLowerCase() !==
      new Color(input.brand).to("srgb").toString({ format: "hex", collapse: false }).toLowerCase()
    ) {
      notes.push({
        mode: "both",
        text: `Brand colour darkened from ${input.brand} to ${seed} so that white text reaches 4.5:1 (CIEDE2000 ${deltaE(input.brand, seed).toFixed(1)}).`,
      });
    }
  }

  const primitives = { light: {}, dark: {} } as BuiltTheme["primitives"];
  const defaults = { light: {}, dark: {} } as BuiltTheme["defaults"];
  const assign = { light: {}, dark: {} } as BuiltTheme["assign"];
  const sidebarScope: BuiltTheme["sidebarScope"] = { light: null, dark: null };
  // The shell gradient is drawn behind a transparent sidebar, so a sidebar colour would not show.
  const sidebarStyle = input.shell ? "neutral" : input.sidebarStyle;
  if (input.shell && input.sidebarStyle !== "neutral") {
    notes.push({
      mode: "both",
      text: "The sidebar colour is not applied: with the shell gradient the sidebar is transparent and the gradient shows through it.",
    });
  }

  for (const mode of MODES) {
    const P = primitives[mode];
    for (const step of NEUTRAL_STEPS) P[`gray-${step}`] = neutral[step];
    P.white = "#ffffff";
    ALPHA.forEach((a, i) => {
      P[`white-a${i + 1}`] = `rgba(255, 255, 255, ${a})`;
      P[`black-a${i + 1}`] = `rgba(0, 0, 0, ${a})`;
    });
    const resolve = (ref: Ref) => P[ref] ?? ref;

    const s = input.surfaces[mode];
    const page = resolve(s.page);
    const card = resolve(s.card);

    // Brand scale of this mode. With solid = "contrast", a brand colour that is
    // below 3:1 against the card is moved in lightness (lighter in dark mode,
    // darker in light mode) until it reaches 3:1, and the scale is generated
    // from the moved colour. bloom.css does the same by hand (#535ae8 -> #838af7).
    let brand: HueScale = hueScale(seed, mode, page);
    if (input.solid[mode] === "contrast" && contrast(brand.steps[8], card) < 3) {
      const before = brand.steps[8];
      const moved = shiftUntilContrast(before, card, mode === "light" ? -1 : 1, 3.05);
      brand = hueScale(moved, mode, page);
      notes.push({
        mode,
        text: `Brand colour moved from ${before} to ${brand.steps[8]} in ${mode} mode: ${before} is ${contrast(before, card).toFixed(2)}:1 against the card (needs 3:1).`,
      });
    }
    // "Always white": white must reach 4.5:1 on the fill and on the Button hover (the fill at 90%
    // over the card), so darken the fill until both pass.
    if (input.onSolid === "white") {
      const whitePasses = (fill: string) =>
        [fill, over(withAlpha(fill, 0.9), card)].every((f) => contrast("#ffffff", f) >= 4.55); // a small margin: the browser rounds the 90% mix
      // The scale is generated again on each step, because the generator may move the fill a little.
      for (let i = 0; i < 100 && !whitePasses(brand.steps[8]); i++)
        brand = hueScale(shiftLightness(brand.steps[8], -0.005), mode, page);
    }
    brand.steps.forEach((c, i) => (P[`brand-${i + 1}`] = c));
    brand.alpha.forEach((c, i) => (P[`brand-a${i + 1}`] = c));
    // text on the fill: must hold on the fill and on the Button hover (the fill at 90% over the card)
    const hover90 = over(withAlpha(brand.steps[8], 0.9), card);
    const onNine =
      input.onSolid === "white" ? "white" : textOn([brand.steps[8], hover90], neutral["950"]);
    P["brand-contrast"] = resolve(onNine);

    const light = mode === "light";
    const A: Assignment = {};

    // ── SYSTEM ──
    A.background = s.page;
    A.card = s.card;
    A.sidebar = s.sidebar;
    A.popover = light ? "white" : s.card === "gray-800" ? "gray-700" : "gray-800";
    const text: Ref = light ? "gray-950" : "gray-50";
    A.foreground = A["card-foreground"] = A["popover-foreground"] = A["sidebar-foreground"] = text;
    const b = input.borderStrength - 1;
    A.border = light
      ? (["gray-200", "gray-300", "gray-400"] as const)[b]
      : (["white-a2", "white-a3", "white-a4"] as const)[b];
    A.input = light ? A.border : (["white-a3", "white-a4", "white-a5"] as const)[b];
    A["sidebar-border"] = A.border;

    // ── COLOURED SIDEBAR ──
    if (sidebarStyle !== "neutral") {
      const bgRef: Ref =
        sidebarStyle === "brand"
          ? "brand-9"
          : sidebarStyle === "tint"
            ? "brand-3"
            : light
              ? "gray-900"
              : "gray-950";
      // An override of --sidebar (Variables) wins, and everything below follows the colour the sidebar ends up with.
      const bg = over(resolve(input.overrides[mode].sidebar ?? bgRef), page);
      const fgRef = textOn([bg], neutral["950"]);
      const fg = resolve(fgRef);
      const onLight = contrast(fg, "#ffffff") > contrast(fg, "#000000"); // the text is dark, so the sidebar is light
      // Hovered / current item. First choice: the sidebar colour moved toward the text colour (the usual
      // look). On a mid-tone sidebar that costs the text its 4.5:1, so there the colour moves the other
      // way, away from the text. Either way the item must stand out from the sidebar (1.1:1).
      const away = onLight ? "#ffffff" : "#000000";
      const usable = (c: string) => contrast(fg, c) >= 4.5 && contrast(c, bg) >= 1.1;
      const accent =
        [0.86, 0.9].map((w) => mixSrgb(bg, fg, w)).find(usable) ??
        [0.82, 0.72, 0.6].map((w) => mixSrgb(bg, away, w)).find(usable) ??
        mixSrgb(bg, away, 0.5);
      // quieter text inside the sidebar: the text colour faded toward the sidebar, as far as it keeps 4.5:1
      const quiet =
        [0.72, 0.8, 0.9].map((w) => mixSrgb(fg, bg, w)).find((c) => contrast(c, bg) >= 4.5) ?? fg;
      // The brand colour inside the sidebar. Apps put brand-coloured links and buttons there. It stays the
      // page's primary (the rule's brand-9, or an override of --primary in Variables) where that reads at
      // 4.5:1 on the sidebar. Where it does not (on a brand sidebar it is the sidebar's own colour) it
      // becomes the sidebar's text colour.
      const primaryNow = over(resolve(input.overrides[mode].primary ?? "brand-9"), bg);
      const primaryInside = contrast(primaryNow, bg) >= 4.5 ? primaryNow : fg;
      const onPrimaryInside = resolve(textOn([primaryInside], neutral["950"]));
      // Apps draw secondary text at reduced opacity. On a mid-tone sidebar no text colour keeps 4.5:1 at
      // 60%, so say down to which opacity the sidebar's text holds.
      const holds = (percent: number) => contrast(mixSrgb(fg, bg, percent / 100), bg) >= 4.5;
      if (!holds(60)) {
        const downTo = [65, 70, 75, 80, 85, 90, 95, 100].find(holds) ?? 100;
        notes.push({
          mode,
          text: `Sidebar text is ${contrast(fg, bg).toFixed(2)}:1 on the sidebar colour. ${downTo === 100 ? "Drawn at any reduced opacity it falls below 4.5:1" : `Drawn at reduced opacity it keeps 4.5:1 only down to ${downTo}%`}, so secondary text that an app draws at 60 to 70% opacity can fall below the line on this sidebar colour.`,
        });
      }
      A.sidebar = bgRef;
      A["sidebar-foreground"] = fgRef;
      A["sidebar-border"] = `${onLight ? "black" : "white"}-a${b + 2}`; // follows Border strength, like the neutral sidebar
      A["sidebar-accent"] = accent;
      A["sidebar-accent-foreground"] = fgRef;
      A["sidebar-ring"] = fgRef;
      sidebarScope[mode] = {
        background: bg,
        foreground: fg,
        muted: accent,
        "muted-foreground": quiet,
        border: onLight ? "rgba(0, 0, 0, 0.3)" : "rgba(255, 255, 255, 0.3)",
        accent,
        "accent-foreground": fg,
        // the toggle, the search field and the app header's controls draw their focus ring with --ring;
        // the page's ring is the brand colour, which cannot be seen on a brand or dark sidebar
        ring: fg,
        primary: primaryInside,
        "primary-foreground": onPrimaryInside,
      };
    }

    // ── BRAND + tinted fills ──
    if (input.tint === "brand") {
      A.muted = light ? "brand-2" : "brand-3";
      A.secondary = light ? "brand-3" : "brand-4";
      A.accent = light ? "brand-4" : "brand-5";
      A["secondary-foreground"] = A["accent-foreground"] = "brand-12";
    } else {
      A.muted = light ? "gray-100" : "gray-800";
      A.secondary = light ? "gray-100" : "gray-800";
      // default.css keeps --accent literal: halfway between gray-100 and gray-200 (light), 62% gray-800 (dark)
      A.accent = light
        ? mixSrgb(neutral["100"], neutral["200"], 0.5)
        : mixSrgb(neutral["800"], neutral["700"], 0.62);
      A["secondary-foreground"] = light ? "gray-900" : "gray-50";
      A["accent-foreground"] = light ? "gray-950" : "gray-50";
    }

    // muted text: the lightest (light mode) / darkest (dark mode) neutral step that keeps 4.5:1 on page, card and muted
    const mutedBg = resolve(A.muted);
    // With the shell gradient the page is transparent, so the text sits on the gradient itself. Its strongest
    // stop is 55% of the base (SHELL_STRUCTURE), its weakest the tint alone.
    const shellBaseRef: Ref = light ? "brand-3" : "brand-1";
    const shellTintRef: Ref = light ? "white" : "brand-2";
    const pages = input.shell
      ? [mixSrgb(resolve(shellBaseRef), resolve(shellTintRef), 0.55), resolve(shellTintRef)]
      : [page];
    const candidates: NeutralStep[] = light ? ["500", "600", "700"] : ["400", "300", "200"];
    const mutedStep =
      candidates.find((st) =>
        [...pages, card, mutedBg].every((bg) => contrast(neutral[st], bg) >= 4.5),
      ) ?? candidates[2];
    A["muted-foreground"] = `gray-${mutedStep}`;
    if (mutedStep !== candidates[0]) {
      notes.push({
        mode,
        text: `Muted text reads gray-${mutedStep}: gray-${candidates[0]} is below 4.5:1 on one of page, card or muted.`,
      });
    }

    // primary fill: always step 9 of this mode's brand scale
    const solidStep = 9;
    if (contrast(brand.steps[8], card) < 3) {
      notes.push({
        mode,
        text: `Primary fill (brand-9) is ${contrast(brand.steps[8], card).toFixed(2)}:1 against the card. The label still passes; a checked Checkbox or Switch is harder to see.`,
      });
    }
    if (input.solid[mode] === "brand" && deltaE(brand.steps[8], seed) > 2) {
      notes.push({
        mode,
        text: `brand-9 is ${brand.steps[8]}, not the input ${seed}: the input is too close to the page colour, so the scale picked its own step 9 (CIEDE2000 ${deltaE(brand.steps[8], seed).toFixed(1)}).`,
      });
    }
    A.primary = `brand-${solidStep}`;
    A["primary-foreground"] = "brand-contrast";

    // ring: first step from 8 upward with 3:1 against page and card
    const ringStep =
      [8, 9, 10, 11].find((st) =>
        [page, card].every((bg) => contrast(brand.steps[st - 1], bg) >= 3),
      ) ?? 11;
    A.ring = `brand-${ringStep}`;

    // ── BRAND ROLES (proposed) ──
    const surface = over(brand.alpha[2], card);
    const textStep =
      [11, 12].find((st) =>
        [page, card, surface].every((bg) => contrast(brand.steps[st - 1], bg) >= 4.5),
      ) ?? 12;
    A["brand-surface"] = "brand-a3";
    A["brand-surface-hover"] = "brand-a4";
    A["brand-border"] = "brand-a6";
    A["brand-solid"] = A.primary;
    // hover of the fill: step 10 when the text still reaches 4.5:1 on it, otherwise the fill moved away from the text colour
    const text9 = P["brand-contrast"];
    if (contrast(text9, brand.steps[9]) >= 4.5) {
      A["brand-solid-hover"] = `brand-${solidStep + 1}`;
    } else {
      A["brand-solid-hover"] = shiftLightness(
        brand.steps[8],
        contrast(text9, "#ffffff") > contrast(text9, "#000000") ? 0.04 : -0.04,
      );
    }
    A["brand-text"] = `brand-${textStep}`;
    A["brand-contrast"] = A["primary-foreground"];
    A["brand-indicator"] = A.primary;

    // ── CHART: step 9 of each series, or the first step upward that keeps 3:1 against the card ──
    chartSeeds(input.chart, seed, input.chartSeeds).forEach((chartSeed, i) => {
      const sc = i === 0 && input.chart === "brand" ? brand : hueScale(chartSeed, mode, page);
      const st = [9, 10, 11].find((x) => contrast(sc.steps[x - 1], card) >= 3) ?? 11;
      A[CHART_TOKENS[i]] = i === 0 && input.chart === "brand" ? `brand-${st}` : sc.steps[st - 1];
    });

    // ── SHELL GRADIENT ──
    if (input.shell) {
      A["shell-gradient-base"] = shellBaseRef;
      A["shell-gradient-tint"] = shellTintRef;
    }

    defaults[mode] = A;
    assign[mode] = { ...A, ...input.overrides[mode] };
  }

  const exported =
    input.target === "proposed"
      ? toCss(input, primitives, assign)
      : toCurrentCss(input, primitives, assign);
  const css = exported + sidebarScopeCss(sidebarScope);
  const previewCss = `${css}\n${previewExtrasCss(input, primitives, assign)}`;
  return { input, primitives, defaults, assign, sidebarScope, seed, notes, css, previewCss };
}

/** Resolve a ref to a colour string (may be translucent). */
export function resolveRef(theme: BuiltTheme, mode: Mode, ref: Ref | undefined): string {
  if (!ref) return "transparent";
  return theme.primitives[mode][ref] ?? ref;
}

// Copied from themes/bloom.css (app-shell 1.21.0): the document-level rules a shell-gradient palette needs.
const SHELL_STRUCTURE = `
html {
  min-height: 100vh;
  min-height: 100dvh;
  background-color: var(--shell-gradient-base);
  background-image: linear-gradient(
    to bottom,
    color-mix(in srgb, var(--shell-gradient-base) 55%, var(--shell-gradient-tint)) 0%,
    color-mix(in srgb, var(--shell-gradient-base) 45%, var(--shell-gradient-tint)) 20%,
    color-mix(in srgb, var(--shell-gradient-base) 30%, var(--shell-gradient-tint)) 40%,
    color-mix(in srgb, var(--shell-gradient-base) 15%, var(--shell-gradient-tint)) 55%,
    color-mix(in srgb, var(--shell-gradient-base) 6%, var(--shell-gradient-tint)) 65%,
    var(--shell-gradient-tint) 70%,
    var(--shell-gradient-tint) 100%
  );
  background-attachment: fixed;
  background-repeat: no-repeat;
  background-size: 100% 100%;
}

html body {
  background-color: transparent;
  background-image: none;
}

html [data-slot="sidebar-wrapper"],
html [data-slot="sidebar-inner"],
html main[data-slot="sidebar-inset"],
html [data-slot="sidebar"][class*="bg-sidebar"]:not([data-mobile="true"]):not([data-icon-mode="true"]) {
  background-color: transparent;
}
`;

const SELECTOR: Record<Mode, string> = { light: ":root", dark: ":root.dark" };

/**
 * Rules for a coloured sidebar. AppShell's sidebar draws its search field,
 * toggle and group labels with page tokens (--background, --muted-foreground,
 * --border ...), so the sidebar tokens alone leave them unreadable. These
 * rules give those page tokens a second value inside the sidebar only.
 * --ring is among them: the focus ring of the toggle and the search field
 * reads it, and the page's ring colour is the brand colour.
 *
 * In the global-header layout the app header sits on the same sidebar-coloured
 * surface (the wrapper is painted with --sidebar) and takes its text colour
 * from the page, so the same values apply to that header. It has no slot name
 * of its own; the selector follows AppShell's markup: the <header> directly
 * inside [data-slot="sidebar-wrapper"].
 */
function sidebarScopeCss(scope: BuiltTheme["sidebarScope"]): string {
  if (!scope.light && !scope.dark) return "";
  const out = [
    "",
    "/* On a coloured sidebar: values for the page tokens that the sidebar's search field, toggle and labels read, and the app header of the global-header layout. */",
  ];
  for (const mode of MODES) {
    const values = scope[mode];
    if (!values) continue;
    const root = SELECTOR[mode];
    out.push(
      `${root} [data-slot="sidebar"],`,
      `${root} [data-slot="sidebar-wrapper"] > header {`,
      ...SIDEBAR_SCOPE_TOKENS.map((t) => `  --${t}: ${values[t]};`),
      "  color: var(--foreground);",
      "}",
    );
  }
  return out.join("\n") + "\n";
}

/**
 * Output for AppShell as published: the sections and tokens of
 * themes/_template.css, as plain values. It does not set --ring or any
 * --primitive-* (the template says a palette must not), so the ring stays
 * AppShell's own alias of --primary.
 */
function toCurrentCss(
  input: ThemeInput,
  primitives: BuiltTheme["primitives"],
  assign: BuiltTheme["assign"],
): string {
  const block = (mode: Mode) => {
    const P = primitives[mode];
    const A = assign[mode];
    const out: string[] = [`  color-scheme: ${mode};`];
    const section = (title: string, tokens: readonly TokenName[]) => {
      const rows = tokens.filter((t) => A[t] !== undefined);
      if (!rows.length) return;
      out.push("", `  /* ── ${title} ── */`);
      for (const t of rows) {
        const ref = A[t] as Ref;
        out.push(`  --${t}: ${P[ref] ?? ref};${isPrimitiveRef(ref) ? ` /* ${ref} */` : ""}`);
      }
    };
    section("1. BRAND", BRAND_TOKENS);
    section("2. SHELL GRADIENT", SHELL_TOKENS);
    section("3. SYSTEM", SYSTEM_TOKENS);
    section(
      "COLOURED SIDEBAR (not in the template: AppShell derives these from the brand tokens)",
      SIDEBAR_EXTRA_TOKENS,
    );
    section("4. PALETTE", CHART_TOKENS);
    if (mode === "light") out.push(`  --radius: ${input.radius}rem;`);
    return out.join("\n");
  };
  return [
    "/**",
    ` * ${input.name} — generated by the AppShell Theme Studio, for AppShell as published.`,
    " * Plain values for the tokens of themes/_template.css. The comment after a value",
    " * names the scale step it came from. Import after `@tailor-platform/app-shell/styles`.",
    " */",
    ...MODES.flatMap((mode) => [`${SELECTOR[mode]} {`, block(mode), "}", ""]),
    input.shell ? SHELL_STRUCTURE : "",
  ].join("\n");
}

/**
 * Preview only. The neutral scale under its own names (--studio-neutral-*), so
 * the Brand roles scene can show it without touching AppShell's own
 * --primitive-gray-*; and, when the exported file does not carry them, the
 * brand scale and the proposed brand roles as plain values.
 */
function previewExtrasCss(
  input: ThemeInput,
  primitives: BuiltTheme["primitives"],
  assign: BuiltTheme["assign"],
): string {
  const block = (mode: Mode) => {
    const P = primitives[mode];
    const A = assign[mode];
    const out: string[] = [];
    for (const step of NEUTRAL_STEPS) out.push(`  --studio-neutral-${step}: ${P[`gray-${step}`]};`);
    if (input.target === "proposed") return out.join("\n");
    for (let i = 1; i <= 12; i++) out.push(`  --primitive-brand-${i}: ${P[`brand-${i}`]};`);
    for (let i = 1; i <= 12; i++) out.push(`  --primitive-brand-a${i}: ${P[`brand-a${i}`]};`);
    out.push(`  --primitive-brand-contrast: ${P["brand-contrast"]};`);
    for (const t of BRAND_ROLE_TOKENS) {
      const ref = A[t];
      if (ref !== undefined) out.push(`  --${t}: ${P[ref] ?? ref};`);
    }
    return out.join("\n");
  };
  return [
    "/* preview only, not part of the exported file */",
    ...MODES.flatMap((mode) => [`${SELECTOR[mode]} {`, block(mode), "}"]),
  ].join("\n");
}

function toCss(
  input: ThemeInput,
  primitives: BuiltTheme["primitives"],
  assign: BuiltTheme["assign"],
): string {
  const line = (name: string, value: string, note = "") =>
    `  --${name}: ${value};${note ? ` /* ${note} */` : ""}`;
  const block = (mode: Mode) => {
    const P = primitives[mode];
    const A = assign[mode];
    const out: string[] = [`  color-scheme: ${mode};`, ""];
    if (mode === "light") {
      out.push(`  /* ── SCALES ── neutral family: ${input.neutral} */`);
      if (input.neutral !== "neutral")
        for (const st of NEUTRAL_STEPS) out.push(line(`primitive-gray-${st}`, P[`gray-${st}`]));
    } else {
      out.push("  /* ── SCALES (dark) ── */");
    }
    for (let i = 1; i <= 12; i++) out.push(line(`primitive-brand-${i}`, P[`brand-${i}`]));
    for (let i = 1; i <= 12; i++) out.push(line(`primitive-brand-a${i}`, P[`brand-a${i}`]));
    out.push(line("primitive-brand-contrast", P["brand-contrast"]));
    const section = (title: string, tokens: readonly TokenName[]) => {
      const rows = tokens.filter((t) => A[t] !== undefined);
      if (!rows.length) return;
      out.push("", `  /* ── ${title} ── */`);
      for (const t of rows) {
        const ref = A[t] as Ref;
        out.push(line(t, refToCss(ref), isPrimitiveRef(ref) ? P[ref] : ""));
      }
    };
    section("1. BRAND", BRAND_TOKENS);
    section("2. SHELL GRADIENT", SHELL_TOKENS);
    section("3. SYSTEM", SYSTEM_TOKENS);
    section("COLOURED SIDEBAR", SIDEBAR_EXTRA_TOKENS);
    section("SHARED ALIASES (overridden: ring reads a step)", ALIAS_TOKENS);
    section("4. PALETTE", CHART_TOKENS);
    if (mode === "light") out.push(line("radius", `${input.radius}rem`));
    section("BRAND ROLES (proposed, not in AppShell yet)", BRAND_ROLE_TOKENS);
    return out.join("\n");
  };
  return [
    "/**",
    ` * ${input.name} — generated by the AppShell Theme Studio, proposed form.`,
    " * Scales first, then the tokens that read them. Import after",
    " * `@tailor-platform/app-shell/styles`.",
    " */",
    ":root {",
    block("light"),
    "}",
    "",
    ":root.dark {",
    block("dark"),
    "}",
    input.shell ? SHELL_STRUCTURE : "",
  ].join("\n");
}
