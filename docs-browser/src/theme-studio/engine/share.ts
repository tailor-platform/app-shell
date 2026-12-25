// The theme input as a URL-safe string, and the one place where an input
// from outside (a shared link, a typed value) is checked. A link is written
// by someone else, so nothing in it reaches the CSS without passing here.
import Color from "colorjs.io";
import {
  ALIAS_TOKENS,
  BRAND_ROLE_TOKENS,
  BRAND_TOKENS,
  CHART_TOKENS,
  DEFAULT_INPUT,
  MODES,
  NEUTRAL_FAMILIES,
  SHELL_TOKENS,
  SIDEBAR_EXTRA_TOKENS,
  SIDEBAR_STYLES,
  SURFACE_CHOICES,
  SYSTEM_TOKENS,
  type Assignment,
  type Ref,
  type Surfaces,
  type ThemeInput,
  type TokenName,
} from "./model.ts";

/** Bumped when the shape of ThemeInput changes in a way old links cannot be read as. */
export const SHARE_VERSION = 1;

const PRIMITIVE_REF =
  /^(gray-(50|100|200|300|400|500|600|700|800|900|950)|white(-a([1-9]|1[0-2]))?|black-a([1-9]|1[0-2])|brand-(a?([1-9]|1[0-2])|contrast))$/;
const TOKENS = new Set<string>([
  ...BRAND_TOKENS,
  ...SYSTEM_TOKENS,
  ...ALIAS_TOKENS,
  ...SIDEBAR_EXTRA_TOKENS,
  ...CHART_TOKENS,
  ...SHELL_TOKENS,
  ...BRAND_ROLE_TOKENS,
]);

export const isHex = (value: unknown): value is string =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

/**
 * A colour from outside, rewritten by our own serialiser: "#rrggbb", or
 * "rgba(r, g, b, a)" when it is translucent. null when the text is not a
 * colour. The text itself never reaches the CSS, only this rewritten form,
 * so nothing a parser tolerates (unmatched brackets, odd spacing) gets through.
 */
export function parseColour(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 64 || !/^[#a-z0-9(),.%/\s-]+$/i.test(value))
    return null;
  let depth = 0;
  for (const ch of value) {
    if (ch === "(") depth++;
    else if (ch === ")" && --depth < 0) return null;
  }
  if (depth !== 0) return null;
  try {
    const c = new Color(value).to("srgb").toGamut({ method: "clip" });
    const alpha = Math.round(Math.min(1, Math.max(0, c.alpha ?? 1)) * 1000) / 1000;
    if (alpha >= 1) return c.toString({ format: "hex", collapse: false });
    const [r, g, b] = c.coords.map((x) => Math.round(Math.min(1, Math.max(0, x ?? 0)) * 255));
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  } catch {
    return null;
  }
}

/** A value for a token: a scale step as it is, or a colour in the fixed form. null when it is neither. */
export function parseRef(value: unknown): Ref | null {
  if (typeof value === "string" && PRIMITIVE_REF.test(value)) return value;
  return parseColour(value);
}

export const isRef = (value: unknown): boolean => parseRef(value) !== null;

/** The name ends up in a file name and in a CSS comment. */
export const cleanName = (value: unknown): string =>
  (typeof value === "string" ? value : "").replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 40);

const oneOf = <T>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" ? (value as Record<string, unknown>) : {};

/** Field by field: a valid value is kept, anything else falls back to the default for that field. */
export function normalizeInput(raw: unknown): ThemeInput {
  const r = record(raw);
  const d = DEFAULT_INPUT;
  const surfaces = record(r.surfaces);
  const solid = record(r.solid);
  const overrides = record(r.overrides);
  const out: ThemeInput = {
    name: cleanName(r.name) || d.name,
    target: oneOf(r.target, ["current", "proposed"] as const, d.target),
    neutral: oneOf(r.neutral, NEUTRAL_FAMILIES, d.neutral),
    neutralTint:
      typeof r.neutralTint === "number" && r.neutralTint >= 0 && r.neutralTint <= 2
        ? r.neutralTint
        : d.neutralTint,
    brand: isHex(r.brand) ? r.brand : d.brand,
    surfaces: { light: { ...d.surfaces.light }, dark: { ...d.surfaces.dark } },
    sidebarStyle: oneOf(r.sidebarStyle, SIDEBAR_STYLES, d.sidebarStyle),
    borderStrength: oneOf(r.borderStrength, [1, 2, 3] as const, d.borderStrength),
    tint: oneOf(r.tint, ["neutral", "brand"] as const, d.tint),
    shell: typeof r.shell === "boolean" ? r.shell : d.shell,
    radius: typeof r.radius === "number" && r.radius >= 0 && r.radius <= 2 ? r.radius : d.radius,
    chart: oneOf(r.chart, ["brand", "categorical", "custom"] as const, d.chart),
    chartSeeds: d.chartSeeds.map((fallback, i) =>
      Array.isArray(r.chartSeeds) && isHex(r.chartSeeds[i]) ? r.chartSeeds[i] : fallback,
    ),
    solid: { light: d.solid.light, dark: d.solid.dark },
    onSolid: oneOf(r.onSolid, ["auto", "white"] as const, d.onSolid),
    overrides: { light: {}, dark: {} },
  };
  for (const mode of MODES) {
    const s = record(surfaces[mode]);
    for (const key of ["page", "card", "sidebar"] as (keyof Surfaces)[])
      out.surfaces[mode][key] = oneOf(s[key], SURFACE_CHOICES[mode][key], d.surfaces[mode][key]);
    out.solid[mode] = oneOf(solid[mode], ["brand", "contrast"] as const, d.solid[mode]);
    const clean: Assignment = {};
    for (const [token, raw] of Object.entries(record(overrides[mode]))) {
      const ref = parseRef(raw);
      if (TOKENS.has(token) && ref !== null) clean[token as TokenName] = ref;
    }
    out.overrides[mode] = clean;
  }
  return out;
}

export const encodeInput = (input: ThemeInput): string =>
  btoa(encodeURIComponent(JSON.stringify({ v: SHARE_VERSION, input })));

/** null when the string is not a link this version can read. */
export function decodeInput(raw: string | null | undefined): ThemeInput | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(decodeURIComponent(atob(raw)));
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    const parsed = data as Record<string, unknown>;
    if ("v" in parsed) return parsed.v === SHARE_VERSION ? normalizeInput(parsed.input) : null;
    return normalizeInput(parsed); // links made before the version field
  } catch {
    return null;
  }
}
