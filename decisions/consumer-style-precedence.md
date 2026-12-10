# Decision: make a consumer's `className` win over AppShell's own classes

> Status: **Proposed. Not decided.** Two options are compared below. The record recommends Option B as the first step and keeps Option A open.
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

### Option B: AppShell ships its compiled CSS in a lower cascade layer

- Keep the `astw:` prefix and the compiled CSS.
- Wrap AppShell's compiled CSS in `@layer components`, and declare the order first:

  ```css
  @layer theme, base, components, utilities;
  @layer components {
    /* AppShell's compiled CSS */
  }
  ```

- A rule in a later layer wins over a rule in an earlier layer, whatever its specificity and source order. The consumer's `utilities` layer is later than `components`, so the consumer's class wins. This also covers AppShell's state variants, such as `hover:`, which win on specificity today.
- Tailwind's preflight is in `base`, which is earlier than `components`, so preflight does not override AppShell's styles.
- Consumers change nothing. Apps without Tailwind get the same result, because unlayered CSS wins over every layer.

The layer order declaration is required. Without it, an app that imports AppShell's stylesheet before `@import "tailwindcss"` declares `components` first. Then `base` comes later, and preflight removes the background and padding of AppShell's `Button`.

Checked with Tailwind 4.3.5 and Chromium (2026-12-10). The test page has `astw:text-left text-right`, `astw:px-6 px-0`, an AppShell `Button`, and `astw:hover:bg-accent bg-red-500`:

| Setup                                                            | `text-right` | `px-0` | Button background        | Hover         |
| ---------------------------------------------------------------- | ------------ | ------ | ------------------------ | ------------- |
| Today                                                            | loses        | loses  | kept                     | AppShell wins |
| Option B, AppShell imported after Tailwind                       | wins         | wins   | kept                     | consumer wins |
| Option B without the order declaration, imported before Tailwind | wins         | wins   | **removed by preflight** | consumer wins |
| Option B with the order declaration, imported before Tailwind    | wins         | wins   | kept                     | consumer wins |

## Comparison

|                                                          | Option A                                                                    | Option B                                     |
| -------------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------- |
| Consumer class wins                                      | Yes                                                                         | Yes                                          |
| UI changes in the 304 places                             | Yes                                                                         | Yes                                          |
| Setup change in every app                                | Required (`@source`, Tailwind peer dependency)                              | None                                         |
| `astw:` in app code (13 places, 2 selectors)             | Stops working                                                               | Keeps working                                |
| App theme values reach AppShell (`--spacing` and others) | Yes. The RFC must list which ones may change                                | No. AppShell keeps its own `--astw-*` values |
| Duplicate utility CSS                                    | Removed                                                                     | Stays                                        |
| Conflicting classes in the DOM                           | Removed by `cn()`                                                           | Both stay. The layer decides                 |
| Apps without Tailwind                                    | Degraded mode                                                               | Same as apps with Tailwind                   |
| Tailwind version coupling                                | AppShell is limited to the lowest supported Tailwind version                | None                                         |
| Work in AppShell                                         | Large: prefix removal, static class strings, `theme.css`, `cn` config, docs | Small: wrap the stylesheet, tests, docs      |

The #1700 acceptance criteria "p-4 is absent from the DOM" and "no duplicate utility declarations" are met only by Option A. The other criteria are met by both.

## Recommendation

1. **First step: Option B.** It delivers "`className` wins" with no setup change and no broken `astw:` classes. It does not let app themes change AppShell by accident.
2. **Before the release: change the erp-kit templates** to use props such as `align="right"` in place of `text-right`. Props give the same result today and after the change, so new apps have less to migrate.
3. **Later, decide Option A separately**, based on two questions: is the duplicate CSS a real cost for the largest app, and do we want app themes to reach AppShell? Option B does not block Option A.

## Open questions

- Should Option B ship in a major release, or in a minor release with a release note? The 304 places change in either case.
- Option B puts AppShell's own `base` rules inside `components`. Does any app rely on its own `base` rules overriding AppShell's base rules?
- Which theme values may apps change, if we choose Option A later?
- Which Tailwind versions must Option A support? If v3 apps remain, Option A also needs a preset.
