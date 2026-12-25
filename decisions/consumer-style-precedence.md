# Decision: make a consumer's `className` win over AppShell's own classes

> Status: **Proposed. Not decided.** Two options are compared below. The record recommends Option B as the first step and keeps Option A open. Updated on 2026-12-21 after review: Option B moves only AppShell's `utilities` layer, and the record adds a layer inventory and the behaviour of state styles.
> Scope: how AppShell ships its CSS, and which rule wins when a consumer passes `className` to an AppShell component. Out of scope: the token architecture, CSS-in-JS, and component API changes that are not about styling.

## Context

Tracking issue: tailor-inc/platform-planning#1700 ([impact comment](https://github.com/tailor-inc/platform-planning/issues/1700#issuecomment-7535754127)).

### How a class wins today

AppShell builds its CSS before it is published. Every AppShell utility has the `astw:` prefix, and the build reads prefixed theme variables such as `--astw-spacing`. A consumer runs its own Tailwind build. So a page has two sets of utilities:

1. The consumer's Tailwind output, for example `.px-0`.
2. AppShell's compiled CSS, for example `.astw\:px-6`.

Both sets are in a layer named `utilities` and have the same specificity. The consumer imports AppShell's stylesheet after `@import "tailwindcss"`, so AppShell's rules come later and win.

`cn()` does not help. tailwind-merge reads `astw:` as a variant, so it treats `astw:px-6` and `px-0` as different classes and keeps both. The element gets both classes, and AppShell's value is used.

`docs/concepts/styling-theming.md` already describes this: "a plain utility silently loses". It tells consumers to add `!` as a last resort.

### Measured impact

Measured on 2026-12-08. AppShell at `486df03`, erp-kit at `d1436d7ec`, app-web at `015bf0cf`. The sources are four app-web apps (`ui-catalogue`, `www/apps/studio`, `jp`, `tailor-theme-generator/frontend`) and the two erp-kit scaffold templates (`erp`, `user-management`).

| Measurement                                                       | Count          |
| ----------------------------------------------------------------- | -------------- |
| `className` passed to an AppShell component                       | 1,321          |
| Rendered to see which AppShell classes the element gets           | 1,022          |
| A consumer class conflicts with an AppShell class and loses today | 304 (69 files) |
| ... `text-right` on `Table.Cell` or `Table.Head` without `align`  | 164            |
| ... `Button` size, padding or hover color                         | 65             |
| ... `Card.Content` with `p-0`                                     | 14             |
| ... other                                                         | 61             |
| Overrides that use `!`                                            | 174            |
| `astw:` classes written in app code                               | 13             |
| CSS selectors that match `astw:` class names                      | 2              |
| Apps that set `--spacing`                                         | 0              |

219 of the 304 places are in the erp-kit templates. The templates are copied into customer apps, so those apps likely have the same places. Customer repos were not checked.

Method: each `className` was found with the TypeScript parser. Each component was rendered with `react-dom/server` with its static props, and the AppShell classes on the same element were collected. A conflict is a consumer class that tailwind-merge would keep in place of an AppShell class, without the `astw:` prefix. 299 places could not be rendered without a provider (`Select`, `Field.Label`, `Fieldset.Legend` and others). A static check of those finds at most 24 more conflicts.

The left alignment was confirmed with a Tailwind 4.3.5 build that uses the same import order as the erp-kit template (`@import "tailwindcss"` and then `@import "@tailor-platform/app-shell/styles"`).

So most of the 304 places are code that already says what the author wants, but the UI does not do it.

## Requirement

A consumer class passed through `className` wins over the AppShell class it conflicts with, in every bundler and in every import order.

Both options below meet this requirement. Both change the UI in the 304 places above, because the consumer's class starts to apply. That change is the goal, not a side effect of one option. It still changes what users see without a code change, so either option needs a major release note and a migration guide.

## Options

### Option A: consumers compile AppShell's classes (the proposal in #1700)

- Remove the `astw:` prefix.
- Ship class strings that Tailwind can scan, and a `theme.css` with the `@theme` tokens.
- Consumers add `@source` for AppShell's `dist`, and Tailwind becomes a peer dependency.
- `cn()` removes the conflicting AppShell class, so the DOM has only the consumer's class.
- A prebuilt stylesheet stays for apps without Tailwind, as a degraded mode.

### Option B: AppShell moves its component classes to the `components` layer

- Keep the `astw:` prefix and the compiled CSS.
- In the compiled CSS, move only AppShell's `utilities` layer into `components`. The resets (`base`), the tokens (`theme`) and the `@property` fallbacks (`properties`) stay in their layers. The layer-by-layer list is in "Layer inventory" below.
- A rule in a later layer wins over a rule in an earlier layer, whatever its specificity and source order. The consumer's `utilities` layer is later than `components`, so the consumer's class wins.
- Consumers change nothing. Apps without Tailwind get the same result, because unlayered CSS wins over every layer.
- The compiled CSS already names its layers in the order `properties`, `theme`, `base`, `components`, `utilities`. So the result is the same when an app imports AppShell's stylesheet before `@import "tailwindcss"`. No extra layer order declaration is needed.

The first draft of this record wrapped the whole stylesheet in `@layer components`. Review asked for the narrower change above, because the wrap also moved AppShell's resets and tokens above the app's `base` and `theme`. The wrap also needed an explicit layer order declaration: without it, an app that imports AppShell first loses `Button`'s background to Tailwind's preflight.

Checked with Tailwind 4.3.5 and Chromium (AppShell at `eb09945`, 2026-12-21). The test page has `astw:text-left text-right`, `astw:px-6 px-0`, an AppShell `Button`, a `text-label-md` heading, and `astw:bg-primary astw:hover:bg-accent bg-red-500`:

| Setup                                       | `text-right` | `px-0` | Button background and padding | Heading size | `bg-red-500` at rest | `bg-red-500` on hover |
| ------------------------------------------- | ------------ | ------ | ----------------------------- | ------------ | -------------------- | --------------------- |
| Today                                       | loses        | loses  | kept                          | kept         | loses                | loses                 |
| Option B, AppShell imported after Tailwind  | wins         | wins   | kept                          | kept         | wins                 | wins                  |
| Option B, AppShell imported before Tailwind | wins         | wins   | kept                          | kept         | wins                 | wins                  |

### Layer inventory

Counted in `dist/app-shell-core.css` built from `eb09945`. `themes/default.css` is shipped separately through `theme.css`.

| Layer            | What is in it today                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Option B                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `properties`     | 2 rules. Initial values of `--tw-*` variables, for browsers without `@property`.                                                                                                                                                                                                                                                                                                                                                                                                                               | Stays                                |
| `theme`          | 3 `:root, :host` blocks. Tailwind's prefixed tokens: `--astw-spacing`, `--astw-text-sm`, `--astw-font-sans`, `--astw-radius-xs`, `--astw-color-*` and others (38 in total).                                                                                                                                                                                                                                                                                                                                    | Stays                                |
| `theme.defaults` | `themes/default.css`, imported by `theme.css`. Colour roles (`--primary`, `--border`), typography roles (`--type-*`), shadows and radius, for light and `.dark`.                                                                                                                                                                                                                                                                                                                                               | Stays                                |
| `base`           | 76 rules. Tailwind's preflight, plus `globals.css`: the v3 border colour, the `--z-*` variables, `* { border-border outline-ring/50 }`, `body` font and colours, scrollbars, and the autofill background.                                                                                                                                                                                                                                                                                                      | Stays                                |
| `utilities`      | 1,250 rules. Every `astw:` class that a component uses: layout (`astw:flex`), spacing (`astw:px-6`), type (`astw:text-label-md`), colour (`astw:bg-primary`), and their state variants (`astw:hover:bg-accent`, `astw:focus-visible:ring-ring/50`, `astw:disabled:opacity-50`, `astw:data-[state=selected]:bg-muted`). About 100 of them use combinators, such as `space-y-*`, `divide-*`, `group-hover:` and `has-[>svg]:`. One hand-written rule from `globals.css`: the outline of the active sidebar item. | Moves to `components`                |
| `components`     | Empty today.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Receives the `utilities` rules above |
| Unlayered        | 127 `@font-face` (Inter and Noto Sans JP), 61 `@property`, 6 `@keyframes`. None of them sets a property on an element, so layer order does not apply to them.                                                                                                                                                                                                                                                                                                                                                  | Stays unlayered                      |

### State styles: should a plain utility also win on hover and focus?

With Option B, yes. Layer order is checked before specificity, so the consumer's `bg-muted` also wins over AppShell's `hover:bg-accent` while the pointer is on the element. This is how `!` behaves today. With Option A, the result is different: tailwind-merge keeps classes with different variants, and Tailwind sorts variant utilities after plain ones, so AppShell's `hover:bg-accent` still applies on hover.

The 1,022 rendered places include 71 where a plain consumer class meets an AppShell state style on the same property:

| AppShell state           | Pairs | Example                                                                       |
| ------------------------ | ----- | ----------------------------------------------------------------------------- |
| `hover:`                 | 66    | `Button` with `text-muted-foreground` against `hover:text-accent-foreground`  |
| `has-[>svg]:`            | 40    | `Button` with `p-0` against `has-[>svg]:px-3`                                 |
| `data-[state=selected]:` | 7     | `Table.Row` with `bg-muted/50` against `data-[state=selected]:bg-muted`       |
| `disabled:`              | 6     | `Button` with `opacity-0` against `disabled:opacity-50`                       |
| `focus-visible:`         | 1     | `Button` with `border-transparent` against `focus-visible:border-ring`        |
| `aria-invalid:`          | 1     | `Button` with `border-transparent` against `aria-invalid:border-danger-solid` |

Proposal: a plain utility wins in every state. The rule is easy to explain ("your class wins, in every state"), and it matches `!` today. A consumer who changes a resting colour also writes the state they want, for example `bg-muted hover:bg-accent`. The styling guide must say this, and must warn that a plain `outline-none`, `ring-0` or `border-transparent` also removes AppShell's focus and invalid styles.

Keeping AppShell's state variants in `utilities` was considered and rejected. The consumer's own `hover:` class would then lose again, because both rules would be in `utilities` with the same specificity, and AppShell's stylesheet comes later.

## Comparison

|                                                                   | Option A                                                                    | Option B                                                 |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------- |
| Consumer class wins                                               | Yes                                                                         | Yes                                                      |
| UI changes in the 304 places                                      | Yes                                                                         | Yes                                                      |
| Setup change in every app                                         | Required (`@source`, Tailwind peer dependency)                              | None                                                     |
| `astw:` in app code (13 places, 2 selectors)                      | Stops working                                                               | Keeps working                                            |
| App theme values reach AppShell (`--spacing` and others)          | Yes. The RFC must list which ones may change                                | No. AppShell keeps its own `--astw-*` values             |
| Duplicate utility CSS                                             | Removed                                                                     | Stays                                                    |
| Conflicting classes in the DOM                                    | Removed by `cn()`                                                           | Both stay. The layer decides                             |
| Plain consumer class against AppShell's `hover:` and other states | AppShell's state style still applies                                        | Consumer class wins in every state                       |
| Apps without Tailwind                                             | Degraded mode                                                               | Same as apps with Tailwind                               |
| Tailwind version coupling                                         | AppShell is limited to the lowest supported Tailwind version                | None                                                     |
| Work in AppShell                                                  | Large: prefix removal, static class strings, `theme.css`, `cn` config, docs | Small: rename one layer in the build output, tests, docs |

The #1700 acceptance criteria "p-4 is absent from the DOM" and "no duplicate utility declarations" are met only by Option A. The other criteria are met by both.

## Recommendation

1. **First step: Option B**, moving only the `utilities` layer. It delivers "`className` wins" with no setup change and no broken `astw:` classes. It does not let app themes change AppShell by accident.
2. **Before the release: change the erp-kit templates** to use props such as `align="right"` in place of `text-right`. Props give the same result today and after the change, so new apps have less to migrate.
3. **Later, decide Option A separately**, based on two questions: is the duplicate CSS a real cost for the largest app, and do we want app themes to reach AppShell? Option B does not block Option A.

## Open questions

- Should Option B ship in a major release, or in a minor release with a release note? The 304 places change in either case.
- Should a plain utility win over AppShell's state styles in every state, as proposed in "State styles"? `focus-visible:` and `aria-invalid:` are the cases to check, because they carry accessibility meaning.
- Which theme values may apps change, if we choose Option A later?
- Which Tailwind versions must Option A support? If v3 apps remain, Option A also needs a preset.
