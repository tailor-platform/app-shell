---
name: app-shell-patterns
description: "Builds and edits UI in apps that depend on @tailor-platform/app-shell (Tailor ERP and erp-kit frontends). Use before writing or changing any page, screen, route, module or resource, list or table, detail view, form (dialog, sheet, page, steps, composer), dialog, confirm-to-delete, toast, bulk multi-select, sidebar or nav item, guard, or UI label — and when choosing an AppShell component, layout, hook, or design token. Gives the endorsed page and pattern for the screen, its exact imports, and the house rules (AppShell components only; no raw HTML or other UI libraries). For upgrading @tailor-platform/app-shell, updating the app's code after a version bump, or styling, theming or dark-mode breakage after one, use app-shell-upgrade."
compatibility: "Requires @tailor-platform/app-shell in the project. Use the copy shipped in the installed package's skills/ directory, so its guidance matches the installed version."
metadata:
  app-shell-version: "{{APP_SHELL_VERSION}}"
---

# App-Shell Patterns

## Purpose

Select and implement the correct UI pattern using @tailor-platform/app-shell components.

## Version

This skill was generated from `@tailor-platform/app-shell` **{{APP_SHELL_VERSION}}**. Before relying on it, compare that with the version installed in the app you're working on (resolve `@tailor-platform/app-shell/package.json` from that app, not the monorepo root). If they differ, this copy is stale: tell the user and suggest re-syncing it from the installed package's `skills/app-shell-patterns/` directory.

## Where the docs are

The reference docs are not in this folder. They ship inside the installed `@tailor-platform/app-shell` package at `dist/docs/`, so they always match the installed version. Every doc path below is relative to that **docs root**. Find it once per session, stopping at the first step that works:

1. **Look directly.** In the folder of the nearest `package.json` that lists `@tailor-platform/app-shell`, open `node_modules/@tailor-platform/app-shell/dist/docs/AGENTS.md`, the guide that indexes the docs. If it isn't there, try each parent folder up to the repository root. Open the exact path: search and glob tools usually skip `node_modules`.
2. **Ask Node** (if you can run commands). From that package folder: `node -p "require('path').join(require.resolve('@tailor-platform/app-shell/package.json'), '../dist/docs')"`.
3. **Not installed** (a fresh clone, or a sandbox that hasn't run the install yet): install dependencies if you can and go back to step 1. If you can't, read the docs for this skill's version on GitHub, where `docs/` has the same layout as the docs root: `https://github.com/tailor-platform/app-shell/tree/%40tailor-platform/app-shell%40{{APP_SHELL_VERSION}}/docs`. Tell the user you're working from the published docs rather than the installed package.
4. **Still nothing:** stop. Tell the user the AppShell docs could not be found: the installed AppShell may predate `dist/docs`. Don't rely on AppShell APIs you know from elsewhere, which may be from another version, or guess them from shadcn/ui or other UI libraries.

Files under this skill's `references/` folder are pointers left for old links. Don't read them for content.

## Concepts

Cross-cutting guides that underpin every screen — styling & theming and the token system, GraphQL data access, building custom components, plus auth and routing. Patterns and components build on these.

{{CONCEPTS_TABLE}}

## Upgrading

Upgrading `@tailor-platform/app-shell`, updating the app's code after a version bump, or fixing styling, theming or dark-mode breakage that appeared after one, is the `app-shell-upgrade` skill's job. It ships alongside this one in the package's `skills/` directory and carries the migration list.

## Available Components

Every AppShell component, its API surface, and usage guidance. Read the entry for the exact props, variants, and examples.

{{COMPONENTS_TABLE}}

## Available Hooks & Functions

Hooks, factory functions, guards, and router utilities exported by AppShell.

{{API_TABLE}}

## Available Pages

A page is the shape of a whole screen — the outer choice, made before picking patterns for the parts inside it. Where a pattern is one recipe, a page fixes the layout of a whole screen and says what belongs in each part of it. Match the screen first, then use the patterns the entry cites for the pieces within it.

{{PAGES_TABLE}}

## Available Patterns

{{PATTERNS_TABLE}}

## How to Use

1. Identify the user's intent (list, detail, form, interaction, screen composition, recipe)
2. Before implementing screen text, read `i18n/labels` (`patterns/i18n/labels.md`) and establish the app's UI language independently of the specification's language. Use feature label catalogs by default, unless the project explicitly opts out for a single-language app. The API reference is `defineI18nLabels` (`api/define-i18n-labels.md`).
3. Building a whole screen? Match it to a **page** entry first and read that. A page fixes the screen's shape — its layout, what goes where, and in what order — before any of the parts inside it are chosen.
4. Match each part you are building to a **pattern** entry slug from the tables above. A one-off recipe rather than a screen skips straight to this step.
5. Read the entry's detailed spec: `<category>/<slug>.md` under the docs root (see [Where the docs are](#where-the-docs-are))
6. Read the concept docs for styling, design tokens, GraphQL, and custom components: `concepts/`; component and hook APIs live in `components/` and `api/`
7. Implement using ONLY the imports listed in the selected entries' `requiredImports` — for a page, use those of its patterns; for localization, include the `i18n/labels` entry

## Rules

- ALWAYS cite the entry slugs in a comment at the top of the file: the page entry when the file is a whole screen, then each pattern it implements, one per line —
  `/* page: document-collection */`, `/* pattern: interaction/confirm */`. Cite a pattern even when a page entry sent you to it.
- NEVER mix two patterns that solve the same problem in one component — one part, one recipe. Composing patterns for _different_ parts of a screen is expected, and the screen's page entry says which.
- ALWAYS use AppShell components — do NOT use raw HTML or third-party UI libraries
- If no entry matches, compose directly from the concept references and component docs

### Cross-cutting UX rules (apply to every screen)

Full rationale in `styling-theming` (`concepts/styling-theming.md`) → Composition & emphasis rules.

- **One primary action per view:** at most one primary/filled `Button`; everything else is `outline`/`secondary`/`ghost`.
- **Status badges by semantic color:** a **filled** semantic variant for the record's primary/lifecycle status, **`outline-*`** for secondary statuses, **`subtle-*`** for tags; reserve brand `default` for non-status emphasis.
- **Text uses `Text` and typography roles:** render headings, body copy, labels, and captions with `Text` (`components/text.md`) and a `variant` (`heading-md`, `body-md`, `body-sm`, `label-md`, …) — never a bare `<p>`, `<h*>`, or `<span>` styled with size and weight utilities such as `text-lg font-semibold` or `text-sm`. Set the heading level with `Text.h1` to `Text.h6` (`<Text.h3 variant="heading-md">`), not by its size, and the color with a token in `className`. For other plain elements use `Text.p`, `Text.span` or `Text.div`; use `render` only to compose with another component. On an element you style yourself, such as a `th`, use the role utility (`text-label-md`). Pick the size with `variant`: a size class such as `text-sm` on `Text` has no effect. `Layout.Header` already renders the page title, and a form field label is `Field.Label` (`components/form.md`), which already has the label role. Role table and color pairings: `styling-theming` (`concepts/styling-theming.md`) → Typography.
- **Status and feedback color by semantic role:** use a component variant first (`Badge`, `Alert`, `Button variant="destructive"`). On your own element, use the roles `{info|success|warning|danger|neutral}-{surface|border|solid|text|contrast|indicator}`, for example `bg-warning-surface text-warning-text border-warning-border`. Error text is `text-danger-text`. Never write the deprecated `--status-*`, `--alert-*` or `--destructive` tokens or their utilities (`bg-status-*`, `text-alert-*`, `bg-destructive`, `text-destructive`) in new code; the next major removes them. When you edit a screen that still uses them, replace them: `text-destructive` → `text-danger-text`, `bg-status-completed` → `bg-success-solid`, `bg-alert-warning-background` → `bg-warning-surface`. Full mapping: `styling-theming` (`concepts/styling-theming.md`) → Semantic color roles.
- **No duplicate actions:** an action lives in exactly one place — never repeat the same action in both `Layout.Header` and `ActionPanel`.
- **Action placement:** primary CTA + status in `Layout.Header`; workflow actions in `ActionPanel`; back/navigation in the breadcrumb — never in `ActionPanel`.
- **Metric tiles always go in a `Grid`** (`columns={{ initial: 1, md: 2, xl: 4 }}`) — never one-per-row.
- **Creating or editing a document is a routed full-page form** (`forms` (`patterns/forms.md`) → Page forms, or Steps). Documents carry line items and several field groups, and a dialog has nowhere to put them. A form in a dialog is for sub-elements and small entities instead — a product's variants, a user's or warehouse location's properties, an item's BOM rules — where the whole form is a handful of fields.
- **Forms use AppShell `Form` + `Field`**, submitting via `onFormSubmit` — never a bare `<form onSubmit>` with `FormData`. `onFormSubmit` reads registered `Field.Root`s, so every control (dropdowns included) just needs a wrapping `Field.Root name="…"` — no `name` on the control, no `useState`. React Hook Form is optional, consumer-installed, and only warranted for cross-field validation, field arrays, or a Zod resolver. Details in `Form` (`components/form.md`) and the `forms` (`patterns/forms.md`) pattern.
- **Form fields go in a container-based `Grid` (`columns` with a `max`)**, never a single stretched column or a hand-written `grid md:grid-cols-2`. `max` is the most columns shown (`2` for dialogs, sheets and most pages; `4` for document header fields) and it reflows by the grid's own width, with `gapX={6} gapY={4}`; size fields by their value, not their label: one short value (code, number, amount, date, status, single pick) keeps the default one column; a long or two-part value (full name, title, street line, date range) takes `Grid.Item colSpan={2}`; free text and anything that isn't a single value (notes, a `Textarea`, a sentence checkbox, a checkbox group, a file upload, an alert, a table, totals) takes `Grid.Item colSpan="full"`; don't widen a field just to fill a row, and don't size for mobile (narrow containers stack every field); put `Grid.Item` around the `Field.Root`, as a direct child of the grid; group 8+ fields into sections, each a `Fieldset` with a `Legend` and its own `Grid` (in a `Card` on a page, plain inside a Dialog or Sheet); mark a field required with `required` on its control (`isRequired` on `DatePicker` and `DateField`), never in the label text. Routed form pages set `Layout maxWidth` (`"lg"`, or `"xl"` with a section nav) so they don't stretch across wide screens. Modal forms pick `Dialog.Content size` by field count (`sm` up to 3, `md` up to ~6, `lg` for sections), put the `Form` in `Dialog.Body` and submit from `Dialog.Footer` with `form="<id>"`. Details in the `forms` (`patterns/forms.md`) pattern and `Grid` (`components/grid.md`).
- **Show or edit one record's fields with `DataCard` + `useDataCard`**, not a hand-built card of `Field`s with a separate edit dialog. Describe fields once in `fields` (`DescriptionCard`'s `key` / `label` / `type` / `meta` / `render`, plus `edit: { editorType, editorOptions, canEdit, validate }` for editable ones; the hint is `meta.tooltip`, shown in both modes) and pass the hook to `<DataCard value>`. Pass the record as `data`, straight from the query: the card follows it, except while editing. On its own the card only displays the record. When a card saves itself, give `useDataCard` an `onSave` and pass `actions={<DataCard.Actions />}`; leave both out when the page saves the whole document, and call `commitChanges()` on every card in one Save handler, then `replaceData({ ...order, ...allChanges })` with the page's record and `finishSave()` — never spread the cards' `data` together. Details in `DataCard` (`components/data-card.md`).
- **Show progress through a fixed sequence of steps with `Stepper`** — wizard steps, approval stages, quality gates — not Badges or hand-built dots. For local wizards, use `useStepper` for typed steps and `next` / `back` / `skip` / `moveStep` navigation, and pass its `steps` and `progress` to `Stepper`. `hasNext` / `hasPrevious` indicate navigation availability; `hasNext` stays true on the last step, and false means the flow is complete. Gate actions behind form validation, and call `next()` after successful final submission; the page owns submission state. For server-owned stages, pass the steps plus one `progress` value directly (`not-started`, or `started` with a `passedSteps` prefix of `complete` / `skipped` results). The current step and completion are derived from the prefix length — never supply per-step current/upcoming statuses; it collapses to "Step 2 of 4" in narrow containers by itself. Details in `Stepper` (`components/stepper.md`).
- **On-screen text is labels, values, states and actions:** a `description` or footer holds a value (a count, a date, a threshold, a consequence) or is left out, never a sentence that restates or explains its title. Brackets in a heading are only for a unit or a glossary term; put a unit in one place (column header, axis or input label); don't repeat a section heading as the label of the group inside it; don't use a placeholder to explain a field. Before/after examples: `ux-writing` (`concepts/ux-writing.md`).
- **Handle every state:** loading (skeleton), empty (labelled empty state), and error (inline + retry) — never ship only the happy path.
- **Keep UI language consistent:** apply the chosen language to navigation, component text, accessibility labels, and feedback. Use the catalog's `useT()` for rendered strings and `labels.t()` for `LocalizedString` metadata; keep server codes and comparison values untranslated. See `i18n/labels` (`patterns/i18n/labels.md`).
