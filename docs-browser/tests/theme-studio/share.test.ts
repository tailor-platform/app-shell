// A shared link is written by someone else. These tests state what comes out
// of one, whatever went in.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_INPUT, type ThemeInput } from "../../src/theme-studio/engine/model.ts";
import {
  cleanName,
  decodeInput,
  encodeInput,
  isRef,
  SHARE_VERSION,
} from "../../src/theme-studio/engine/share.ts";
import { buildTheme } from "../../src/theme-studio/engine/theme.ts";

const pack = (value: unknown) => btoa(encodeURIComponent(JSON.stringify(value)));

test("a link opens with the same input it was made from", () => {
  const input: ThemeInput = {
    ...DEFAULT_INPUT,
    name: "Acme 2",
    target: "proposed",
    neutral: "brand",
    neutralTint: 1.5,
    sidebarStyle: "inverse",
    chart: "custom",
    chartSeeds: ["#111111", "#222222", "#333333", "#444444", "#555555"],
    brand: "#0d9488",
    tint: "brand",
    shell: true,
    radius: 1,
    solid: { light: "contrast", dark: "brand" },
    overrides: { light: { primary: "brand-10", border: "#cccccc" }, dark: { ring: "brand-8" } },
  };
  assert.deepEqual(decodeInput(encodeInput(input)), input);
});

test("text that is not a link gives nothing", () => {
  for (const raw of ["", "not base64 !!", pack("a string"), pack(42), pack(null), pack([1, 2])])
    assert.equal(decodeInput(raw), null, raw);
});

test("a link from a newer version is not guessed at", () => {
  assert.equal(decodeInput(pack({ v: SHARE_VERSION + 1, input: DEFAULT_INPUT })), null);
});

test("a link made before the version field still opens, with defaults for fields it does not have", () => {
  const { target: _target, ...old } = DEFAULT_INPUT;
  const out = decodeInput(pack({ ...old, brand: "#e11d48" }));
  assert.equal(out?.brand, "#e11d48");
  assert.equal(out?.target, DEFAULT_INPUT.target);
});

test("a wrong value falls back to the default for that field only", () => {
  const out = decodeInput(
    pack({
      v: SHARE_VERSION,
      input: {
        ...DEFAULT_INPUT,
        brand: "red",
        neutral: "mauve",
        radius: 99,
        tint: "brand",
        surfaces: { light: { page: "gray-950" } },
      },
    }),
  );
  assert.equal(out?.brand, DEFAULT_INPUT.brand);
  assert.equal(out?.neutral, DEFAULT_INPUT.neutral);
  assert.equal(out?.radius, DEFAULT_INPUT.radius);
  assert.equal(out?.tint, "brand");
  assert.equal(
    decodeInput(pack({ v: SHARE_VERSION, input: { ...DEFAULT_INPUT, sidebarStyle: "rainbow" } }))
      ?.sidebarStyle,
    DEFAULT_INPUT.sidebarStyle,
  );
  assert.deepEqual(out?.surfaces, DEFAULT_INPUT.surfaces);
});

test("a link cannot put anything but a colour or a step into the CSS", () => {
  const hostile = {
    v: SHARE_VERSION,
    input: {
      ...DEFAULT_INPUT,
      target: "proposed",
      name: "x */ body { display: none } /*",
      overrides: {
        light: {
          primary: "red; } body { display: none",
          card: "url(https://example.com/x)",
          border: "var(--secret)",
          "not-a-token": "#000000",
          accent: "#123456",
        },
        dark: {},
      },
    },
  };
  const out = decodeInput(pack(hostile))!;
  assert.deepEqual(out.overrides.light, { accent: "#123456" });
  const css = buildTheme(out).css;
  assert.doesNotMatch(css, /display: none|example\.com|--secret/);
  assert.equal(
    css.split("*/").length,
    css.split("/*").length,
    "every comment that opens also closes, and none closes early",
  );
});

test("a colour whose brackets do not match is not a value, because it would swallow the declarations after it", () => {
  for (const bad of [
    "rgb((1 2 3)",
    "rgb(1(2 3)",
    "oklch(0.5 0.1 30))",
    "rgb(1 2 3",
    "rgb 1 2 3)",
    ")#000000(",
  ])
    assert.ok(!isRef(bad), bad);
  const out = decodeInput(
    pack({
      v: SHARE_VERSION,
      input: {
        ...DEFAULT_INPUT,
        overrides: { light: { primary: "rgb((1 2 3)" }, dark: { card: "oklch(0.5 0.1 30))" } },
      },
    }),
  )!;
  assert.deepEqual(out.overrides, { light: {}, dark: {} });
});

test("a colour from outside is rewritten in one fixed form before it is kept", () => {
  const out = decodeInput(
    pack({
      v: SHARE_VERSION,
      input: {
        ...DEFAULT_INPUT,
        overrides: { light: { primary: "RGB( 255 0 0 )", border: "rgba(0,0,0,0.1)" }, dark: {} },
      },
    }),
  )!;
  assert.equal(out.overrides.light.primary, "#ff0000");
  assert.match(out.overrides.light.border as string, /^rgba\(0, 0, 0, 0\.1\)$/);
});

test("what counts as a value for a token", () => {
  for (const ok of [
    "brand-9",
    "brand-a3",
    "brand-contrast",
    "gray-950",
    "white",
    "white-a2",
    "black-a12",
    "#4f46e5",
    "rgba(0, 0, 0, 0.1)",
    "oklch(0.6 0.2 250)",
  ])
    assert.ok(isRef(ok), ok);
  for (const bad of [
    "brand-13",
    "gray-150",
    "white-a13",
    "blue-9",
    "",
    "var(--x)",
    "url(x)",
    "red;",
    42,
    null,
  ])
    assert.ok(!isRef(bad), String(bad));
});

test("a name keeps letters, digits, spaces and . _ - only", () => {
  assert.equal(cleanName("Acme 2.0_theme-x"), "Acme 2.0_theme-x");
  assert.equal(cleanName("a*/b<c>"), "abc");
  assert.equal(cleanName("ブランド"), "ブランド");
  assert.equal(cleanName(null), "");
});
