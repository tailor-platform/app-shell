// Which features the editor offers.
//
// Two features write values outside AppShell's theme template (the sidebar
// colour, and the output for the proposed scales). This file is the one place
// that says whether an editor offers them: the controls read `Offered` to
// decide what to show, and every theme input the editor holds passes
// `restrict`, so a feature that is not offered cannot reach the exported file
// through a shared link, Random or a preset either.
import {
  BRAND_ROLE_TOKENS,
  MODES,
  SIDEBAR_EXTRA_TOKENS,
  type Assignment,
  type ThemeInput,
  type TokenName,
} from "../engine/model.ts";

/**
 * Features that write values outside AppShell's theme template. The code stays; the editor offers one only when the address asks for it.
 * "proposed-output" also covers the brand roles, which only that output exports: their scene in the preview, and their
 * groups in Variables and Checks, and their overrides in the input. The preview reads the same `offer` from its own address for that scene.
 */
export const HELD = ["sidebar-colour", "proposed-output"] as const;
export type Held = (typeof HELD)[number];
export type Offered = ReadonlySet<Held>;

/** From the studio's address: /theme/?offer=sidebar-colour&offer=proposed-output . Unknown names are ignored. */
export function offeredFrom(search: string): Offered {
  const asked = new URLSearchParams(search).getAll("offer");
  return new Set(HELD.filter((name) => asked.includes(name)));
}

/** The input without its overrides of these tokens, in both modes. The same object when it has none. */
function withoutOverrides(input: ThemeInput, tokens: readonly TokenName[]): ThemeInput {
  if (!MODES.some((mode) => tokens.some((token) => input.overrides[mode][token] !== undefined)))
    return input;
  const without = (assignment: Assignment): Assignment => {
    const out = { ...assignment };
    for (const token of tokens) delete out[token];
    return out;
  };
  return {
    ...input,
    overrides: { light: without(input.overrides.light), dark: without(input.overrides.dark) },
  };
}

/** The input the editor works with. A held feature that is not offered reads its default. Returns the same object when nothing changes. */
export function restrict(input: ThemeInput, offered: Offered): ThemeInput {
  let out = input;
  if (!offered.has("proposed-output")) {
    if (out.target !== "current") out = { ...out, target: "current" };
    // Variables does not list the brand roles then, so an override from a shared link would count there with no row to show it.
    out = withoutOverrides(out, BRAND_ROLE_TOKENS);
  }
  if (!offered.has("sidebar-colour")) {
    if (out.sidebarStyle !== "neutral") out = { ...out, sidebarStyle: "neutral" };
    // The export writes its coloured-sidebar section whenever one of these tokens has a value, and a
    // shared link can carry an override of one next to a neutral sidebar.
    out = withoutOverrides(out, SIDEBAR_EXTRA_TOKENS);
  }
  return out;
}
