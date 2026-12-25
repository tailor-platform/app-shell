// Colour pairs the audit measures. The first group is the same list as
// the survey of the earlier theme generator used, so numbers are
// comparable. The second group covers the proposed brand roles.
export interface Pair {
  id: string;
  fg: string;
  bg: string;
  page: string;
  min: number;
  kind: "text" | "non-text";
  where: string;
  /** "baseline": also fails in a shipped palette today, so it is an AppShell-wide question, not a theme one. */
  group: "theme" | "baseline" | "brand-role";
  /** "sidebar": measured inside the sidebar, where a coloured sidebar gives some page tokens their own values. */
  scope?: "sidebar";
}

const v = (n: string) => `var(--${n})`;
const mix = (n: string, pct: number) => `color-mix(in oklab, var(--${n}) ${pct}%, transparent)`;
const t = (
  id: string,
  fg: string,
  bg: string,
  page: string,
  where: string,
  group: Pair["group"] = "theme",
): Pair => ({ id, fg, bg, page, min: 4.5, kind: "text", where, group });
const n = (
  id: string,
  fg: string,
  bg: string,
  page: string,
  where: string,
  group: Pair["group"] = "theme",
): Pair => ({ id, fg, bg, page, min: 3, kind: "non-text", where, group });

export const PAIRS: Pair[] = [
  t("foreground on background", v("foreground"), v("background"), v("background"), "page text"),
  t("card-foreground on card", v("card-foreground"), v("card"), v("background"), "card text"),
  t(
    "popover-foreground on popover",
    v("popover-foreground"),
    v("popover"),
    v("background"),
    "menus, popovers",
  ),
  t(
    "primary-foreground on primary",
    v("primary-foreground"),
    v("primary"),
    v("card"),
    "primary Button",
  ),
  t(
    "primary-foreground on primary/90",
    v("primary-foreground"),
    mix("primary", 90),
    v("card"),
    "primary Button hover",
  ),
  t(
    "secondary-foreground on secondary",
    v("secondary-foreground"),
    v("secondary"),
    v("card"),
    "secondary Button, Badge neutral, chip",
  ),
  t(
    "accent-foreground on accent",
    v("accent-foreground"),
    v("accent"),
    v("card"),
    "hover rows, menu highlight",
  ),
  t(
    "foreground on accent",
    v("foreground"),
    v("accent"),
    v("card"),
    "hover with page text (ghost Button, rows)",
  ),
  t(
    "muted-foreground on background",
    v("muted-foreground"),
    v("background"),
    v("background"),
    "secondary text on page",
  ),
  t(
    "muted-foreground on card",
    v("muted-foreground"),
    v("card"),
    v("background"),
    "secondary text on card",
  ),
  t(
    "muted-foreground on muted",
    v("muted-foreground"),
    v("muted"),
    v("card"),
    "secondary text on subtle fill",
  ),
  t("foreground on muted", v("foreground"), v("muted"), v("card"), "text on subtle fill"),
  t(
    "primary on background",
    v("primary"),
    v("background"),
    v("background"),
    "text-primary on page (links, active tab)",
  ),
  t("primary on card", v("primary"), v("card"), v("background"), "text-primary on card"),
  t("primary on primary/10", v("primary"), mix("primary", 10), v("card"), "active default Tab"),
  t(
    "sidebar-foreground on sidebar",
    v("sidebar-foreground"),
    v("sidebar"),
    v("background"),
    "sidebar text",
  ),
  {
    ...t(
      "primary on sidebar",
      v("primary"),
      v("sidebar"),
      v("sidebar"),
      "text-primary inside the sidebar (links an app puts there)",
    ),
    scope: "sidebar",
  },
  t(
    "sidebar-accent-foreground on sidebar-accent",
    v("sidebar-accent-foreground"),
    v("sidebar-accent"),
    v("sidebar"),
    "sidebar active item",
  ),
  t(
    "sidebar-primary-foreground on sidebar-primary",
    v("sidebar-primary-foreground"),
    v("sidebar-primary"),
    v("sidebar"),
    "sidebar brand mark",
  ),
  t(
    "neutral-contrast on neutral-solid-hover",
    v("neutral-contrast"),
    v("neutral-solid-hover"),
    v("card"),
    "neutral solid hover (not read by a component yet)",
  ),
  t(
    "neutral-text on neutral-surface",
    v("neutral-text"),
    v("neutral-surface"),
    v("card"),
    "Badge subtle-neutral",
  ),
  t(
    "neutral-text on neutral-surface-hover",
    v("neutral-text"),
    v("neutral-surface-hover"),
    v("card"),
    "Badge subtle-neutral hover",
  ),
  ...["info", "success", "warning", "danger"].flatMap((i) => [
    t(
      `${i}-text on ${i}-surface over card`,
      v(`${i}-text`),
      v(`${i}-surface`),
      v("card"),
      `Badge subtle-${i}, Alert`,
    ),
    t(
      `${i}-text on ${i}-surface over background`,
      v(`${i}-text`),
      v(`${i}-surface`),
      v("background"),
      `Badge subtle-${i} on page`,
    ),
  ]),
  n(
    "ring on background",
    v("ring"),
    v("background"),
    v("background"),
    "focus ring on page",
    "baseline",
  ),
  n("ring on card", v("ring"), v("card"), v("background"), "focus ring on card", "baseline"),
  n(
    "primary on card (fill)",
    v("primary"),
    v("card"),
    v("background"),
    "primary Button fill, Checkbox checked",
  ),
  n("input on card", v("input"), v("card"), v("background"), "form control border", "baseline"),
  n("danger-solid on card", v("danger-solid"), v("card"), v("background"), "invalid input border"),
  ...[1, 2, 3, 4, 5].map((i) =>
    n(`chart-${i} on card`, v(`chart-${i}`), v("card"), v("background"), "chart series"),
  ),

  t(
    "brand-text on background",
    v("brand-text"),
    v("background"),
    v("background"),
    "brand text on page (proposed role)",
    "brand-role",
  ),
  t(
    "brand-text on card",
    v("brand-text"),
    v("card"),
    v("background"),
    "brand text on card (proposed role)",
    "brand-role",
  ),
  t(
    "brand-text on brand-surface",
    v("brand-text"),
    v("brand-surface"),
    v("card"),
    "active Tab / tinted Badge (proposed role)",
    "brand-role",
  ),
  t(
    "brand-contrast on brand-solid",
    v("brand-contrast"),
    v("brand-solid"),
    v("card"),
    "primary Button (proposed role)",
    "brand-role",
  ),
  t(
    "brand-contrast on brand-solid-hover",
    v("brand-contrast"),
    v("brand-solid-hover"),
    v("card"),
    "primary Button hover (proposed role)",
    "brand-role",
  ),
];
