# Decision: spacing roles

> Status: **Proposed. The rule and the seven pillars are for discussion. Density is a separate axis that moves only the block inset of controls and rows (D1), 2px steps are allowed only inside a component (D2), sibling spacing uses two primitives, `Stack` and `Inline`, and their `gap` takes a number or a name, like `Layout` and `Grid` (D3), the shell's main region owns the page padding (D4), and each region of a box owns its own inset, so Dialog and Sheet follow Card (D5). Defaults, names and the variable groups are set in "Decided details". The density values and the order of changes are open.**
> Scope: spacing inside and between AppShell components in `packages/core`, and between the regions of the shell: inset, sibling gaps, margins, control heights and density. Page breakpoints and touch target sizes are covered only where they meet these rules.

## Context

Tracking issue: tailor-inc/platform-planning#2484.

AppShell defines no spacing tokens. `docs/concepts/styling-theming.md` tells consumers to use Tailwind's 4px scale, and each component writes its own `p-*`, `gap-*` and `m-*` classes. Measured on `main` at `b4ede51` and on the erp-kit templates at `6f68c339`:

- **Values are mostly on the 4px scale, but not all.** In `packages/core/src/components`, 115 padding and gap classes use a 2px step (`0.5`, `1.5`, `2.5`). 16 of them space siblings, for example capsule tabs (`gap-0.5`), `Toolbar.Group` (`gap-1.5`) and breadcrumb items (`gap-1.5`). The other 99 are inside a component: the inset, the space between an icon and its label, and line alignment.
- **Some components own their outer spacing.** `Tabs.Panel` (`mt-2`), `Table` caption (`mt-4`), `SidebarSeparator`, `ItemList.Separator`, and the AI chat disclosure panels set a margin on their own root. Nine places use a negative margin to cancel the parent's inset (`ActionPanel`, `ActivityCard`, the DataTable sort header, the content scroll area, the menu, select and DataTable context-menu separators, and `SidebarTrigger` in two headers).
- **Containers do not own the gap between their children.** `Layout` and `Layout.Column` space their children by 16px, and consumers use them: erp-kit renders `Layout.Column` 127 times. But `Card.Content`, `Form`, `Fieldset` and `Tabs.Panel` set no gap. In erp-kit, 488 spacing classes in 131 of 418 files are written by hand. Of the 273 vertical stacks, 169 sit directly under one of these containers (an upper bound: only the first level can move to the container). For the 188 horizontal rows, the only horizontal container is `Toolbar.Group`, which is meant for toolbars.
- **Hand-written values cluster by role.** In erp-kit, vertical stacks use 16px (104) and 24px (55) most. Horizontal rows use 8px (113 of 188).
- **Density exists in pieces.** `FilterRail` has a `density` prop (rows 32 or 40px). DataTable overrides control heights with `h-8` on 18 lines. `size` means different heights in different components (`Button` `sm` is 32px, `ItemList` and the sidebar menu `sm` are 28px). There are no spacing CSS variables, and no `pointer: coarse` rule.
- **Control heights are fixed values.** `Input`, `Select`, `Combobox`, `Autocomplete` and the date fields are `h-9`. `Button` `xs`, `sm` and `lg` set only a height. A padding change does not change these heights.

We looked at eight design systems (Atlassian, Spectrum, Material 3, Carbon, Polaris, Primer, Fluent 2, Apple HIG) and the sources they cite. They agree that distance shows relation and that the parent owns the space between children. They differ on density and on whether roles are tokens or components. See References.

### How to read the figures

Each figure renders real AppShell components from the vite example at `b4ede51`, at 1280px. A blue line frames an element (its border box). A red dimension line with a label shows a space: `inset` (between an element's edge and its content), `gap` (between siblings), `margin`, or `inside` (between parts of one component). Every number is measured with `getBoundingClientRect` and `getComputedStyle`. Panels marked "proposed" or "simulated" add CSS to show a state that does not exist yet.

## Decision

### The rule

> Space shows how closely things are related. A box owns only its inset. The parent owns the space between siblings. All steps are on a 4px scale, and each role uses its own range. A control's height is its line box plus its block inset. Density is a separate axis that moves only the block inset, and it does not depend on screen width. Screen width changes only the page's outer spacing.

### Seven pillars

| #   | Pillar                  | Rule                                                                                                                                                                                                                                                                               | Evidence                                                                                                                                                            |
| --- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Scale                   | Steps are multiples of 4px. 2, 6 and 10px are allowed only inside a component (D2).                                                                                                                                                                                                | Convention. Most systems use 4px; several also have 2 and 6.                                                                                                        |
| 2   | Roles                   | Three roles: inset (inside a box), stack (between vertical siblings), inline (between horizontal siblings). Roles are expressed by components and their props, not by token names (D3).                                                                                            | Convention. Atlassian, Polaris and Carbon express roles with components.                                                                                            |
| 3   | Distance shows relation | Inside a component: 2 to 12px, owned by the component. Siblings that form one group: 8px (`tight`). Related components: 16px (`normal`). Sections: 24px (`loose`) or more.                                                                                                         | Strong. Gestalt proximity (Wertheimer); Spectrum, Carbon and Fluent state the same principle. No system orders the steps by relation; AppShell defines this itself. |
| 4   | Owner                   | A component does not set an outward margin on its root; the parent owns that space. A negative margin inside a component is allowed as a deliberate bleed, for example to widen a hover area. A child that must reach the edge of a box gets there through the box's regions (D5). | Medium. Carbon `Stack` and React Spectrum state it; Every Layout and Stoiber argue for it.                                                                          |
| 5   | Density                 | Density is separate from `size`. An ancestor marker sets CSS variables, and components read them for their block inset only (D1).                                                                                                                                                  | Medium. Carbon (layout context for size and density), Material (4px density interval), Primer (separate sizes for coarse pointers).                                 |
| 6   | Control height          | Height = line box + 2 × block inset (+ border), set as a `min-height`. Heights stay 28 / 32 / 36 / 40px; the inset is derived from the step and the typography role's line height. Taller content grows instead of being clipped.                                                  | Strong. Primer publishes the formula; Fluent's button follows it.                                                                                                   |
| 7   | Screen width            | Only the page's outer padding changes with width. Component insets and gaps do not.                                                                                                                                                                                                | Convention. Carbon and Primer do the same. AppShell already does this.                                                                                              |

![Figure 1: a purchase order form in a card. Card inset 24; inside a field 4 (label to control); gap 16 between fields, written by the page because Form has no gap.](figures/spacing-roles/01-roles.png)

### D1: Density

- The main mechanism follows Carbon. An ancestor carries a density marker, and the marker sets CSS variables for block inset. Components read the variables. `size` and density are separate axes: `size` picks the height step, density moves the inset inside it.
- Density moves only the block (top and bottom) inset of controls and rows. It does not change text size, inline inset, gaps or box insets.
- Touch is an exception that follows Primer. Under `pointer: coarse`, the same variables get larger values, whatever the screen width.
- The lower limit is WCAG 2.5.8: a target is at least 24 × 24 CSS px, or has enough space around it.

![Figure 2: the same card at comfortable and compact density (compact is simulated). Control 36 to 28 and row 36.5 to 28.5; card inset 24 and gap 16 are unchanged.](figures/spacing-roles/02-density.png)

Variables, from the current values:

| Group   | Components                                                                     | Block inset today                           |
| ------- | ------------------------------------------------------------------------------ | ------------------------------------------- |
| Control | `Input`, `Combobox`, `Autocomplete` / `Select` / `Button` default              | 4px (7px with the fixed height) / 8px / 8px |
| Row     | Table cell, menu and select items, `ActionPanel` rows, `DescriptionCard` items | 8px / 6px / 8px / 8px                       |

Box insets (`Card` 24px, `Dialog` 24px, `ActivityCard` 20px, `MetricCard` 16px) do not move with density.

### D2: 2px steps

- 2, 6 and 10px are allowed only inside a component: between an icon and its label, the vertical padding of a badge, adjusting a control's inset so that its height lands on the 4px scale, and line alignment.
- They are not used between siblings. The 16 sibling cases listed in Consequences move to a 4px step.

![Figure 3: capsule Tabs gap 2 and Toolbar.Group gap 6 today; proposed 4 and 8.](figures/spacing-roles/03-2px-steps.png)

### D3: Role API

- **Stack: a new `Stack` primitive** for vertical siblings. Containers (`Card.Content`, `Form`, `Fieldset.Root`, `Tabs.Panel`, and the new `Dialog.Body` and `Sheet.Body` from D5) take no `gap` prop. A container's job is its inset, and for a body also its scrolling. The spacing is implemented in one place, and the consumer says where vertical spacing goes, at the cost of one more level of nesting.
- **Inline: a new `Inline` primitive** for horizontal rows of siblings (buttons, badges, chips), with the same `gap` values, `align`, and `wrap`.
- **One `gap` prop that takes a number or a name.** `Stack`, `Inline`, `Layout` and `Grid` all take `gap: number | GapValue`. `GapValue` is `"none" | "tight" | "normal" | "loose"` (0 / 8 / 16 / 24px). A number keeps its meaning today on `Layout` and `Grid` (a multiple of 4px), so no existing usage breaks. Docs and templates use the names, because a name says how related the items are (pillar 3). A name describes the relation between the items, not the container, so `tight` is 8px in a `Dialog` and on a page. The same concept keeps one prop name; a separate `space` prop on `Stack` and `Inline` was considered and not chosen.

```tsx
// Today: hand-written
<Card.Content className="space-y-4">…</Card.Content>

// D3
<Card.Content>
  <Stack gap="normal">…</Stack>
</Card.Content>
```

### D4: Shell regions

Who owns each space of the shell. This step decides only the owner; the values stay as they are.

| Space                                      | Owner                                                                                                                                                                                                      | Today                                                                                                             |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Page inline padding                        | The shell's main region                                                                                                                                                                                    | `SidebarInset`: 16, and 32 from `md` (same owner)                                                                 |
| Page block padding                         | The shell's main region                                                                                                                                                                                    | `Layout` (`py-4`), so a page without `Layout` gets none                                                           |
| Header inset                               | Each header. `GlobalHeader` spans the window, so its inline inset is the same on both sides (16). `DefaultHeader` sits above the main region, so its inline inset follows the main region's at every width | `GlobalHeader` has a fixed 16. `DefaultHeader` borrows `SidebarInset`'s and pulls the trigger back with `-ml-2.5` |
| Sidebar inset                              | The sidebar                                                                                                                                                                                                | The sidebar (same)                                                                                                |
| Panel beside the main region (`body` slot) | The panel                                                                                                                                                                                                  | Written by the app (`px-4`, `p-4` in the vite example)                                                            |
| Between sidebar, header and main           | None. Regions meet at a border                                                                                                                                                                             | Same                                                                                                              |
| Scrollbar gutter                           | The scroll area                                                                                                                                                                                            | A negative margin on the content area (see Consequences)                                                          |

- Below a region, the owners are already set: inside the main region, `Layout`'s `gap` owns the space between sections (D3), and inside a header or the sidebar, the space is inside a component (pillar 3). No owner sits between a region and a component.
- This extends pillar 7: only the main region's padding changes with screen width, and `DefaultHeader` follows it. `GlobalHeader` keeps 16 at every width.
- Measured in `GlobalHeaderLayout` at 1280px: the header actions end 16 from the right edge. The page content ends 32 + the scrollbar gutter from it, because the content scroll area reserves the gutter (`scrollbar-gutter: stable`). The gutter is 8 in the capture (classic scrollbars) and 0 with overlay scrollbars, the macOS default. So the gap is 24 in the capture and 16 with overlay scrollbars. Below `md`, the insets are both 16, and only the gutter differs. Giving `GlobalHeader` an end inset of 32 to match the page content was tried, and the header looked uneven (16 at the start, 32 at the end). So `GlobalHeader` lines up with the window, not with the page content.

![Figure 5: GlobalHeader inset 16; main region inset 32 plus a scrollbar gutter of 8 at 1280px, so the header actions end 24px to the right of the page content. The panel marked proposed (simulated) shows the header following the main region's 32; this was tried and not adopted.](figures/spacing-roles/05-shell-header-edge.png)

### D5: Regions of a box

- A box with regions gives the inset to each region, not to the box. `Card` already works this way: `Card.Root` has no padding, and `Card.Header`, `Card.Content` and `Card.Footer` each own their inset.
- A region that must reach the edge sets `padding="none"`. Its rows run from edge to edge, so their dividers and hover backgrounds reach the box's border. Each row owns its inline inset, and that inset equals the box's inset, so the row content lines up with the title. `Table` and `Tree` in `Card.Content padding="none"` already work this way.
- A footer is a region of its own. It runs from edge to edge, owns its inset, and is separated from the body by a top border, like `Card.Footer`.
- `Dialog` and `Sheet` follow the same model: `Header`, `Body` and `Footer` regions, each owning its inset, and the popup itself has no padding. `Body` takes the same `padding` prop but no `gap`; a nested `Stack` spaces its children (D3). `Body` is the part that scrolls, so the header and footer stay visible.
- Today `Dialog.Content` puts `p-6` and `gap-4` on the whole popup, so neither an edge-to-edge list nor an edge-to-edge footer is possible without a negative margin. `Sheet` already gives its inset to `Sheet.Header` and `Sheet.Footer`, but has no body region.
- Content placed directly in `Dialog.Content`, without a `Body`, keeps today's look until the next major.

### Decided details

1. **Defaults.** `Stack` and `Inline` are new, and no container gets a `gap` prop, so no existing page moves. Docs and templates always pass the `gap` value explicitly.
2. **Density variables.** Two groups: control and row. Box insets do not move with density.
3. **`Inline`.** `Inline` is new. `Toolbar.Group` stays a toolbar part, with its own keyboard navigation, and its gap changes from 6px to 8px.
4. **Label and control.** The space between a label and its control is inside a component. `Field` keeps 4px.
5. **Gap values.** `Layout` and `Grid` add the `GapValue` names to their numeric `gap`; their numbers stay. Agreed in review on 2026-12-21.

## Consequences

- **Pillar 6 is the first step of the density work.** A fixed `h-*` ignores the inset, so the density variables cannot change the height. Control heights become a `min-height` at the step, with the block inset derived from it. With the insets recalculated, every height stays as it is today. Only content taller than the step changes: today it eats into the inset, and after the change it grows. The change is made together with density, not on its own. Today the heights are fixed `h-*` values (`Input` family `h-9`, `Button` `xs` / `sm` / `lg`, `ItemList` and sidebar menu items `h-7` / `h-8` / `h-12`). `Tabs` (capsule) and the multi-select `Combobox` already use a `min-h-*`.

  ![Figure 4: Button is inset 8 + line 20 + inset 8 = 36. Input is a fixed 36 with 3px of extra space around the line; with pillar 6 it is border 1 + inset 7 + line 20 + inset 7 + border 1.](figures/spacing-roles/04-control-height.png)

- **Outward margins move to the parent.**

  | Where                                          | Today       | Replacement                                                                                |
  | ---------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------ |
  | `Tabs.Panel`                                   | `mt-2`      | `Tabs.Root` sets the gap between the list and the panel                                    |
  | `Table` caption                                | `mt-4`      | the caption's own top padding (gap does not apply inside a table)                          |
  | `SidebarSeparator`, `ItemList.Separator`       | `mt-1 mb-2` | the separator owns its block padding and draws the line inside, or the parent sets the gap |
  | AI chat disclosure and chain-of-thought panels | `mt-2`      | the panel's own top padding, or a gap on the collapsible root                              |

- **Negative margins stay as a deliberate bleed.** For example, the `ActionPanel` list uses `-mx-3` so that the hover background is wider than the text, while the rows, the title and the empty state all line up at 32. Moving the inset to the parent would push the empty state out of line. The other negative margins are listed in Context; tidying them is a separate step (see Not in this step). The `-mx-6` on the `Dialog` body goes away with D5.

- **16 sibling gaps move to a 4px step:** `ai-chat/actions.tsx:14`, `ai-chat/chat-history.tsx:51`, `ai-chat/header.tsx:43`, `ai-chat/response.tsx:90` and `:94`, `ai-chat/suggestion.tsx:13`, `data-table/filters/editors.tsx:715`, `data-table/filters/inputs.tsx:40`, `filter-rail/controls.tsx:72` and `:184`, `internals/breadcrumb/breadcrumb.tsx:17` (two classes), `sidebar/primitives.tsx:609`, `sidebar/sidebar-group.tsx:201`, `tabs/tabs.tsx:12`, `toolbar/toolbar.tsx:171`. Six margins between siblings also move: `command-palette.tsx:586`, `data-table/column-settings.tsx:324`, `data-table/selection-bar.tsx:115` and `:163`, `filter-rail/internals.tsx:100` and `:247`.
- **Controls get sizes instead of overrides.** The 18 `h-8` lines in DataTable and the `h-7` inputs in `FilterRail` use a `size` prop on the input family. The input family (`Input`, `Select`, `Combobox`, `Autocomplete`, date fields) has no `size` prop today, so this adds one. `FilterRail`'s `density` becomes the shared density axis. `FilterRail` also uses `compact` for its narrow-screen sheet; that name changes so that it does not mean two things.
- **Shell (D4).** `Layout`'s `py-4` / `pb-4` moves to the main region, so a page without `Layout` gets the same block padding. `GlobalHeader` keeps the same inline inset on both sides (16). `DefaultHeader` owns its inset, follows `SidebarInset` (16, and 32 from `md`), and `SidebarTrigger` loses `-ml-2.5`.
- **Dialog and Sheet (D5).** New `Dialog.Body` and `Sheet.Body` with `padding`; a nested `Stack` spaces their children. `Dialog.Content` drops `p-6` and `gap-4` when a `Body` is used; `Dialog.Header` and `Dialog.Footer` own their inset, and `Dialog.Footer` gets a top border.
- **Visual change.** `Stack` and `Inline` are new, so they move nothing. Removing margins and 2px steps moves elements by 2 to 4px.
- **Docs.** The "Spacing" section of `styling-theming` says AppShell defines no spacing tokens. The density variables are tokens, so the section is rewritten with the rule and the role ranges. The bundled skill gets the same rules.

## Checks

Proposed, to be chosen when the first change lands:

- **A usage test in `packages/core`**, like `packages/core/tests/z-index-usage.test.ts`: no 2px step in `gap-*`, `space-*` or `m*-*` classes except an allowlist of inside-a-component cases; no outward margin on an element that carries a public `data-slot`. Negative margins inside a component are allowed.
- **A browser size test**: for each control and each `size`, the computed height equals the step (line box + 2 × block inset, + border) for text-only and icon-only content, and is at least the step for taller content, at each density and under `pointer: coarse`.
- **A lint rule in `@tailor-platform/eslint-plugin`** for consumer code: no `h-*` class on AppShell controls, and no outward margin class on AppShell components.
- **Skill rules**: use `Stack` or `Inline` for siblings; reach the edge of a box through its regions (D5); do not add outward margins to AppShell components.

## Not in this step

- Breakpoints for multi-column layouts (tailor-inc/platform-planning#2207).
- Card family insets (`ActionPanel`, `ActivityCard`, `DocumentProgressCard` and `MetricCard` differ from 24px). They follow pillar 3 once this record is accepted.
- `Grid`'s default gap of 12px, which is below `normal`.
- Tidying the remaining negative margins (`ActivityCard`, the DataTable sort header, the content scroll area, the popup separators, `SidebarTrigger`). They stay as a deliberate bleed for now (pillar 4).
- How header actions collapse into a menu on narrow screens (tailor-inc/platform-planning#2593). Spacing does not decide how content changes with screen width.
- The values of the shell's paddings (D4 decides only the owner).
- An edge-to-edge option on the main region, like `Card.Content padding="none"`. No erp-kit template (`4b24367e7`) breaks out of the main region's padding today, so this waits for a real case.

## Open questions

- **Density values.** The values of the control and row variables at each density level and under `pointer: coarse`.
- **Scrollbar gutter.** With classic scrollbars, the content scroll area's gutter still separates the header from the page content by its width (8 in Figure 5). Whether the header reserves the same gutter is open.
- **Row inset.** `Tree` rows use 16px and `Table` cells use 24px, so they do not line up with a 24px title in the same way. `Sheet`'s header and footer use 16px. Decide the row inset together with the card family insets (D5).
- **Order of changes.** Which change lands first. Pillar 6 lands as the first step of density; the 2px and margin fixes do not depend on anything.

## References

Measurements (2026-10-24, 2026-11-01, 2026-11-15) were taken on the vite example and on the source; values above are from `b4ede51` and erp-kit `6f68c339`. Sources checked on 2026-11-16.

- Wertheimer, M. (1923). _Laws of Organization in Perceptual Forms_. Elements that are closer together are seen as a group. English translation: https://psychclassics.yorku.ca/Wertheimer/Forms/forms.htm
- WCAG 2.2, Understanding Success Criterion 2.5.8: Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- Primer primitives v11.7.0 release notes. States the control sizing formula `size = lineBoxHeight + 2 × paddingBlock`: https://github.com/primer/primitives/releases/tag/v11.7.0 . Separate size tokens for coarse pointers: https://github.com/primer/primitives/blob/main/src/tokens/functional/size/size-coarse.json5
- Carbon, Stack component. The Stack lets components avoid margin and leave positioning and layout to their parent: https://github.com/carbon-design-system/carbon/blob/main/packages/web-components/src/components/stack/stack.mdx . Layout context with separate `size` and `density` groups: https://github.com/carbon-design-system/carbon/blob/main/packages/styles/scss/_layout.scss
- Material Components, `@material/density`. Density is applied in steps of 4px from the component's base height: https://github.com/material-components/material-components-web/blob/master/packages/mdc-density/README.md
- React Spectrum, Layout. Spacing between components should be set by parent layout components, not by margins on children: https://github.com/adobe/react-spectrum/blob/main/packages/dev/docs/pages/react-spectrum/layout.mdx
- Fluent UI React v9, Button styles. The medium button has no fixed height: padding 5px + line height 20px + padding 5px + 1px borders = 32px: https://github.com/microsoft/fluentui/blob/master/packages/react-components/react-button/library/src/components/Button/useButtonStyles.styles.ts
- Every Layout, "The Stack". Spacing is set on the context, not on each element: https://every-layout.dev/layouts/stack/
- Max Stoiber, "Margin considered harmful" (2020). Argues that components should not set their own margin: https://mxstbr.com/thoughts/margin
