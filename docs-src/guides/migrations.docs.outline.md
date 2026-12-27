---
kind: prose
slug: migrations
title: Migrations
description: Breaking changes and required migration steps for AppShell upgrades, newest first
---

# Migrations

Every change that requires you to edit your application before or after upgrading, newest first.

This page is deliberately narrow. It is **not** a changelog — see [`packages/core/CHANGELOG.md`](../packages/core/CHANGELOG.md) for the full release history including features and fixes. A change belongs here only if an app that does nothing will break, misbehave, or silently drift.

Each entry states which versions are affected, what breaks, how to detect it, and what to change. Entries stay here permanently; they are not pruned when they get old, because apps upgrade across arbitrary version gaps.

| Version       | Change                                                                                                                            |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 1.26.0        | [Variants named `danger` and `subtle`; old names are deprecated](#1260-variants-named-danger-and-subtle-old-names-are-deprecated) |
| 1.25.0        | [`Input` connects to `Field.Root`](#1250-input-connects-to-fieldroot)                                                             |
| 1.24.0        | [`DefaultSidebar` removes `hideHeader`](#1240-defaultsidebar-removes-hideheader)                                                  |
| 1.24.0        | [Scroll a dialog's content in `Dialog.Body`](#1240-scroll-a-dialogs-content-in-dialogbody)                                        |
| 1.24.0        | [DataTable returns `rowActivation` instead of `onClickRow`](#1240-datatable-returns-rowactivation-instead-of-onclickrow)          |
| 1.22.0        | [DataTable sorting uses one ordered-state callback](#1220-datatable-sorting-uses-one-ordered-state-callback)                      |
| 1.22.0        | [ActionPanel no longer registers CommandPalette actions](#1220-actionpanel-no-longer-registers-commandpalette-actions)            |
| 1.22.0        | [Error and action toasts stay until the user closes them](#1220-error-and-action-toasts-stay-until-the-user-closes-them)          |
| 1.21.0        | [Testing helpers deprecated in favour of TestingProvider](#1210-testing-helpers-deprecated-in-favour-of-testingprovider)          |
| 1.20.0        | [z-index tokens renamed; old names are aliases](#1200-z-index-tokens-renamed-old-names-are-aliases)                               |
| 1.18.0        | [Destructive colours now resolve to the danger roles](#1180-destructive-colours-now-resolve-to-the-danger-roles)                  |
| 1.17.0        | [Status and alert tokens now resolve to the colour roles](#1170-status-and-alert-tokens-now-resolve-to-the-colour-roles)          |
| 1.15.0        | [Base UI 1.8.0 breaks closed-`Select` and dialog-click tests](#1150-base-ui-180-breaks-closed-select-and-dialog-click-tests)      |
| 1.12.0        | [`DateField` / `DatePicker` field chrome moved to `Field.Root`](#1120-datefield--datepicker-field-chrome-moved-to-fieldroot)      |
| 1.11.0        | [React 19.2.7 and React Router v8 required](#1110-react-1927-and-react-router-v8-are-now-required)                                |
| 1.11.0        | [Non-modal `Sheet` renders no backdrop](#1110-non-modal-sheet-no-longer-renders-a-backdrop)                                       |
| 1.8.0         | [`stream` removed from `useAIChat()`](#180-stream-removed-from-useaichat)                                                         |
| 1.5.0 → 1.7.0 | [Remove the theme bridge workaround](#150--170-remove-the-theme-bridge-workaround)                                                |
| 1.5.0         | [`loader` removed from file-based pages](#150-loader-removed-from-file-based-page-definitions)                                    |
| 1.3.0         | [Column inference and badge defaults changed](#130-column-inference-and-badge-defaults-changed)                                   |
| 1.0.2         | [`Toaster` no longer accepts `richColors`](#102-toaster-no-longer-accepts-richcolors)                                             |
| before 1.0    | [Pre-1.0 breaking changes](#before-10)                                                                                            |

## 1.26.0: variants named `danger` and `subtle`; old names are deprecated

**Applies to:** apps that use `Button variant="destructive"` or `variant="secondary"`, a `Badge` or `Alert` `error` variant, or `variant: "destructive"` on an `ActionPanel` action or a DataTable row or selection action.

1.26.0 adds variant names that use the same words as the colour roles. The old names keep working and are deprecated. They will be removed in the next major. Nothing errors.

| Component                           | Deprecated name                          | New name                                    |
| ----------------------------------- | ---------------------------------------- | ------------------------------------------- |
| `Button`                            | `destructive`                            | `danger`                                    |
| `Button`                            | `secondary`                              | `subtle`                                    |
| `Badge`                             | `error`, `subtle-error`, `outline-error` | `danger`, `subtle-danger`, `outline-danger` |
| `Alert`                             | `error`                                  | `danger`                                    |
| `ActionPanel` and DataTable actions | `destructive`                            | `danger`                                    |

The new names render the same as the old names in every shipped palette. Two things can change when you rename:

- **`subtle` reads the neutral roles.** `Button variant="secondary"` reads `--secondary` and `--secondary-foreground`. `Button variant="subtle"` reads `--neutral-solid` and `--neutral-contrast`, the same roles as the `neutral` `Badge`. These roles default to `--secondary` and `--secondary-foreground`, so a theme that sets only `--secondary` sees no change. In a theme that sets `--neutral-solid` to a different colour, the renamed button takes that colour.
- **`data-variant` on `Badge` holds the name you pass.** A selector such as `[data-slot="badge"][data-variant="error"]` does not match a badge renamed to `danger`.

`toast.error`, `toastDefaults.error`, the `CsvImporter` `level` and the `useAIChat()` `status` are not renamed. They name an event or a state, not a colour variant.

How to detect it: search the app for `variant="destructive"`, `variant: "destructive"`, `variant="secondary"`, `variant="error"`, `subtle-error` and `outline-error`. Check the values of `badgeVariantMap` too.

What to change:

```tsx
// Before
<Button variant="destructive">Delete</Button>
<Button variant="secondary">Export</Button>
<Badge variant="subtle-error">Rejected</Badge>
<Alert.Root variant="error">…</Alert.Root>

// After
<Button variant="danger">Delete</Button>
<Button variant="subtle">Export</Button>
<Badge variant="subtle-danger">Rejected</Badge>
<Alert.Root variant="danger">…</Alert.Root>
```

The decision record is `decisions/semantic-color-roles.md`.

## 1.25.0: `Input` connects to `Field.Root`

**Applies to:** apps that render `Input` inside a `Field.Root`, directly or through a component of their own, or wrap it in `Field.Control` (`<Field.Control render={<Input />} />`).

`Input` now connects to the nearest `Field.Root`, like `Select`, `Textarea` and the other AppShell controls. Inside a field it gets the label, description and error wiring, inherits the field's `disabled` state, and registers its value with `Form` under the field's `name`. An `Input` with its own `name`, such as one from React Hook Form's `register()`, keeps that name on the element. Outside a `Field.Root` nothing changes. Most apps need no change; check these cases:

- **`<Field.Control render={<Input />} />` is deprecated.** It still works: the field keeps one control and the same values. It logs a console warning once per mounted `Input`. Replace it with `<Input />` directly under `Field.Root`, moving the `Field.Control` props onto it. The `no-field-control-input` rule in `@tailor-platform/eslint-plugin-app-shell` finds these.
- **Constraints now block `onFormSubmit`.** Inside a `Form`, an `Input` with `required`, `type="email"`, `type="url"`, `min`, `max`, `step` or `pattern` blocks submission while its value is invalid, even with `noValidate`. A `type="number"` input without `step` rejects decimals. Add `step` or remove a constraint you don't mean to enforce, and show the reason with `Field.Error`.
- **Values you mirrored in state now also reach `onFormSubmit`.** If your submit handler merged `onFormSubmit` values with state, or fell back to the old value (`values.name ?? record.name`), the typed value now wins.
- **Several `Input`s in one `Field.Root` share one id**, and only the last one's value is submitted. Give each input its own `Field.Root`, or move the list out of the `Field.Root` and label it with `aria-labelledby`.
- **An `Input` inside another control's `Field.Root` takes over the field.** For example, a search box inside your own picker: the field's label points at the search box and its value is the search text. Move the search box out of the `Field.Root`.
- **Tests that mock `@tailor-platform/app-shell`** and render `Input` as a plain `<input>` no longer match the real behaviour. Update the mock, or render the real `Input`.

To find these, search for `<Input` inside `Field.Root`, and for `render={<Input`.

Before:

```tsx
<Field.Root name="email">
  <Field.Label>Email</Field.Label>
  <Field.Control render={<Input />} type="email" />
</Field.Root>
```

After:

```tsx
<Field.Root name="email">
  <Field.Label>Email</Field.Label>
  <Input type="email" />
</Field.Root>
```

## 1.24.0: `DefaultSidebar` removes `hideHeader`

**Applies to:** apps passing `hideHeader` or `header={null}` to `DefaultSidebar`, `SidebarLayout.DefaultSidebar`, or `GlobalHeaderLayout.DefaultSidebar`.

Search for `hideHeader` on these components. Replace it with `header={null}` to hide the entire header row, including its toggle. If visibility is conditional, pass `null` when hidden and your custom header (or `undefined` for the default) otherwise.

```tsx
// Before
<SidebarLayout.DefaultSidebar hideHeader />

// After
<SidebarLayout.DefaultSidebar header={null} />
```

`header={null}` no longer falls back to the built-in title and toggle. If you relied on that fallback, omit `header` or pass `undefined`. `GlobalHeaderLayout.DefaultSidebar` still omits the stock row by default; pass `header` to render custom content above the navigation. On tablets, a custom sidebar header appears in the open drawer, not in the collapsed icon rail.

## 1.24.0: scroll a dialog's content in `Dialog.Body`

**Applies to:** dialogs that made `Dialog.Content` a flex column themselves (for example `className="flex flex-col max-h-[85vh]"`) and gave a direct child its own scroll area (`min-h-0 flex-1 overflow-y-auto`) to keep the header and footer in view.

`Dialog.Content` is now a flex column by default, and only `Dialog.Body` shrinks in it: every other direct child keeps its full height. A hand-made scroll area therefore grows to fit its content, and the whole dialog scrolls instead, header and footer included. Nothing errors.

To find these, search for `Dialog.Content` with `flex-col` in its `className`, or for `overflow-y-auto` on a direct child of `Dialog.Content`.

Before:

```tsx
<Dialog.Content className="flex max-h-[85vh] flex-col">
  <Dialog.Header>…</Dialog.Header>
  <div className="min-h-0 flex-1 overflow-y-auto">{list}</div>
</Dialog.Content>
```

After:

```tsx
<Dialog.Content className="max-h-[85vh]">
  <Dialog.Header>…</Dialog.Header>
  <Dialog.Body>{list}</Dialog.Body>
</Dialog.Content>
```

## 1.24.0: DataTable returns `rowActivation` instead of `onClickRow`

**Applies to:** apps that read `onClickRow` from the return value of `useDataTable()` or supply it in a hand-built `DataTable.Root` value.

`UseDataTableReturn.onClickRow` was replaced by `rowActivation`. Apps that pass the hook result directly to `DataTable.Root` need no changes. The `onClickRow` hook option and `useDataTableContext().onClickRow` still work but are deprecated. Migrating to the new `rowInteraction` option is not required for this upgrade.

How to detect it: search for `onClickRow` reads or destructuring on the hook result and for hand-built root values with an `onClickRow` field. An old field on an untyped root value is ignored, so row clicks may stop working without a type error.

To call the legacy callback from the hook result:

```ts
// Before
table.onClickRow?.(row);

// After
if (table.rowActivation?.type === "legacy") {
  table.rowActivation.onClick(row);
}
```

For a hand-built root value, replace `onClickRow: handleRowClick` with `rowActivation: { type: "legacy", onClick: handleRowClick }`.

## 1.22.0: DataTable sorting uses one ordered-state callback

**Applies to:** apps upgrading to 1.22.0 or later that call `useDataTable().onSort`, supply hand-built `DataTable.Root` values or contexts with `onSort`, or implement custom `CollectionControl` objects.

`onSort(field, direction)` has been removed from `UseDataTableReturn` and `DataTableContextValue`. All sorting actions now use `onSortStatesChange(nextStates)`, passing the complete ordered list once. This is an update request, not a notification fired when sorting changes elsewhere. Apps that only pass `control` from `useCollectionVariables` to `useDataTable` need no wiring changes.

How to detect it: search for `onSort`, custom `CollectionControl` implementations, and manually constructed `DataTable.Root` values. Old callback accesses and typed values fail TypeScript checks; an untyped hand-built root with only `onSort` no longer enables sortable headers or the Sort control.

For direct calls, build the desired next list explicitly:

```ts
// Before: set a field's sort direction.
table.onSort?.("name", "Desc");

// After: update it in place if present, or add it according to the sort mode.
const existing = table.sortStates.some((sort) => sort.field === "name");
const next = existing
  ? table.sortStates.map((sort) =>
      sort.field === "name" ? { ...sort, direction: "Desc" as const } : sort,
    )
  : table.sortMultiple
    ? [...table.sortStates, { field: "name", direction: "Desc" as const }]
    : [{ field: "name", direction: "Desc" as const }];
table.onSortStatesChange?.(next);
```

For a hand-built root, replace the field-level callback with an ordered-list setter:

```tsx
<DataTable.Root
  value={{ ...table, sortStates, sortMultiple: true, onSortStatesChange: setSortStates }}
>
  <DataTable.Table />
  <DataTable.SortSettings />
</DataTable.Root>
```

`CollectionControl.setSortStates` is now required. Custom controls must replace their sort list and reset pagination in the same operation, for example `setSortStates(next) { setSortStatesState(next); resetPage(); }`. DataTable invokes it on the control, so methods may use `this`. The collection's existing `setSort` and `clearSort` remain available for non-DataTable callers; there is no fallback to those methods.

There is also a behavior change in single-sort mode: only adding a new field replaces the existing keys. Changing direction or removing an existing field preserves all other keys and their priority, even if multiple keys were restored from persisted state. Previously a header direction change cleared the other keys. Headers and SortSettings now share the same rules. To enforce exactly one key on every update in application code, explicitly pass only that key.

## 1.22.0: ActionPanel no longer registers CommandPalette actions

**Applies to:** apps upgrading to 1.22.0 or later that rely on `ActionPanel` actions appearing in the CommandPalette automatically. This is a breaking behavior change shipped in a minor release.

`ActionPanel` now only renders action rows. Rendering a panel no longer makes its actions searchable or executable through `Cmd+K` / `Ctrl+K`. There is no TypeScript error: those actions silently disappear from the palette unless the app registers them explicitly. Row clicks, `disabled`, `loading`, and `variant` keep their existing behavior.

How to detect it: find `ActionPanel` usages and check whether their actions are expected in the CommandPalette without a corresponding `useRegisterCommandPaletteActions` call.

Before — rendering the panel also registered its enabled actions:

```tsx
<ActionPanel title="Order Actions" actions={actions} />
```

After — register the desired actions explicitly in a component inside `AppShell`:

```tsx
import {
  ActionPanel,
  type ActionPanelProps,
  useRegisterCommandPaletteActions,
} from "@tailor-platform/app-shell";

function OrderActions({ actions }: { actions: ActionPanelProps["actions"] }) {
  useRegisterCommandPaletteActions(
    "Order Actions",
    actions.flatMap((action) =>
      !action.disabled && !action.loading && !action.confirmation && action.onClick
        ? [{ key: action.key, label: action.label, icon: action.icon, onSelect: action.onClick }]
        : [],
    ),
  );

  return <ActionPanel title="Order Actions" actions={actions} />;
}
```

The filter preserves the old eligibility rules and maps `onClick` to the hook's `onSelect`. You can instead register only the actions you want in the palette. Registration is removed when the calling component unmounts. If panel actions should not appear in the palette, no application change is needed.

`ActionPanel` itself no longer requires a CommandPalette provider and can be rendered outside `AppShell`. The registration hook still requires `AppShell`.

Test `ActionPanel` or a presentation-only component directly without `AppShell`; a screen that calls the registration hook still needs `AppShell` in its tests. If you extract registration logic for reuse, use a custom hook and test it with `renderHook` and an `AppShell` + `AppShellTestingProvider` wrapper; see the [Testing guide](./concepts/testing.md#test-commandpalette-actions).

## 1.22.0: error and action toasts stay until the user closes them

**Applies to:** apps that show toasts through `useToast`.

Before 1.22.0, every toast closed after 4 seconds and had no close button, because AppShell passed no options and Sonner's defaults applied. From 1.22.0, `toast.error(...)`, the error state of `toast.promise(...)`, and any toast with an `action` get `duration: Infinity` and `closeButton: true`: they stay until the user closes them. Success, info, warning and plain toasts without an `action` are unchanged. Nothing errors; the change is only visible on screen.

How to detect it: search the app for `toast.error(`, `toast.promise(` and toasts with `action:`. Look for places that show many errors in a row (for example, one per rejected edit): up to 3 toasts are visible, and with sticky errors they now stay until closed. Also check code that relied on an error toast closing by itself.

What to change:

- To keep the previous behavior, set both fields for the kind in the `toastDefaults` prop of `AppShell`. A field set there replaces that field only, so both fields are needed:

  ```tsx
  <AppShell
    toastDefaults={{
      error: { duration: 4000, closeButton: false },
      action: { duration: 4000, closeButton: false },
    }}
    modules={modules}
  />
  ```

- To change one field, set only that field. `toastDefaults={{ error: { duration: 10_000 } }}` closes errors after 10 seconds and keeps the close button.
- To change a single call, pass `duration` or `closeButton` to it. The call's options win over `toastDefaults`.
- If a screen shows many errors in a row, give the call an `id` so that the new toast replaces the previous one: `toast.error(message, { id: "price-error" })`.

An empty object for a kind, such as `error: {}`, is a type error. The prop is documented in [AppShell](./components/app-shell.md#toastdefaults), and the toast rules in [`useToast`](./api/use-toast.md).

## 1.21.0: testing helpers deprecated in favour of TestingProvider

**Applies to:** tests importing `AppShell` or `TestAppShellProps` from `@tailor-platform/app-shell/testing`.

The existing `/testing` exports `AppShell` and `TestAppShellProps` remain available but are marked `@deprecated`. No immediate migration is required. For new page and integration tests, import `AppShell` and `AppShellProps` from the main entry and move the initial history stack to `AppShellTestingProvider` from `/testing`. The provider requires `initialEntries: string[]`; neither the main AppShell nor the provider accepts a `memory` prop.

Before:

```tsx
import { AppShell, type TestAppShellProps } from "@tailor-platform/app-shell/testing";

const props: TestAppShellProps = {
  modules,
  memory: true,
  initialEntries: ["/orders/A42"],
};

render(<AppShell {...props} />);
```

After:

```tsx
import { AppShell, type AppShellProps } from "@tailor-platform/app-shell";
import { AppShellTestingProvider } from "@tailor-platform/app-shell/testing";

const props: AppShellProps = { modules };

render(
  <AppShellTestingProvider initialEntries={["/orders/A42"]}>
    <AppShell {...props} />
  </AppShellTestingProvider>,
);
```

Inside the provider, AppShell uses memory routing without changing `window.location`. Outside it, AppShell uses browser routing, so tests that use the deprecated testing AppShell without memory routing can migrate to the main AppShell without a provider. Provider-based tests use the same `AppShellRegister` augmentation as the application. `TestRouter` and `TestRouterProps` are unchanged and remain supported for focused component unit tests; they are not replaced by `AppShellTestingProvider`.

To migrate existing page and integration tests, search imports for `AppShell` or `TestAppShellProps` from `/testing`, and move any `memory` / `initialEntries` AppShell props into the provider setup. Existing focused `TestRouter` tests may remain unchanged. See the [Testing guide](./concepts/testing.md) for the full testing setup.

## 1.20.0: z-index tokens renamed; old names are aliases

**Applies to:** apps whose theme overrides `--z-sidebar`, `--z-sidebar-rail`, `--z-popup` or `--z-overlay`, and apps that reference those names on their own elements.

1.20.0 names the z-index tokens by layer: `--z-nav` (10), `--z-portal` (50) and `--z-toast` (100). The old names keep working: `--z-sidebar` is now `var(--z-nav)`, and `--z-popup` and `--z-overlay` are both `var(--z-portal)`. They are deprecated and will be removed in the next major. Nothing errors, and nothing moves. Two things change silently:

- **Themes that override an old name no longer reach the components.** The sidebar reads `--z-nav`; dialogs, sheets, menus, selects, comboboxes and tooltips read `--z-portal`. An override of `--z-popup` or `--z-overlay` still changes `z-[var(--z-popup)]` on your own elements, but not AppShell's layers. There is one token for the whole portal band because popups and overlays share the value on purpose: the order inside the band is the order of opening, so a `Select` inside a `Dialog` is above it. Raising one above the other puts a `Select` or `Menu` opened inside a `Dialog` behind the dialog.
- **`--z-sidebar-rail` is no longer read by AppShell.** The sidebar rail orders itself inside the sidebar. The variable is still declared (20) for elements of your own that reference it, and it leaves the documented table.

How to detect it: search the app for `--z-sidebar`, `--z-popup` and `--z-overlay` in class names and in theme CSS. Open a `Dialog` with a `Select` inside it, a `Dialog` over a `Sheet`, and fire a toast over each after upgrading; the order should not change.

What to change:

- Replace `--z-sidebar` with `--z-nav`, and `--z-popup` and `--z-overlay` with `--z-portal`, in class names such as `z-[var(--z-portal)]` and in theme CSS.
- In a theme that moves AppShell's layers, set `--z-nav`, `--z-portal` or `--z-toast` instead of the old names. Remove the old names from the theme.
- Do not set `--z-sidebar-rail`; it no longer affects the rail.

The tokens are documented in [Styling & theming](./concepts/styling-theming.md#z-index). The decision record is `decisions/floating-ui-stacking.md`.

## 1.18.0: destructive colours now resolve to the danger roles

**Applies to:** apps that show `Button variant="destructive"` in dark mode, apps that use `text-destructive`, `border-destructive` or `bg-destructive` on their own elements, and apps whose theme overrides `--destructive` or `--destructive-foreground`.

1.18.0 makes `--destructive` and `--destructive-foreground` aliases of `--danger-solid` and `--danger-contrast`. The names, `Button variant="destructive"` and `text-destructive` keep working. Nothing errors. `--destructive`, `--destructive-foreground` and their utilities are deprecated and will be removed in the next major; `Button variant="destructive"` will be renamed to `danger` then. Three things change silently:

- **Dark-mode `Button variant="destructive"` is a full `#dc2626` fill.** It was `#f87171` at 60% opacity. The text is `--danger-contrast` (white) and the hover fill is `--danger-solid-hover` instead of 90% opacity. Light mode keeps `#dc2626`.
- **`text-destructive` resolves to the solid.** In dark mode it changes from `#f87171` to `#dc2626`, which is 3.71:1 on the dark card, below 4.5:1 for text. Components shipped with AppShell now use `text-danger-text` for error text, and invalid borders and focus rings read `--danger-solid`. In dark mode the invalid border changes from `#f87171` to `#dc2626`.
- **Themes that override `--destructive` no longer reach the components.** `Button`, invalid `Input`, `Textarea`, `Checkbox`, `Field` and `DateField` borders and rings, error text and the `CsvImporter` error cells read `--danger-*`. An override of `--destructive` still changes `bg-destructive` and `text-destructive` on your own elements, so the two reds can drift apart. The `cream` and `bloom` palettes no longer set `--destructive`; their values were the same as the default.

How to detect it: search the app for `destructive` in class names and in theme CSS, including Theme Generator output that sets `--destructive`. In JS and TS files, the `no-deprecated-tokens` rule in `@tailor-platform/eslint-plugin-app-shell` reports these names and the role to use instead. The rule is available from version 0.2.0 of the plugin, and it does not read CSS files. Compare `Button variant="destructive"`, an invalid `Input` and an error message in light and dark mode after upgrading.

What to change:

- For text, replace `text-destructive` with `text-danger-text`. For fills, replace `bg-destructive` with `bg-danger-solid`, and `text-destructive-foreground` with `text-danger-contrast`.
- For tints and borders, use `bg-danger-surface` and `border-danger-border` instead of `bg-destructive/10` and `border-destructive/30`.
- In a theme that recolours destructive actions, set `--danger-solid` (and `--danger-solid-hover`, `--danger-text`, `--danger-contrast` as needed) instead of `--destructive`. Remove `--destructive` and `--destructive-foreground` from the theme.

The roles are documented in [Styling & theming](./concepts/styling-theming.md#brand--action). The decision record is `decisions/semantic-color-roles.md`.

## 1.17.0: status and alert tokens now resolve to the colour roles

**Applies to:** apps that use `bg-status-*`, `text-status-*` or `bg-alert-*` utilities, and apps whose theme overrides `--status-*`, `--alert-*` or `--destructive` to recolour `Badge`, `Alert`, `CsvImporter` or `MetricCard`.

1.17.0 adds semantic colour roles, `--{info|success|warning|danger|neutral}-{surface|surface-hover|border|solid|solid-hover|text|contrast|indicator}`, bridged as Tailwind colours such as `bg-success-surface` and `text-danger-text`. The old `--status-*` and `--alert-*` tokens still exist and still work, but they no longer hold their own colours: each one now resolves to a role (for example `--status-completed` is `var(--success-solid)`). They are deprecated and will be removed in the next major. Nothing errors. Three things change silently:

- **Colours change.** `bg-status-*` and `bg-alert-*` resolve to the role values. For example `bg-status-completed` is `#15803d` instead of `#22c55e`. `--status-default` follows `--muted-foreground` instead of a fixed `#737373`.
- **Component recolouring moves to the roles.** `Badge`, `Alert`, `CsvImporter` and `MetricCard` read the roles directly. A theme that overrides `--status-*` or `--alert-*` no longer changes these components; override `--{intent}-*` instead. `Badge` `error` / `subtle-error` and `Alert` `error` read `--danger-*`, so overriding `--destructive` no longer reaches them either. `Button variant="destructive"` and `text-destructive` still follow `--destructive`.
- **`text-status-*` loses contrast in dark mode.** The `--status-*` values are now the step-9 fills, which are below 4.5:1 as text on the dark card.

How to detect it: search the app for `status-`, `alert-` and theme overrides of `--status-`, `--alert-` and `--destructive`. In JS and TS files, the `no-deprecated-tokens` rule in `@tailor-platform/eslint-plugin-app-shell` reports these names and the role to use instead. The rule is available from version 0.2.0 of the plugin, and it does not read CSS files. Compare `Badge` and `Alert` in light and dark mode after upgrading.

What to change:

- Replace `text-status-completed` with `text-success-text`, `text-status-attention` with `text-warning-text`, `text-status-danger` with `text-danger-text`, and `text-status-neutral` with `text-info-text`.
- Replace `bg-status-completed/10 border-status-completed/30` style tints with `bg-success-surface border-success-border`. The same applies to the other intents and to `bg-alert-*` / `border-alert-*`.
- In a theme that recolours the status components, set the roles (`--success-solid`, `--danger-text`, ...) instead of `--status-*`, `--alert-*` or `--destructive`.

The roles are documented in [Styling & theming](./concepts/styling-theming.md#semantic-color-roles). The decision record is `decisions/semantic-color-roles.md`.

## 1.15.0: Base UI 1.8.0 breaks closed-`Select` and dialog-click tests

**Applies to:** apps with unit tests that assert `Select` options without opening the `Select`, and apps with Playwright tests that click buttons inside a `Dialog` or `AlertDialog`.

1.15.0 updates the bundled `@base-ui/react` from 1.6.0 to 1.8.0 (1.12.0 to 1.14.0 used 1.6.0). The AppShell API is unchanged and the app behaves the same for the people using it. Two upstream behaviour changes do break tests that relied on the old behaviour, so an app that changes nothing can still go red in CI after upgrading. The fix is in the tests, not the app.

### `Select` options are not in the DOM until it opens

A closed `Select` used to render its options into the DOM. It no longer does, so a test that asserts option text with `getByText` on a closed `Select` fails with "Unable to find an element".

Open the `Select` first, then wait for the option:

```tsx
await userEvent.click(screen.getByRole("combobox", { name: "Auto Renewal Period" }));
expect(await screen.findByText("1 Month")).toBeInTheDocument();
```

### Dialog scroll lock can move a button under a Playwright click

Opening a `Dialog` or `AlertDialog` applies a scroll lock that shifts the layout slightly. Playwright can judge a button stable and then click where it used to be, so the click lands on the backdrop and closes the dialog. The test then times out waiting for the dialog, and the Playwright call log shows the click being retried after "element was detached from the DOM".

Press the button instead of clicking it. `press` does not use coordinates, so the layout shift cannot affect it:

```ts
const confirm = page.getByRole("alertdialog").getByRole("button", { name: "Delete" });
await expect(confirm).toBeVisible();
await confirm.press("Enter");
```

Do not reach for `click({ force: true })`. It only skips Playwright's stability check, and the click can still miss.

## 1.12.0: `DateField` / `DatePicker` field chrome moved to `Field.Root`

**Applies to:** apps passing `label`, `description`, `errorMessage`, or `hideTimeZone` to `DateField` or `DatePicker`.

The date controls now follow the same composition model as `Field`, `Select`, `Combobox`, and `Autocomplete`. Field chrome (`label`, `description`, `errorMessage`) has moved out of the control and into `Field.Root`. `hideTimeZone` is removed — it was accepted by the prop types but had no effect.

TypeScript will error on the removed props; delete them and compose with `Field.Root` instead.

Both examples use `useTimeZone()` at the top level of the component so the minimum date follows AppShell's configured timezone.

Before:

```tsx
const timeZone = useTimeZone();

<DatePicker
  label="Delivery date"
  description="When should we ship your order?"
  minValue={timeZone.today()}
  errorMessage={error}
  isInvalid={!!error}
/>;
```

After:

```tsx
const timeZone = useTimeZone();

<Field.Root invalid={!!error}>
  <Field.Label>Delivery date</Field.Label>
  <DatePicker aria-label="Delivery date" minValue={timeZone.today()} />
  <Field.Description>When should we ship your order?</Field.Description>
  <Field.Error match={!!error}>{error}</Field.Error>
</Field.Root>;
```

`isInvalid` remains a top-level prop for externally-controlled invalid styling. Semantic date props (`isRequired`, `isDisabled`, `isReadOnly`, `minValue`, `maxValue`, `isDateUnavailable`) remain top-level and unchanged. Standalone usage still works with an accessible name:

```tsx
<DateField aria-label="Invoice date" />
```

## 1.11.0: React 19.2.7 and React Router v8 are now required

**Applies to:** every app upgrading to 1.11.0.

The minimum supported `react` and `react-dom` is raised to `19.2.7`, and AppShell moves to React Router v8. React 18 is no longer supported.

Upgrade `react` and `react-dom` to `>=19.2.7` in the same change. If your app imports from `react-router` directly, review the React Router v8 release notes for its own breaking changes — AppShell re-exports a subset (`useNavigate`, `useParams`, `useLocation`, and friends), and those are unaffected.

Note that 1.10.1 deliberately stayed on React Router v7 to pick up its security fixes while avoiding v8. Going 1.10.1 → 1.11.0 therefore crosses a router major.

## 1.11.0: non-modal `Sheet` no longer renders a backdrop

**Applies to:** apps using `<Sheet.Root modal={false}>`.

A non-modal sheet previously still rendered a backdrop, dimming and blocking the page behind it. It now omits the backdrop, which is what `modal={false}` implies. Nothing errors — the page behind simply stays undimmed and interactive.

If you relied on the dimming, drop `modal={false}` and use a modal sheet.

## 1.8.0: `stream` removed from `useAIChat()`

**Applies to:** apps passing `stream` to `useAIChat()`, or constructing an `AIGatewayChatRequest` by hand.

AppShell now selects streaming or JSON transport automatically from the model, so the option is gone. TypeScript errors on the removed property; delete it. There is no replacement.

## 1.5.0 → 1.7.0: remove the theme bridge workaround

**Applies to:** apps that pasted the `@theme inline` block, `@custom-variant dark`, and AppShell's palette into their entry CSS — the workaround for `styles` shipping without the Tailwind bridge.

**`styles` regained the bridge in 1.7.0.** On 1.5.0–1.6.1 the workaround is load-bearing, so upgrade to 1.7.0 or later _before_ deleting any of it. Remove it earlier and every AppShell-token utility — `bg-card`, `bg-background`, `text-muted-foreground`, `border-border` — stops resolving, while `dark:` variants fall back to Tailwind's `prefers-color-scheme` default and stop tracking the `.dark` class.

From 1.7.0 the workaround is not merely redundant. It actively breaks dark mode, and the build succeeds with no warning:

- Your pasted `:root` and `.dark` blocks are unlayered, so they beat AppShell's layered default palette. Colours freeze at the values you copied, and any surface AppShell has added since has no dark value at all — so it renders light colours in dark mode: white text on white cards, unreadable disabled inputs.
- `@custom-variant dark (&:is(.dark *))` overrides AppShell's `&:where(.dark, .dark *)`. The `:is(.dark *)` form matches only _descendants_ of `.dark`, so `dark:` utilities stop applying to the `.dark` element itself.

### Removing it

Delete from your entry CSS:

- the `@theme inline { … }` block,
- the `@custom-variant dark (…)` rule,
- every `:root` and `.dark` block copied from AppShell's palette — **all** of it, including the `*-foreground` pairs, `--status-*`, `--alert-*`, `--sidebar-*` and `--semantic-shadow-*`. The foregrounds are what leave text white on white, so a partial deletion reproduces the bug.
- any `@import "@tailor-platform/app-shell/theme.css"` (a no-op shim since 1.6.0, kept only so older apps keep building).

To find it, search every CSS file the app loads — not just the entry point, since `app/` and `styles/` are as common as `src/`:

```bash
grep -rnE "@theme inline|@custom-variant|app-shell/theme\.css|--(card|popover|muted|sidebar|destructive|accent)(-foreground)?:" --include="*.css" --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.next .
```

Excluding `node_modules` matters: AppShell's own palette files declare these tokens too, and they must not be touched. In your own CSS, hits are either the workaround, which goes, or deliberate overrides, which should take the `:root` / `:root.dark` form described in [Theming with CSS variables](./concepts/styling-theming.md#theming-with-css-variables).

What remains is short — [`examples/vite-app/src/index.css`](../examples/vite-app/src/index.css) is a working reference for the shape (it also imports a branded palette, which is optional):

```css
@import "tailwindcss";
@import "@tailor-platform/app-shell/styles";

html,
body {
  margin: 0;
  padding: 0;
}
```

### Verifying

Toggle dark mode and confirm a real surface changes: inspect a `Card` and watch its computed `background-color` go from `rgb(255, 255, 255)` to `rgb(23, 23, 23)` on the default palette.

Reading the token directly also works — `getComputedStyle(document.documentElement).getPropertyValue("--card")` returns the winning declaration, so a stale copy shows up as its own value. Compare against the value the default palette resolves to: in dark mode `--card` returns `#171717`, the gray step it reads. (1.17.0 and earlier return `rgba(23, 23, 23, 1)`.) A copy in your own CSS shows up in the notation you wrote.

## 1.5.0: `loader` removed from file-based page definitions

**Applies to:** file-based routing apps that set `loader` in `Page.appShellPageProps`.

`loader` was an incomplete API exposed by accident, and `guards` is now the single source of page-level route behaviour. Move any access checks into a guard, and any data loading into the page component or your data layer.

## 1.3.0: column inference and badge defaults changed

**Applies to:** apps using `inferColumns()`, or `DataTable`'s status badges.

Two changes that alter rendering without any error:

- `inferColumns()` no longer sets a default `render`. A column with neither an explicit `type` nor `render` now displays `—` for null and empty values, matching typed-column behaviour.
- Badge variant resolution moved into a shared helper whose default is `outline-neutral`. `DataTable` previously defaulted to `neutral`, so unstyled status badges change appearance.

Set `type` or `render` explicitly on any column whose previous rendering you want back, and pass an explicit variant where the old badge styling mattered. `BadgeVariantType` is deprecated in favour of `BadgeVariant`.

## 1.0.2: `Toaster` no longer accepts `richColors`

**Applies to:** apps passing `richColors` to `<Toaster>`.

The prop is removed, and toasts no longer colour-code the success, error, warning, and info variants. TypeScript errors on the prop; delete it.

## Before 1.0

Pre-1.0 releases changed the public API often, mostly around authentication and routing. If you are upgrading from a 0.x version, work through these in order — several supersede each other, so applying them out of sequence will not land you in the right place.

Each is summarised here; [`packages/core/CHANGELOG.md`](../packages/core/CHANGELOG.md) carries the full before/after code for every one.

| Version | Change                                                                                                                                                                                                                                                                                                                                                                             |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.33.0  | `AsyncFetcherFn` receives `string \| null` instead of `string`. It is called with `null` when the user has typed nothing — return initial items, or an empty array to show nothing until they type.                                                                                                                                                                                |
| 0.28.0  | `EnhancedAuthClient.getAuthHeadersForQuery()` removed. Pass `fetch: authClient.fetch` to your GraphQL client instead; it handles DPoP proofs and token refresh transparently.                                                                                                                                                                                                      |
| 0.27.0  | Module-level `guards` and `loaders` no longer cascade to child resources — declare them on each resource or page. A module without a `component` no longer auto-redirects to its first visible resource and must declare `guards`, or it throws at runtime.                                                                                                                        |
| 0.26.0  | Authentication moved to `@tailor-platform/auth-public-client` with DPoP. `AuthProvider` requires a `client` from `createAuthClient`, `apiEndpoint` is gone, `useAuth` returns its fields directly rather than under `authState`, and built-in user fetching (`meQuery`, `AuthState.user`, `DefaultUser`, `AuthRegister`) is removed — fetch the user with your own GraphQL client. |
| 0.24.0  | `accessControl` replaced by the `guards` array on `defineModule`/`defineResource`. `RedirectConfig` and `redirectToResource` removed — use `guards` with `redirectTo()`.                                                                                                                                                                                                           |
| 0.19.0  | `BuiltinIdPAuthProvider` → `AuthProvider`, `useBuiltinIdpAuth` → `useAuth`. The `buildAuthorizationUrl`, `exchangeCodeForToken`, `prepareLogin`, and `handleOAuthCallback` utilities are no longer exported.                                                                                                                                                                       |
| 0.13.0  | `defaultResourceRedirectPath` removed from `defineModule` in favour of a `redirectToResource` helper — which 0.24.0 then removed in turn. Coming from 0.13.0 or earlier, go straight to the 0.24.0 form: `guards` with `redirectTo()`.                                                                                                                                             |
| 0.4.0   | `meta.title` no longer renders the page title automatically. The title is passed to the resource component via props (`ResourceComponentProps`); render it yourself.                                                                                                                                                                                                               |
