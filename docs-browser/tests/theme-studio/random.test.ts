import assert from "node:assert/strict";
import { test } from "node:test";

import Color from "colorjs.io";

import {
  DEFAULT_INPUT,
  MODES,
  type ThemeInput,
  type TokenName,
} from "../../src/theme-studio/engine/model.ts";
import { randomize, type Locks } from "../../src/theme-studio/engine/random.ts";
import { contrast, mixSrgb } from "../../src/theme-studio/engine/scales.ts";
import { normalizeInput } from "../../src/theme-studio/engine/share.ts";
import { buildTheme, resolveRef } from "../../src/theme-studio/engine/theme.ts";

const OPEN: Locks = { neutral: false, brand: false, surfaces: false, style: false };

/** A fixed sequence (mulberry32), so a failure can be repeated. */
function sequence(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function run(count: number, locks = OPEN): ThemeInput[] {
  const random = sequence(1);
  const out: ThemeInput[] = [];
  let input = DEFAULT_INPUT;
  for (let i = 0; i < count; i++) out.push((input = randomize(input, locks, random)));
  return out;
}

test("every random theme is one the controls can make: a shared link keeps it unchanged", () => {
  for (const input of run(300)) assert.deepEqual(normalizeInput(input), input);
});

test("random themes keep the contrast rules", () => {
  for (const input of run(150)) {
    const theme = buildTheme(input);
    for (const mode of MODES) {
      const color = (token: TokenName) => resolveRef(theme, mode, theme.assign[mode][token]);
      const label = `${mode} ${input.brand}`;
      assert.ok(contrast(color("primary-foreground"), color("primary")) >= 4.5, label);
      assert.ok(contrast(color("primary"), color("card")) >= 3, label);
      assert.ok(contrast(color("foreground"), color("card")) >= 4.5, label);
      // With the shell gradient the page is transparent, and muted text sits on the gradient's strongest stop.
      const page = input.shell
        ? mixSrgb(color("shell-gradient-base"), color("shell-gradient-tint"), 0.55)
        : color("background");
      assert.ok(contrast(color("muted-foreground"), page) >= 4.5, `muted text, ${label}`);
    }
  }
});

test("the primary Button has white text unless the brand colour is bright", () => {
  for (const input of run(150)) {
    const lightness = new Color(input.brand).to("oklch").coords[0];
    if (lightness > 0.73) continue;
    const theme = buildTheme(input);
    for (const mode of MODES) {
      const color = (token: TokenName) => resolveRef(theme, mode, theme.assign[mode][token]);
      const label = `${mode} ${input.brand}`;
      assert.equal(color("primary-foreground").toLowerCase(), "#ffffff", label);
      // WCAG rates black on a mid tone higher than it reads. APCA does not: 60 is its floor for a label.
      const lc = new Color(color("primary")).contrast(new Color("#ffffff"), "APCA");
      assert.ok(Math.abs(lc) >= 60, label);
    }
  }
});

test("random brand colours reach from near black to bright, and from gray to vivid", () => {
  const colours = run(300).map((input) => new Color(input.brand).to("oklch").coords);
  const lightness = colours.map(([l]) => l);
  const chroma = colours.map(([, c]) => c);
  assert.ok(Math.min(...lightness) < 0.3 && Math.max(...lightness) > 0.8);
  assert.ok(Math.min(...chroma) < 0.03 && Math.max(...chroma) > 0.2);
});

test("a lock keeps its group", () => {
  const before = DEFAULT_INPUT;
  const kept = {
    brand: ["brand", "solid", "onSolid"],
    neutral: ["neutral", "neutralTint"],
    surfaces: ["surfaces", "borderStrength", "sidebarStyle"],
    style: ["tint", "shell", "radius", "chart", "chartSeeds"],
  } as const;
  for (const [lock, fields] of Object.entries(kept)) {
    for (const input of run(20, { ...OPEN, [lock]: true }))
      for (const field of fields) assert.deepEqual(input[field], before[field], `${lock} ${field}`);
  }
});
