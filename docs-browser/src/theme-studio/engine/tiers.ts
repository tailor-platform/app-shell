// How AppShell classes its own tokens, and where the values of an exported
// file fall. AppShell draws the line in themes/_template.css: the sections a
// palette sets, and a DO NOT SET list. themes/default.css says which tokens
// exist at all. Both files are passed in as text, so the same code runs in
// the studio (Vite `?raw`) and in Node (tests, scripts).

export const TIERS = [
  "theme",
  "inherit",
  "internal",
  "intent",
  "unlisted",
  "new",
  "tailwind",
] as const;
/**
 * theme: a token the template declares (a palette sets it).
 * inherit: on the template's DO NOT SET list.
 * internal: a colour scale step (`--primitive-*`), also on that list.
 * intent: a status role; the template says to override it only to recolour the status components.
 * unlisted: in default.css, on neither list.
 * new: not in AppShell.
 * tailwind: one of Tailwind's own theme values. AppShell says nothing about these.
 */
export type Tier = (typeof TIERS)[number];

export interface AppShellTokens {
  /** token -> the template section that declares it (BRAND, SHELL GRADIENT, SYSTEM, PALETTE) */
  section: Map<string, string>;
  /** the DO NOT SET list as written, e.g. `--ring`, `--sidebar-*` */
  doNotSet: string[];
  /** every token default.css defines */
  inDefault: Set<string>;
}

const DECLARATION = /^\s*(--[a-z0-9-]+)\s*:/;

export function readAppShell(template: string, defaults: string): AppShellTokens {
  const section = new Map<string, string>();
  let current = "";
  for (const line of template.split("\n")) {
    const head = line.match(/──\s*\d\.\s*([A-Z ]+?)\s*(?:\(|—|──)/);
    if (head) current = head[1].trim();
    const decl = line.match(DECLARATION);
    if (decl && current) section.set(decl[1], current);
  }
  const list = template.slice(template.indexOf("DO NOT SET"), template.indexOf("The colour roles"));
  const doNotSet = [...list.matchAll(/--[a-z-]+\*?/g)].map((m) => m[0]);
  const inDefault = new Set(
    [...defaults.matchAll(new RegExp(DECLARATION.source, "gm"))].map((m) => m[1]),
  );
  return { section, doNotSet, inDefault };
}

const INTENT_ROLE = /^--(info|success|warning|danger|neutral)-[a-z-]+$/;
const TAILWIND =
  /^--(spacing|text-|breakpoint-|container-|color-|font-|leading-|tracking-|ease-|animate-|default-)/;

export function tierOf(name: string, appShell: AppShellTokens): Tier {
  if (appShell.section.has(name)) return "theme";
  if (TAILWIND.test(name)) return "tailwind";
  if (!appShell.inDefault.has(name)) return "new";
  if (name.startsWith("--primitive-")) return "internal";
  if (
    appShell.doNotSet.some((p) => (p.endsWith("*") ? name.startsWith(p.slice(0, -1)) : name === p))
  )
    return "inherit";
  if (INTENT_ROLE.test(name)) return "intent";
  return "unlisted";
}

export interface Breakdown {
  /** names set on :root / :root.dark, by class (a name set in both modes is listed once) */
  root: Record<Tier, string[]>;
  /** values set under another selector, i.e. by AppShell's markup */
  scoped: { selector: string; names: string[] }[];
  /** selectors of rules that set no custom property (the shell gradient's structure) */
  otherRules: string[];
  /** tokens the template declares that the file does not set */
  notWritten: string[];
}

export function breakdown(css: string, appShell: AppShellTokens): Breakdown {
  const root = Object.fromEntries(TIERS.map((t) => [t, [] as string[]])) as Record<Tier, string[]>;
  const scoped = new Map<string, string[]>();
  const otherRules: string[] = [];
  const add = (list: string[], name: string) => {
    if (!list.includes(name)) list.push(name);
  };
  for (const rule of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = rule[1].trim().replace(/\s+/g, " ");
    const names = [...rule[2].matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]);
    if (!names.length) {
      add(otherRules, selector);
    } else if (/^:root(\.dark)?$/.test(selector)) {
      for (const name of names) add(root[tierOf(name, appShell)], name);
    } else {
      // the same rule in light and dark is one entry
      const key = selector.replace(/:root(\.dark)? /g, "");
      const list = scoped.get(key) ?? [];
      for (const name of names) add(list, name);
      scoped.set(key, list);
    }
  }
  const written = new Set(root.theme);
  return {
    root,
    scoped: [...scoped].map(([selector, names]) => ({ selector, names })),
    otherRules,
    notWritten: [...appShell.section.keys()].filter((name) => !written.has(name)),
  };
}

/**
 * Names that differ only in a trailing step number become one entry:
 * `--primitive-brand-1` … `-12` is `--primitive-brand-*` with count 12.
 * Groups of one or two stay as they are.
 */
export function groupNames(names: string[]): { name: string; count: number }[] {
  const groups = new Map<string, string[]>();
  for (const n of names) {
    const key = n.replace(/-a?\d+$/, (step) => (step.includes("a") ? "-a*" : "-*"));
    groups.set(key, [...(groups.get(key) ?? []), n]);
  }
  return [...groups].flatMap(([key, list]) =>
    list.length > 2
      ? [{ name: key, count: list.length }]
      : list.map((name) => ({ name, count: 1 })),
  );
}
