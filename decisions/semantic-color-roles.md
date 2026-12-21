# Decision: hue scales and semantic colour roles under `--status-*` and `--alert-*`

> Status: **Decided for the first step. Hue scales and semantic roles are added; `--status-*` and hue `--alert-*` alias the roles; Badge, Alert, CsvImporter and MetricCard read the roles.**
> Scope: `packages/core/src/assets/themes/default.css` (hue scales, gray scale, roles, aliases), the Tailwind bridge, and the components that read the roles: Badge, Alert, CsvImporter, MetricCard. `--destructive` and the theme accent scales are not part of this step.

## Context

`--status-*` and `--alert-*` define the same intents (success, warning, error, info) twice, with different values. Neither has a contrast threshold, and some shipped pairs fail WCAG 1.4.3 (white text on the amber warning Badge, for example). Soft backgrounds and borders were built with `color-mix(... 10%, transparent)` per component, with no shared alpha scale.

Tracking issues (tailor-inc/platform-planning):

- #1394 alpha scale for soft backgrounds and borders (primary)
- #1891 `--status-*` and `--alert-*` double-define the same intents
- #1892 no contrast thresholds; shipping pairs fail WCAG 1.4.3
- #1429 status colours are hard to tell apart under colour vision deficiency. This step does not solve it: labels still carry the meaning.

## Decision

### Hue scales (internal)

One gray scale and four hues. Each hue has 12 steps, 12 alpha steps and a contrast colour, for light (`:root`) and dark (`.dark`):

`--primitive-{blue|green|amber|red}-{1..12}`, `--primitive-{hue}-a{1..12}`, `--primitive-{hue}-contrast`

Gray is the Tailwind `neutral` family, `--primitive-gray-{50..950}`, declared once because it is the same in both modes. It is not generated with Radix: the default palette already used these exact values (`#0a0a0a`, `#737373`, `#e5e5e5`, `#fafafa`, `#a3a3a3`), and the Radix generator cannot produce them. In the default palette `--foreground`, `--muted-foreground`, `--border` and `--input` read gray steps (light 950 / 500 / 200 / 200, dark 50 / 400 for the two text tokens). Dark `--border` and `--input` stay translucent white, and all surfaces stay literal: they are theme inputs, not scale steps. No default value changes. cream and bloom keep their own values; a theme can later pick another family (slate for their navy ink). Gray has no alpha steps.

They are not bridged to Tailwind. Consumers use the semantic roles, not steps. The `--primitive-` prefix keeps the two layers readable as primitive then semantic, and avoids collisions with a consumer's own copy of Radix Colors. It is not `--palette-` because "palette" already names the theme files (default, cream, bloom). The role tokens have no prefix. The existing `--semantic-shadow-*` tokens are a different kind of token and are not part of this set.

### Semantic roles (public, bridged)

`--{info|success|warning|danger|neutral}-{role}`, bridged as `--color-{intent}-{role}` (5 intents x 8 roles = 40 utilities such as `bg-info-solid`).

| role          | hue source                      | neutral source                |
| ------------- | ------------------------------- | ----------------------------- |
| surface       | a3                              | `var(--muted)`                |
| surface-hover | a4                              | `var(--accent)`               |
| border        | a6                              | `var(--border)`               |
| solid         | 9                               | `var(--secondary)`            |
| solid-hover   | 10                              | `var(--accent)`               |
| text          | 11 (warning: 12 light, 11 dark) | `var(--foreground)`           |
| contrast      | contrast                        | `var(--secondary-foreground)` |
| indicator     | 9                               | `var(--muted-foreground)`     |

The full set is bridged, including roles no component uses yet (neutral solid roles, hue `border`), so the set is one coherent vocabulary and `--alert-*` can alias every role.

Adding a role or an intent touches four places in one commit: `default.css` (both the `:root, .dark` block and, if the role has a per-mode exception, the `.dark` rule), `theme.bridge.css`, the pinned counts in `theme-bridge.test.ts`, and the roles table in `docs-src/concepts/styling-theming.docs.outline.md`. The docs table is hand-written; only the bridge count is checked by a test.

The roles and the aliases are declared for `:root, .dark`, so a nested `.dark` wrapper resolves them against its own scales. The only per-mode override is `--warning-text` (step 12 in light, step 11 in dark).

### Aliases

- `--status-default | neutral | completed | attention | danger` alias the neutral indicator and the info, success, warning and danger `solid` roles. `--status-default` therefore follows `--muted-foreground` instead of the fixed `#737373` it had: `#a3a3a3` in dark default, and translucent ink in cream and bloom.
- `--alert-{success,warning,error,info}-{background,border,foreground}` alias `surface`, `border` and `text` (`error` reads the `danger` intent).
- `--alert-{h}-foreground-muted` aliases `--alert-{h}-foreground` at full strength. The first plan used 85% of the text colour; over the surface that is 4.26:1 (info), 3.78:1 (success) and 4.23:1 (danger) in light mode, and no opacity below about 97% passes. Keeping the alias on `--alert-{h}-foreground` also keeps the override chain: a consumer who overrides the foreground gets a matching description.
- `--alert-neutral-*` keeps its values, expressed through the neutral roles.

### Badge

Filled, subtle and outline-dot variants read the semantic roles with `astw:` utilities. `default` and `neutral` are unchanged.

### Contrast contract

A unit test (`semantic-contrast.test.ts`) computes contrast from `default.css` for light and dark and asserts at least 4.5:1 for: `contrast` on `solid` and on `solid-hover`; `text` on `surface`; the alert foreground and description on the alert background. The last two are checked over `--card` and `--background`.

Not guaranteed:

- Hover surfaces. Light-mode text on `surface-hover` is 4.22:1 (danger, over both pages), 4.34:1 (success over `--background`) and 4.51:1 (success over `--card`). Subtle Badge hover can fall below 4.5:1 for danger and success. The test holds `text` on `surface-hover` at a floor of 4.2:1 so it cannot get worse unnoticed. This is a floor, not a pass. The step is kept on purpose; see the update of 2026-10-30 below.
- The `cream` and `bloom` palettes and their tinted shell backgrounds (for example `text` on `surface` over the bloom light shell `#efe8ff` is 4.16:1 for success and 4.15:1 for danger).
- The neutral intent, which keeps the pre-existing system tokens.
- Warning `solid` against the card as a fill: 2.15:1 in light mode. `--status-attention` is unchanged (`#f59e0b`), so `text-status-attention` is still low contrast on light surfaces. CsvImporter now uses the warning text role instead.

## Provenance

Seeds: blue `#2563eb` (Tailwind blue-600), green `#15803d` (green-700), amber `#f59e0b` (amber-500), red `#dc2626` (red-600). Each is the lightest Tailwind step with white text at 4.5:1 or more; amber is the documented exception, and its `contrast` colour is pinned to the light step 12 `#4f3515` in both modes (dark text on a bright solid). Scales come from Radix `generateRadixColors` with gray `#737373` and backgrounds `#fafafa` (light) and `#0a0a0a` (dark), generated by `primitive-lab-gen/gen.ts`. The values in `default.css` are copied from its output without edits.

The "alpha" steps are translucent only where the generator could express them. In light mode, warning a3, a4 and a6, info a6 and danger a4 are opaque 6-digit hex. So the warning surface, surface-hover and border, the info border and the danger surface-hover do not blend with a tinted parent. Dark mode has no opaque values among a3, a4 and a6. Fixing the generator is a later step.

## Target shape

This step is the status part of a two-axis palette. The rest is planned as follows, so the roles added here do not need to change later:

| Axis               | Scale                                                                          | Roles                                                                                                                          | Step                           |
| ------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| Status (this step) | `--primitive-{blue,green,amber,red}-*`                                         | `--{info,success,warning,danger}-{role}`                                                                                       | done                           |
| Ink and lines      | `--primitive-gray-*`                                                           | base tokens read it (`--foreground`, `--muted-foreground`, `--border`, `--input`)                                              | done for default; themes later |
| Danger action      | red                                                                            | `--destructive` becomes an alias of `--danger-solid` once its text and border uses move to `--danger-text` / `--danger-border` | done (2026-10-06)              |
| Brand              | an accent scale per theme (bloom and cream read blue, theme-tailor reads cyan) | `--primary`, `--ring` and brand tints read accent steps                                                                        | with the Theme Generator       |

`--status-*` and `--alert-*` stay as aliases for consumer code and are deprecated: the docs and changeset say so, and they are removed in the next major. Shipped components read the roles. An ESLint rule in `@tailor-platform/eslint-plugin-app-shell` that flags the old utilities and offers the role as a fix is a separate change. Update 2026-10-26: that rule is `no-deprecated-tokens`. It is in `recommended` as a warning, because the old names still work until the next major. It names the replacement in the message but does not fix the code, because a tint such as `bg-destructive/10` maps to `bg-danger-surface` only approximately and the result should be checked in light and dark mode. Update 2026-11-05: core's own `.oxlintrc.jsonc` enables the rule as an error, so core cannot use the old names again. A lint rule is used instead of a test that matches the source text, because it reads strings rather than comments and reports in the editor.

The component variant names (`Badge` and `Alert` `error`, Badge `neutral`) are public API and are not renamed here. Aligning them with the intent names (`error` → `danger`) is a breaking change; it is a candidate for the next major, together with removing `--status-*` and `--alert-*`.

## Out of scope

- `--destructive` and `--destructive-foreground` aliasing. Themes override `--destructive`, and it is used as solid, text and border at once, so it needs its own change. Button is untouched.
- Remapping surfaces or other themes onto the gray scale; gray alpha steps.
- Theme accent scales (the brand axis) and the Theme Generator.
- Bridging hue scales to Tailwind.
- New Badge or Alert variants, icons in Badge.
- Semantic-role swatches in the Vite example's then-current color preview.

## Consequences

- Names do not change: `bg-status-*`, `bg-alert-*` and `text-destructive` keep working. Values do.
- `--status-*` are now fill and indicator colours. In dark mode they are step 9 values (`#15803d`, `#dc2626`, `#2563eb`), which are below 4.5:1 as text on the dark card (success 3.57:1, danger 3.71:1, info 3.47:1). CsvImporter text and the custom-components example moved to `text-{intent}-text`. Other consumers that use `text-status-*` in dark mode will see lower contrast.
- Badge `error` and `subtle-error`, and Alert `error`, no longer follow `--destructive`. They use the danger role in both modes. Button and `text-destructive` still follow `--destructive`, so in dark mode a Badge error (`#dc2626`) and a destructive Button (`#f87171`) differ. Consumers who override `--destructive` for Alert or Badge must override `--danger-*` or `--alert-error-*` instead.
- The warning Badge text is dark (`#4f3515`) instead of white.
- Alert description text is the same colour as the Alert title in the default palette.
- Consumers who override `--status-*` or `--alert-*` keep working for their own `bg-status-*` and `bg-alert-*` utilities, which read those tokens. The shipped components (Badge, Alert, CsvImporter, MetricCard — its trend colours were literal `green-600` / `red-600` before) read the roles, not `--status-*` or `--alert-*`. To recolour them, override the roles (`--{intent}-*`); overriding `--status-*` or `--alert-*` no longer changes the components. `--status-*` and `--alert-*` remain for existing consumer code and are not used by components any more.
- cream, bloom and `_template.css` values are not edited. The header comments now list `--{intent}-{role}` among the inherited tokens.

## Update 2026-10-06: danger action

The "Danger action" row of the target shape is done. `--destructive` and `--destructive-foreground` are aliases of `--danger-solid` and `--danger-contrast` in `default.css`, light and dark. This supersedes the first item under "Out of scope" and the Consequences bullet that says Button and `text-destructive` still follow `--destructive`.

- Names stay in 1.x but are deprecated. `--destructive`, `--destructive-foreground` and their utilities (`bg-destructive`, `text-destructive`, `border-destructive`, `text-destructive-foreground`) keep working and will be removed in the next major, the same as `--status-*` and `--alert-*` ([platform-planning#2084](https://github.com/tailor-inc/platform-planning/issues/2084)). Keeping a second name for one colour leaves two vocabularies, and `text-destructive` is below 4.5:1 as text on the dark card. `text-danger-text` is the role to prefer for text. `Button variant="destructive"` is not deprecated yet because there is no `danger` variant to move to; the next major renames it.
- Shipped components read the danger roles directly: text uses `text-danger-text`; invalid borders use `border-danger-solid`; focus rings use `ring-danger-solid/20` (dark `/40`, toolbar `/30`); tints use `bg-danger-surface`; the static error box border uses `border-danger-border`. Nothing in `packages/core/src` uses a `destructive` utility.
- Invalid inputs keep the solid. `border-danger-border` (step a6, 1.67:1 on the card) and step 8 (2.62:1 in light mode) are below the 3:1 non-text minimum. The solid is 4.83:1 in light mode and 3.71:1 in dark mode on the card. A unit test holds the solid at 3:1 or more over `--card` and `--background`.
- Dark `Button variant="destructive"` is a full `#dc2626` fill (it was `#f87171` at 60% opacity). The white text on `#dc2626` is 4.83:1; hover is `--danger-solid-hover` (5.66:1). Radix and Primer use the mode's step 9 at full; shadcn uses `dark:bg-destructive/60`.
- `cream`, `bloom` and `_template.css` no longer set `--destructive` (their values equalled the default). `_template.css` lists it under DO NOT SET. A theme that recolours destructive actions overrides `--danger-solid`.
- Visible changes in the default palette: light `text-destructive` goes from `#dc2626` to `#ce0c17` through `text-danger-text`, and dark from `#f87171` to `#ff9083`; the dark invalid border goes from `#f87171` to `#dc2626`; CsvImporter error cells use `bg-danger-surface`, matching the warning cells (`bg-warning-surface`).
- Outside this repository: `cp-apps/apps/couturier/src/theme-tailor.css` still overrides `--destructive`, and the Theme Generator still emits `destructive` as a constant. Both stop reaching the shipped components until they move to `--danger-*`.

## Update 2026-10-12: default surfaces, white and alpha scales

The default palette's surfaces and brand tokens read scale steps. For the default palette, this supersedes "all surfaces stay literal" and "Gray has no alpha steps" under Hue scales, and the second item under "Out of scope".

- New primitives, declared once with gray because they are the same in both modes: `--primitive-white` and `--primitive-{white,black}-a1` to `-a12`. The alpha values are Radix `whiteA` / `blackA` (0.05, 0.1, 0.15, 0.2, 0.3, then 0.1 steps to 0.9, and 0.95). They are not bridged, like the other primitives.
- In `default.css`, every BRAND and SYSTEM colour with an exact step now reads it. Light: background, sidebar and primary foreground 50, secondary and muted 100, sidebar border 200, primary and secondary foreground 900, the other foregrounds 950, card and popover white. Dark: primary 200, secondary, popover and muted 800, card and primary foreground 900, background and sidebar 950, the other foregrounds 50, border and sidebar border white a2, input white a3. No values change: every token resolves to the same colour as before in light and dark mode.
- White is its own step. The light page is gray 50 and cards are white; putting cards on gray 50 would remove the difference.
- New role `--backdrop`, `var(--primitive-black-a7)` (50%) in both modes, bridged as `bg-backdrop`. `Dialog`, `Sheet` and the CsvImporter drawer use it instead of `bg-black/50`; the value is the same. The name follows the CSS `::backdrop` pseudo-element and the Base UI `Backdrop` part. It is not `overlay`, because `--z-overlay` already names the modal layer, which holds both the backdrop and the popup.
- `--accent`, the shadows and the chart colours stay literal. They have no matching step. `--destructive` reads `--danger-solid` (see Update 2026-10-06).
- `cream`, `bloom` and `_template.css` keep their own literal values. The header comments now list `--backdrop` among the inherited tokens.

## Update 2026-10-24: palettes, literal values and contrast thresholds

Three open points from the remaining-work issue ([platform-planning#2208](https://github.com/tailor-inc/platform-planning/issues/2208)) and the contrast issue ([platform-planning#1892](https://github.com/tailor-inc/platform-planning/issues/1892)) are decided. No colour value changes.

### Status colours are the same in every palette

`cream` and `bloom` do not set the hue roles, and they will not. The info, success, warning and danger roles have the same values in every shipped palette. A palette changes brand and surface colours; a status colour keeps one meaning across products. Material Design 3 treats error the same way: it calls error a static colour that does not change even in dynamic colour schemes. The neutral roles still follow the palette, because they read the system tokens. A palette that needs other status colours overrides the roles (`--{intent}-{role}`), as `_template.css` says.

### Literal values stay literal

`--accent`, `--chart-1` to `--chart-5` and the `--semantic-shadow-*` tokens keep literal values. `DocumentProgressCard` keeps its Tailwind palette colours.

- `--accent` (light `rgb(237, 237, 237)`, dark `rgb(48, 48, 48)`) sits between two gray steps. Moving it to a step changes the hover and selected colour, so it waits for the palette work with the Theme Generator.
- The chart colours and the `DocumentProgressCard` colours are categorical. They tell series apart and carry no status. The `DocumentProgressCard` `color` prop takes colour names (`indigo`, `pink`, `green` and so on), not intents. The semantic roles do not fit them, and the scales have no steps for most of their hues. A shared categorical palette, if one is needed, is a separate axis.
- A shadow is a composite value (offsets, blur and colour), not one colour, so it has no scale step to read.

### Contrast thresholds

AppShell's thresholds are 4.5:1 for text (WCAG 1.4.3) and 3:1 for non-text (WCAG 1.4.11). `tests/browser/semantic-contrast.test.ts` now runs the same checks for `default`, `cream` and `bloom`, in light and dark mode, on `--card` and `--background`. The pairs and the hover floor are unchanged, and all three palettes pass. The styling guide states the thresholds and the exceptions:

- `text` on `surface-hover` stays at the 4.2:1 floor.

**Update 2026-10-30: the hover step stays.** We compared three ways to reach 4.5:1 for `text` on `surface-hover` in light mode: one lighter step for both surfaces (`surface` a2, `surface-hover` a3), a darker text step on hover only (step 12, which needs a new role), and the darker text step in every state (as `warning` already does). We keep a3 and a4. The hover state is short and the text is still above 4.2:1. A lighter step has two costs. The tinted background becomes hard to tell apart from the card: on `--card`, the danger `surface` differs from the card by 1.16:1 with a3, and by 1.06:1 with a2. The hover also becomes harder to see: the two backgrounds differ by 1.16:1 for danger with a3 and a4, and by 1.10:1 with a2 and a3. This does not meet WCAG 1.4.3 for the hover state, so the styling guide lists it as an exception, and the test keeps the 4.2:1 floor.

- In `cream` and `bloom`, the main content area is transparent over the shell gradient. At the top of the bloom light gradient (55% of `--shell-gradient-base`), `text` on `surface` is 4.49:1 for success and 4.48:1 for danger. cream light is 4.68:1 or more. The figure under "Not guaranteed" (4.16:1 over `#efe8ff`) used `--shell-gradient-base` itself, which the gradient covers.
- `warning` `solid` and `indicator` are 2.15:1 against a light card. They are used with a label.
- The neutral intent is not checked. Update 2026-10-30: the test now checks it in every palette and mode. `text` on `surface` and `surface-hover`, and `contrast` on `solid` and `solid-hover`, are at least 4.5:1, so it is no longer an exception.

This supersedes "The `cream` and `bloom` palettes and their tinted shell backgrounds" under "Not guaranteed".

**How the checks run.** The contrast checks run in Chromium with Vitest Browser Mode (#652). The browser resolves the built stylesheet, including aliases, palette overrides, inheritance and alpha, so the tests check the colours that consumers get, and the tests no longer need their own CSS parser. Structural checks (bridge completeness, alias chains and the typography role declarations) stay in the Node suite, because they are fast and do not need a browser. CI installs Chromium and runs `vitest.browser.config.ts` after the unit tests. `pnpm test` does not run the browser tests; run `pnpm --filter @tailor-platform/app-shell test:browser` locally.

## Update 2026-12-06: `--secondary` is for the secondary Button only

[platform-planning#2455](https://github.com/tailor-inc/platform-planning/issues/2455) reported that `--secondary` fills four things with different roles: the secondary Button, the `neutral` Badge, the selected Combobox chip and the ActivityCard hover. A theme could not change one without the others.

- The `neutral` Badge reads `--neutral-solid` and `--neutral-contrast`. Its hover stays at 80% of the fill. This replaces "`default` and `neutral` are unchanged" under "Badge".
- The Combobox chip reads the same two roles. Its remove button hover reads `--neutral-contrast` at 20%.
- Badge has `data-slot="badge"` and `data-variant`.
- The ActivityCard "show more" hover reads `--accent`, like other hovers.
- The DataTable filter input label reads `--foreground`.

The neutral roles still default to `--secondary` and `--secondary-foreground`, so the Badge and the chip look the same as before in every palette. Two colours change: the ActivityCard hover (`#ededed` instead of about `#fafafa` in default light) and the filter label (`#0a0a0a` instead of `#171717`). The default values of the neutral solid roles are not changed here; changing them would change the look of `cream` and `bloom`.

## Update 2026-12-17: variant names use the intent words

The colour roles name six intents: the theme's main colour (`--primary`), `neutral`, `info`, `success`, `warning` and `danger`. The component variants used other words for two of them: `destructive` and `error` for `danger`, and `secondary` for the neutral fill of the Button. One colour had up to three names.

A variant name can contain three kinds of words. They stay separate:

| Kind           | Words                                             | Source                                                     |
| -------------- | ------------------------------------------------- | ---------------------------------------------------------- |
| Intent         | `neutral`, `info`, `success`, `warning`, `danger` | The colour roles                                           |
| Fill style     | `subtle`, `outline`, `ghost`, `link`              | The component                                              |
| No colour word | `default`                                         | The component. It is the theme's main colour (`--primary`) |

A variant uses the intent word when it selects a colour, and a fill-style word when it selects how the colour is drawn.

| Intent                       | Set by           | Button                       | Badge and Alert              |
| ---------------------------- | ---------------- | ---------------------------- | ---------------------------- |
| main colour (`--primary`)    | the theme        | `default`, `link`            | `default` (Badge only)       |
| `neutral`                    | the theme        | `subtle`, `outline`, `ghost` | `neutral`                    |
| `info`, `success`, `warning` | same every theme | none                         | `info`, `success`, `warning` |
| `danger`                     | same every theme | `danger`                     | `danger`                     |

- `Button` adds `danger` and `subtle`. `destructive` and `secondary` are deprecated. This replaces "is not deprecated yet" under "Update 2026-10-06".
- `Badge` adds `danger`, `subtle-danger` and `outline-danger`, and `Alert` adds `danger`. The `error` names are deprecated. This replaces "it is a candidate for the next major" under "Target shape".
- `ActionPanel` actions and DataTable actions accept `variant: "danger"`. `"destructive"` is deprecated.
- The deprecated names keep working in 1.x and are removed in the next major.
- The main colour keeps the variant name `default` and the token `--primary`. It is not named `brand`, because the main colour of the default palette is a gray (`--primitive-gray-900`), not a brand colour.
- The neutral Button fill is named `subtle`, not `neutral`. `subtle`, `outline` and `ghost` all read neutral colours and differ only in fill style. Badge already uses `subtle-` for a low-emphasis fill.
- `toast.error`, `toastDefaults.error`, the CsvImporter `level` and the `useAIChat` `status` are not renamed. They name an event or a state, not a colour, and toasts are not coloured by type.

`subtle` reads `--neutral-solid` and `--neutral-contrast`, like the `neutral` Badge. `secondary` still reads `--secondary` and `--secondary-foreground`, so the 2026-12-06 decision holds: a theme that sets `--secondary` and `--neutral-solid` to different colours keeps its look. The two variants look the same in every shipped palette. AppShell's own components that use the `secondary` Button are not changed here, so no colour changes in this update.

### Other libraries

The names were compared with ten libraries on 2026-12-17, in the source or the published package of each library.

| Library              | Danger on Button     | Danger on status components                            | Neutral or low-emphasis Button                            |
| -------------------- | -------------------- | ------------------------------------------------------ | --------------------------------------------------------- |
| shadcn/ui            | `destructive`        | `destructive` (Badge, Alert)                           | `secondary`, `outline`, `ghost`                           |
| Primer (GitHub)      | `danger`             | `critical` (Banner), `danger` (Label)                  | `default`, `invisible`                                    |
| Carbon (IBM)         | `danger`             | `error` (Notification)                                 | `secondary`, `tertiary`, `ghost`                          |
| Fluent 2 (Microsoft) | none                 | `error` (MessageBar, Toast), `danger` (Badge)          | `secondary`, `outline`, `subtle`, `transparent`           |
| Atlassian            | `danger`             | `error` (SectionMessage), `removed` (Lozenge)          | `default`, `subtle`                                       |
| Salesforce Lightning | `destructive`        | not checked                                            | `neutral`                                                 |
| OpenAI Apps SDK UI   | `color="danger"`     | `color="danger"`                                       | `color="secondary"` with `soft`, `outline`, `ghost`       |
| Radix Themes         | `color="red"`        | `color="red"`                                          | `color="gray"` with `soft`, `surface`, `outline`, `ghost` |
| Chakra UI v3         | `colorPalette="red"` | `status="error"` (Alert), `colorPalette="red"` (Badge) | `subtle`, `surface`, `outline`, `ghost`, `plain`          |
| Mantine              | `color="red"`        | `color="red"`                                          | `default`, `light`, `subtle`, `outline`, `transparent`    |

- `danger` is the most common word for the Button: Primer, Carbon, Atlassian and OpenAI Apps SDK UI use it. shadcn/ui and Salesforce Lightning use `destructive`.
- Most libraries use a second word on status components: `error` in Carbon, Fluent 2, Atlassian and Chakra UI v3, and `critical` in Primer. AppShell's colour roles already say `danger`, so AppShell uses that one word.
- There is no common name for the neutral Button fill. `secondary` is the most common, but it is the pair of a `primary` variant, and AppShell's main variant is `default`. Salesforce Lightning uses `neutral`.
- `subtle` is a light fill in Chakra UI v3 and in AppShell's Badge. In Fluent 2, Atlassian and Mantine, `subtle` has no fill until hover, which is AppShell's `ghost`. This is the main risk of the name `subtle`.

Open questions for the next major:

- The neutral `solid` is a light fill, and the `solid` of the other intents is the strong step 9. So the `subtle` Button reads the neutral `solid`, but the `subtle-neutral` Badge reads the neutral `surface`. Aligning them changes the look of `cream` and `bloom`.
- After `secondary` is removed, a theme cannot set the Button fill apart from the `neutral` Badge. If themes still need this, it needs its own token.
