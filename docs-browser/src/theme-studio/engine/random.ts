// The Random button: a new theme input inside the choices the editor offers.
//
// Every value here is one the controls can also set. The rules in theme.ts still pick the steps, so a
// random theme gets the same contrast handling as one made by hand.
import Color from "colorjs.io";
import { NEUTRAL_FAMILIES, type Mode, type Surfaces, type ThemeInput } from "./model.ts";

export type LockKey = "neutral" | "brand" | "surfaces" | "style";
export type Locks = Record<LockKey, boolean>;

type Rng = () => number;
type Range = readonly [min: number, max: number];

type BrandKind = { lightness: Range; chroma: Range };

/** Yellow, mint, sky. */
const BRIGHT: BrandKind = { lightness: [0.74, 0.88], chroma: [0.09, 0.18] };

/**
 * Kinds of brand colour, as OKLCH lightness and chroma. One wide range would mostly give colours from
 * its middle, so a kind is picked first and the colour comes from inside it.
 */
const BRAND_KINDS: readonly BrandKind[] = [
  { lightness: [0.5, 0.68], chroma: [0.17, 0.27] }, // vivid
  { lightness: [0.45, 0.72], chroma: [0.1, 0.17] }, // medium
  { lightness: [0.42, 0.62], chroma: [0.035, 0.08] }, // muted
  { lightness: [0.3, 0.44], chroma: [0.08, 0.18] }, // deep: navy, forest, burgundy
  BRIGHT,
  { lightness: [0.2, 0.32], chroma: [0, 0.03] }, // ink: close to black
];

/**
 * Page and card pairs whose card can be told from the page by its fill, or by its border when both are
 * white. A gray-100 page is left out: the text of a subtle Badge on it is just below 4.5:1.
 */
const PAGE_AND_CARD: Record<Mode, readonly Pick<Surfaces, "page" | "card">[]> = {
  light: [
    { page: "white", card: "white" },
    { page: "white", card: "gray-50" },
    { page: "gray-50", card: "white" },
  ],
  dark: [
    { page: "gray-950", card: "gray-900" },
    { page: "gray-950", card: "gray-800" },
    { page: "gray-900", card: "gray-800" },
  ],
};

const RADII = [0, 0.25, 0.375, 0.5, 0.625, 0.75, 1, 1.25];

/** A new hue is at least this far from the current one, so each press gives a visible change. */
const MIN_HUE_STEP = 40;

export function randomize(input: ThemeInput, locks: Locks, random: Rng = Math.random): ThemeInput {
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(random() * xs.length)];
  const between = ([min, max]: Range) => min + random() * (max - min);
  const hex = (l: number, c: number, h: number) =>
    new Color("oklch", [l, c, h])
      .to("srgb")
      .toGamut({ space: "oklch", method: "css" })
      .toString({ format: "hex", collapse: false });

  const next: ThemeInput = { ...input, overrides: { light: {}, dark: {} } };

  if (!locks.brand) {
    const kind = pick(BRAND_KINDS);
    const current = new Color(input.brand).to("oklch").coords[2];
    const from = Number.isFinite(current) ? current : 0;
    const hue = (from + between([MIN_HUE_STEP, 360 - MIN_HUE_STEP])) % 360;
    next.brand = hex(between(kind.lightness), between(kind.chroma), hue);
    // A bright colour is too light for a fill on a white card, and an ink one too dark on a dark card.
    next.solid = { light: "contrast", dark: "contrast" };
    // Black on a mid-tone fill passes 4.5:1 but is hard to read, so the fill is darkened for white text.
    // A bright colour would lose its character that way, and dark text reads better on it.
    next.onSolid = kind === BRIGHT ? "auto" : "white";
  }

  if (!locks.neutral) {
    // The tinted family is the one that changes most with the brand colour, so it comes up more often.
    next.neutral = pick([...NEUTRAL_FAMILIES, "brand", "brand"] as const);
    next.neutralTint = pick([0.5, 1, 1.5, 2]);
  }

  if (!locks.surfaces) {
    next.surfaces = {
      light: { ...pick(PAGE_AND_CARD.light), sidebar: pick(["white", "gray-50", "gray-100"]) },
      dark: { ...pick(PAGE_AND_CARD.dark), sidebar: pick(["gray-950", "gray-900"]) },
    };
    next.borderStrength = pick([1, 1, 2, 3] as const);
    next.sidebarStyle = pick(["neutral", "neutral", "tint", "brand", "inverse"] as const);
  }

  if (!locks.style) {
    next.tint = pick(["neutral", "brand"] as const);
    next.shell = random() < 0.35;
    next.radius = pick(RADII);
    next.chart = pick(["brand", "categorical", "custom"] as const);
    if (next.chart === "custom") {
      const start = random() * 360;
      const step = pick([25, 72, 137.5]); // neighbouring hues, even spread, golden angle
      const chroma = between([0.08, 0.2]);
      next.chartSeeds = [0, 1, 2, 3, 4].map((i) =>
        hex(between([0.5, 0.68]), chroma, (start + i * step) % 360),
      );
    }
  }

  return next;
}
