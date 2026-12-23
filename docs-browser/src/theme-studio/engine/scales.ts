// Scales: the neutral family (11 Tailwind steps, same in both modes) and the
// brand / chart scales (12 steps on the Radix lightness curve, made in HCT, + alpha + contrast, per mode).
import Color from "colorjs.io";
import * as RadixColors from "@radix-ui/colors";
import { Hct, argbFromHex, hexFromArgb } from "@material/material-color-utilities";
import tailwind from "./vendor/tailwind-v3-colors.json";
import { NEUTRAL_STEPS, type Mode, type NeutralFamily, type NeutralStep } from "./model.ts";

export type NeutralScale = Record<NeutralStep, string>;

const families = (tailwind as { families: Record<string, NeutralScale> }).families;

const hex = (c: Color) =>
  c.to("srgb").toGamut({ method: "clip" }).toString({ format: "hex", collapse: false });

/**
 * A neutral family tinted toward the brand hue: the lightness of Tailwind
 * `neutral` at every step, a small chroma at the brand hue. The chroma peaks
 * in the middle steps and falls toward both ends, like slate / stone do.
 */
function brandTintedNeutral(brand: string, tint: number): NeutralScale {
  const b = new Color(brand).to("oklch");
  const hue = Number.isNaN(b.coords[2]) ? 0 : b.coords[2];
  const strength = tint * Math.min(1, (b.coords[1] ?? 0) / 0.08); // a gray brand gives a gray neutral
  const peak = [0.004, 0.006, 0.01, 0.014, 0.02, 0.024, 0.024, 0.022, 0.02, 0.018, 0.014];
  const out = {} as NeutralScale;
  NEUTRAL_STEPS.forEach((step, i) => {
    const base = new Color(families.neutral[step]).to("oklch");
    out[step] = hex(new Color("oklch", [base.coords[0], peak[i] * strength, hue]));
  });
  return out;
}

export function neutralScale(family: NeutralFamily, brand: string, tint = 1): NeutralScale {
  return family === "brand" ? brandTintedNeutral(brand, tint) : { ...families[family] };
}

export interface HueScale {
  /** steps 1..12 at index 0..11 */
  steps: string[];
  /** alpha steps a1..a12 at index 0..11 (computed against the page background) */
  alpha: string[];
  /** text colour for a step-9 fill */
  contrast: string;
}

// The lightness and chroma of each step come from the accent scales of @radix-ui/colors (data only),
// so a generated scale keeps the Radix curve of the nearest hues: yellow keeps a light step 9 with
// darker steps 8 and 11, blue a darker step 9. The colours are made in HCT (Material Color Utilities).
const ACCENTS = [
  "tomato",
  "red",
  "ruby",
  "crimson",
  "pink",
  "plum",
  "purple",
  "violet",
  "iris",
  "indigo",
  "blue",
  "cyan",
  "teal",
  "jade",
  "green",
  "grass",
  "brown",
  "orange",
  "sky",
  "mint",
  "lime",
  "yellow",
  "amber",
] as const;
interface Shape {
  hue: number[];
  tone: number[];
  chroma: number[];
}
const signed = (d: number) => ((d + 540) % 360) - 180;
const shapes = (mode: Mode): Shape[] =>
  ACCENTS.map((name) => {
    const s = Object.values(
      (RadixColors as unknown as Record<string, Record<string, string>>)[
        mode === "light" ? name : `${name}Dark`
      ],
    ).map((c) => Hct.fromInt(argbFromHex(c)));
    return { hue: s.map((x) => x.hue), tone: s.map((x) => x.tone), chroma: s.map((x) => x.chroma) };
  });
const SHAPES = { light: shapes("light"), dark: shapes("dark") };

/**
 * The two scales whose step 9 hue is nearest the seed, mixed by hue distance. As in Radix, the mix is
 * fitted to the seed at its closest step (not always step 9): every step takes the seed's hue, and its
 * chroma is scaled by seed / closest step, at most 1.5 times the seed's.
 */
function shapeFor(seed: Hct, mode: Mode): { tone: number[]; chroma: number[] } {
  const [a, b] = [...SHAPES[mode]].sort(
    (x, y) => Math.abs(signed(x.hue[8] - seed.hue)) - Math.abs(signed(y.hue[8] - seed.hue)),
  );
  const da = Math.abs(signed(a.hue[8] - seed.hue));
  const db = Math.abs(signed(b.hue[8] - seed.hue));
  const w = da + db === 0 ? 1 : db / (da + db);
  const tone = a.tone.map((v, i) => v * w + b.tone[i] * (1 - w));
  const chroma = a.chroma.map((v, i) => v * w + b.chroma[i] * (1 - w));
  const far = (i: number) => (tone[i] - seed.tone) ** 2 + ((chroma[i] - seed.chroma) / 2) ** 2;
  const k = tone.reduce((best, _, i) => (far(i) < far(best) ? i : best), 0);
  const fitted = chroma.map((c) =>
    Math.min(seed.chroma * 1.5, (c * seed.chroma) / Math.max(1, chroma[k])),
  );
  // text steps no more colourful than steps 8 and 9, as Radix limits them
  for (const i of [10, 11]) fitted[i] = Math.min(fitted[i], Math.max(seed.chroma, fitted[7]));
  return { tone, chroma: fitted };
}

/**
 * 12 steps from one colour. Step 9 is the colour itself. Steps 1 to 8 and 11 to 12 take the tone,
 * relative chroma and hue turn of the nearest Radix scales; step 10 (the hover) follows Radix's rule.
 */
export function hueScale(seed: string, mode: Mode, background: string): HueScale {
  const nine = Hct.fromInt(argbFromHex(hex(new Color(seed))));
  const shape = shapeFor(nine, mode);
  const steps = shape.tone.map((tone, i) => {
    if (i === 8) return hex(new Color(seed));
    if (i === 9) return hoverOf(seed);
    return hexFromArgb(Hct.from(nine.hue, shape.chroma[i], tone).toInt());
  });
  const contrastText = contrast("#ffffff", steps[8]) >= 4.5 ? "#ffffff" : "#000000";
  return { steps, alpha: steps.map((c) => alphaOver(c, background)), contrast: contrastText };
}

/** Step 10: Radix's hover rule in OKLCH. A light fill gets darker and a little less chroma, a dark fill lighter. */
function hoverOf(seed: string): string {
  const [l, c, h] = new Color(seed).to("oklch").coords.map((x) => x ?? 0);
  const hue = Number.isNaN(h) ? 0 : h;
  return l > 0.4
    ? hex(new Color("oklch", [l - 0.03 / (l + 0.1), c * 0.93, hue]))
    : hex(new Color("oklch", [l + 0.03 / (l + 0.1), c, hue]));
}

/** The most transparent colour that gives `target` when drawn over `background` (8-bit sRGB). */
function alphaOver(target: string, background: string): string {
  const t = new Color(target).to("srgb").coords.map((x) => Math.round((x ?? 0) * 255));
  const b = new Color(background).to("srgb").coords.map((x) => Math.round((x ?? 0) * 255));
  // Each channel needs its own share, towards 255 when the target is lighter there and towards 0
  // when it is darker. The largest share is the lowest alpha that every channel can reach.
  const needed = t.map((x, i) => {
    if (x === b[i]) return 0;
    return x > b[i] ? (x - b[i]) / (255 - b[i]) : (b[i] - x) / b[i];
  });
  const a = Math.min(1, Math.ceil(Math.max(...needed) * 255) / 255);
  if (a === 0) return `${hex(new Color(background))}00`;
  const rgb = t.map((x, i) => Math.min(255, Math.max(0, Math.round(b[i] + (x - b[i]) / a))));
  return `#${[...rgb, Math.round(a * 255)].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

// ── contrast helpers (opaque colours only; alpha is composited by the caller) ──

export function luminance(color: string): number {
  const [r, g, b] = new Color(color).to("srgb").coords.map((x) => Math.min(1, Math.max(0, x ?? 0)));
  const f = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Perceptual distance (CIEDE2000) between two colours. Used to say how far a step moved from the input. */
export function deltaE(a: string, b: string): number {
  return new Color(a).deltaE(new Color(b), "2000");
}

export function mixSrgb(a: string, b: string, weightA: number): string {
  const ca = new Color(a).to("srgb").coords;
  const cb = new Color(b).to("srgb").coords;
  return hex(
    new Color(
      "srgb",
      [0, 1, 2].map((i) => (ca[i] ?? 0) * weightA + (cb[i] ?? 0) * (1 - weightA)) as [
        number,
        number,
        number,
      ],
    ),
  );
}

/** Seeds of the chart series. `brand`: hues spread from the brand hue. `categorical`: a fixed set. `custom`: the five given colours. */
export function chartSeeds(
  source: "brand" | "categorical" | "custom",
  brand: string,
  custom: string[],
): string[] {
  if (source === "categorical") return ["#2563eb", "#0d9488", "#ea580c", "#7c3aed", "#e11d48"];
  if (source === "custom") return custom.slice(0, 5);
  const b = new Color(brand).to("oklch");
  const hue = Number.isNaN(b.coords[2]) ? 250 : b.coords[2];
  const chroma = Math.max(0.12, Math.min(0.19, b.coords[1] ?? 0.15));
  const offsets = [0, 150, 205, 60, 290];
  return offsets.map((o, i) =>
    i === 0 && (b.coords[1] ?? 0) > 0.04
      ? hex(b)
      : hex(new Color("oklch", [0.62, chroma, (hue + o) % 360])),
  );
}
