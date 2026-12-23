// Theme model of the Theme Studio.
//
// A theme is a set of colour SCALES plus a table that says which step each
// AppShell token reads. The inputs below choose the scales; `assign.ts` holds
// the table. Nothing here computes a token colour one by one.

export const NEUTRAL_STEPS = [
  "50",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
  "950",
] as const;
export type NeutralStep = (typeof NEUTRAL_STEPS)[number];

/** Tailwind v3 gray families (the default palette already uses `neutral`), plus a family tinted toward the brand hue. */
export const NEUTRAL_FAMILIES = ["neutral", "stone", "zinc", "gray", "slate", "brand"] as const;
export type NeutralFamily = (typeof NEUTRAL_FAMILIES)[number];

export type Mode = "light" | "dark";
export const MODES: Mode[] = ["light", "dark"];

/** A surface reads white or one step of the neutral scale. */
export type SurfaceRef = "white" | `gray-${NeutralStep}`;

export interface Surfaces {
  page: SurfaceRef;
  card: SurfaceRef;
  sidebar: SurfaceRef;
}

export const SURFACE_CHOICES: Record<Mode, Record<keyof Surfaces, SurfaceRef[]>> = {
  light: {
    page: ["white", "gray-50", "gray-100"],
    card: ["white", "gray-50"],
    sidebar: ["white", "gray-50", "gray-100"],
  },
  dark: {
    page: ["gray-950", "gray-900"],
    card: ["gray-900", "gray-800"],
    sidebar: ["gray-950", "gray-900"],
  },
};

export type ChartSource = "brand" | "categorical" | "custom";

/** Tokens a theme supplies. Order is the order of the exported file. */
export const BRAND_TOKENS = [
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "accent",
  "accent-foreground",
] as const;
export const SYSTEM_TOKENS = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "muted",
  "muted-foreground",
  "border",
  "input",
  "sidebar",
  "sidebar-foreground",
  "sidebar-border",
] as const;
export const ALIAS_TOKENS = ["ring"] as const;
/** Set only for a coloured sidebar. AppShell derives them from the brand tokens otherwise. */
export const SIDEBAR_EXTRA_TOKENS = [
  "sidebar-accent",
  "sidebar-accent-foreground",
  "sidebar-ring",
] as const;

/**
 * "neutral": the sidebar reads a step of the neutral scale (see Surfaces).
 * "tint": a light wash of the brand colour. "brand": the brand colour itself.
 * "inverse": a dark sidebar next to a light page.
 */
export const SIDEBAR_STYLES = ["neutral", "tint", "brand", "inverse"] as const;
export type SidebarStyle = (typeof SIDEBAR_STYLES)[number];

/**
 * Page tokens given a second value inside the sidebar. AppShell's sidebar
 * search field, toggle and group labels read these page tokens, not the
 * sidebar tokens, so on a coloured sidebar they need values that fit it.
 * `primary` is here for what apps put in the sidebar: brand-coloured links
 * and buttons (text-primary, bg-primary).
 */
export const SIDEBAR_SCOPE_TOKENS = [
  "background",
  "foreground",
  "muted",
  "muted-foreground",
  "border",
  "accent",
  "accent-foreground",
  "ring",
  "primary",
  "primary-foreground",
] as const;
export type SidebarScope = Record<(typeof SIDEBAR_SCOPE_TOKENS)[number], string>;
export const CHART_TOKENS = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const;
export const SHELL_TOKENS = ["shell-gradient-base", "shell-gradient-tint"] as const;
/**
 * Brand roles. NOT in AppShell today: the same eight roles the status
 * intents already have, read from the brand scale. Exported so that the
 * preview can show what they would look like.
 */
export const BRAND_ROLE_TOKENS = [
  "brand-surface",
  "brand-surface-hover",
  "brand-border",
  "brand-solid",
  "brand-solid-hover",
  "brand-text",
  "brand-contrast",
  "brand-indicator",
] as const;

export type TokenName =
  | (typeof BRAND_TOKENS)[number]
  | (typeof SYSTEM_TOKENS)[number]
  | (typeof ALIAS_TOKENS)[number]
  | (typeof SIDEBAR_EXTRA_TOKENS)[number]
  | (typeof CHART_TOKENS)[number]
  | (typeof SHELL_TOKENS)[number]
  | (typeof BRAND_ROLE_TOKENS)[number];

/**
 * What a token reads.
 * - a primitive name: "gray-100", "brand-9", "brand-a3", "brand-contrast",
 *   "white", "white-a2", "black-a7", "chart1-9" ...
 * - or any CSS colour / expression (starts with "#", "rgb", "oklch", "color-mix", "var(").
 */
export type Ref = string;
export type Assignment = Partial<Record<TokenName, Ref>>;

/**
 * What the exported file is written for.
 * - "current": AppShell as published today. Only the tokens the theme template
 *   lists, as plain colour values. Works by importing the file.
 * - "proposed": scales first, tokens that read them, the ring as a step and the
 *   brand roles. Needs AppShell to accept those definitions.
 */
export type Target = "current" | "proposed";

export interface ThemeInput {
  name: string;
  target: Target;
  /** Neutral scale: which gray family the surfaces, text and borders read. */
  neutral: NeutralFamily;
  /** Only for the "brand" family: how strongly the grays lean to the brand hue. 0 = plain gray, 1 = about as much as Tailwind slate. */
  neutralTint: number;
  /** Brand colour. The 12-step brand scale is generated from it. */
  brand: string;
  /** Which neutral step each surface reads, per mode. */
  surfaces: Record<Mode, Surfaces>;
  /** How the sidebar is coloured. With "neutral" the sidebar step in `surfaces` applies. Ignored with the shell gradient. */
  sidebarStyle: SidebarStyle;
  /** 1 = default (gray-200 / white-a2), 2 and 3 are one and two steps stronger. */
  borderStrength: 1 | 2 | 3;
  /** Where secondary / accent / muted fills come from. */
  tint: "neutral" | "brand";
  /** Shell gradient behind a transparent sidebar and page (bloom / cream style). */
  shell: boolean;
  /** rem */
  radius: number;
  chart: ChartSource;
  /** Only for chart = "custom": the five series colours. Each is still moved along its own scale to keep 3:1 against the card. */
  chartSeeds: string[];
  /**
   * Primary fill. "brand": always step 9 (the brand colour). "contrast": the
   * first step from 9 upward that keeps 3:1 against the card.
   */
  solid: Record<Mode, "brand" | "contrast">;
  /**
   * Text on the primary fill. "auto": white when it reaches 4.5:1, otherwise a
   * dark text. "white": keep white text and darken the brand colour until
   * white reaches 4.5:1.
   */
  onSolid: "auto" | "white";
  /** Per-token overrides from the "Variables" tab. */
  overrides: Record<Mode, Assignment>;
}

export const DEFAULT_INPUT: ThemeInput = {
  name: "brand",
  target: "current",
  neutral: "neutral",
  neutralTint: 1,
  brand: "#4f46e5",
  surfaces: {
    light: { page: "gray-50", card: "white", sidebar: "gray-50" },
    dark: { page: "gray-950", card: "gray-900", sidebar: "gray-950" },
  },
  sidebarStyle: "neutral",
  borderStrength: 1,
  tint: "neutral",
  shell: false,
  radius: 0.625,
  chart: "brand",
  chartSeeds: ["#2563eb", "#0d9488", "#ea580c", "#7c3aed", "#e11d48"],
  solid: { light: "brand", dark: "contrast" },
  onSolid: "auto",
  overrides: { light: {}, dark: {} },
};

/** Quick picks for the brand colour: Tailwind v3 600 of each hue family (name, hex). */
export const BRAND_PICKS: [string, string][] = [
  ["Red", "#dc2626"],
  ["Orange", "#ea580c"],
  ["Amber", "#d97706"],
  ["Yellow", "#ca8a04"],
  ["Lime", "#65a30d"],
  ["Green", "#16a34a"],
  ["Emerald", "#059669"],
  ["Teal", "#0d9488"],
  ["Cyan", "#0891b2"],
  ["Sky", "#0284c7"],
  ["Blue", "#2563eb"],
  ["Indigo", "#4f46e5"],
  ["Violet", "#7c3aed"],
  ["Purple", "#9333ea"],
  ["Fuchsia", "#c026d3"],
  ["Pink", "#db2777"],
  ["Rose", "#e11d48"],
];

export interface Preset {
  label: string;
  input: Partial<ThemeInput>;
}
export const PRESETS: Preset[] = [
  { label: "Indigo on neutral", input: {} },
  { label: "Ink (no brand colour)", input: { brand: "#171717" } },
  {
    label: "Lavender shell",
    input: { brand: "#535ae8", neutral: "brand", tint: "brand", shell: true, radius: 1 },
  },
  {
    label: "Warm sand",
    input: { brand: "#b45309", neutral: "stone", tint: "brand", shell: true, radius: 0.75 },
  },
  { label: "Teal on slate", input: { brand: "#0d9488", neutral: "slate", tint: "neutral" } },
  { label: "Sunny (light brand)", input: { brand: "#facc15", neutral: "zinc" } },
  { label: "Navy (dark brand)", input: { brand: "#1e3a8a", neutral: "gray", tint: "brand" } },
];
