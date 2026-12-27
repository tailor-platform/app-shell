# @tailor-platform/app-shell

## 1.25.1

### Patch Changes

- 2199fbe: Update the CSV parser to fix a denial-of-service vulnerability when importing CSV files with quoted fields (GHSA-2m3w-6mh6-8j3w).
- aecfd3e: Keep Inter and Noto Sans JP as separate WOFF2 assets instead of embedding them in the precompiled stylesheet. The existing `@tailor-platform/app-shell/styles` import still loads both fonts, but browsers can fetch only the subsets needed by the page.

## 1.25.0

### Minor Changes

- 6a25ca3: Add `LineItems` and `useLineItems` for editing a document's rows in place, adding or removing rows, and reordering with drag handles or the keyboard.
  Use `edit.validate(value, row)` to return a validation message or `null` before LineItems adopts a cell value. A validator that throws or rejects fails save preparation rather than reporting invalid input.
  Inspect net changes with `getChanges()` or use `commitChanges()` to confirm cell drafts before saving through your own backend.
  
  ```tsx
  import { LineItems, useLineItems } from "@tailor-platform/app-shell";
  
  type OrderLine = {
    id?: string;
    item: string;
    quantity: number | null;
    status: "open" | "fulfilled";
  };
  
  function OrderLines({ rows }: { rows: OrderLine[] }) {
    const items = useLineItems<OrderLine>({
      defaultLines: rows,
      columns: [
        {
          accessorKey: "item",
          label: "Item",
          edit: { editorType: "text", clearValue: false },
        },
        {
          accessorKey: "quantity",
          label: "Quantity",
          type: "number",
          typeOptions: { maxDecimals: 2 },
          edit: {
            editorType: "number",
            validate: (value) => (value !== null && value < 0 ? "Quantity cannot be negative" : null),
          },
        },
        {
          accessorKey: "status",
          label: "Status",
          type: "badge",
          typeOptions: { badgeVariantMap: { open: "info", fulfilled: "success" } },
          edit: {
            editorType: "combobox",
            clearValue: false,
            editorOptions: {
              options: [
                { value: "open", label: "Open" },
                { value: "fulfilled", label: "Fulfilled" },
              ],
            },
          },
        },
      ],
    });
  
    return (
      <LineItems.Root value={items}>
        <LineItems.Table aria-label="Order lines" />
      </LineItems.Root>
    );
  }
  ```
- dda4ad0: Add `DataCard` and `useDataCard` for showing one record's fields and, when you opt in, editing them in place. Describe fields with `DataCardFieldDefinition`: choose a built-in `type` and its `typeOptions`, or supply a custom `render`. Fields take an optional `edit: { editorType, editorOptions, canEdit, validate }` (`text`, `textarea`, `number`, `date`, `combobox`), and both modes share one grid, so nothing moves when editing starts. Fields are laid out with `Grid`: the card's `maxColumns` sets `columns={{ max }}`, and fields take `colSpan`.
  
  As in `DataTable`, a `money` field accepts `typeOptions.currency` as a currency code or a record callback. A `link` field requires `typeOptions.href`, a callback that can return `null` or `undefined` to show plain text.
  
  `DescriptionCard` now shows `meta.tooltip`, from an info icon next to the label. The setting was already accepted but never shown, so fields that set it gain the icon. Set `tooltip` directly on a `DataCard` field to show the same hint in both view and edit mode.
  
  The hook takes the record as `data` and follows it like `DescriptionCard`, so a refetch shows up; while editing it keeps the record that editing started from. It owns the unsaved changes: `isDirty`, `getChanges()`, `commitChanges()`, `isSaveLocked`, `savedData`, `replaceData()`, `finishSave()` and `revert()`. A card shows its record without buttons; `actions` adds your own to the header. For a card that saves itself, give the hook `onSave` and pass `actions={<DataCard.Actions />}` for the standard Edit / Save / Cancel, whose `editable` and `savable` enable Edit and Save; a Save button of your own calls the hook's `save()`. Or leave `onSave` out and let the page commit several cards and line items in one Save.
  
  ```tsx
  import { DataCard, useDataCard, type DataCardFieldDefinition } from "@tailor-platform/app-shell";
  
  const details = useDataCard({
    data: order,
    fields: [
      {
        key: "status",
        label: "Status",
        tooltip: "Changes during workflow approval.",
        type: "badge",
        typeOptions: { badgeLabelMap: { CONFIRMED: "Confirmed" } },
      },
      {
        key: "shipTo",
        label: "Ship to",
        edit: { editorType: "combobox", editorOptions: { options: warehouses, required: true } },
      },
    ] satisfies DataCardFieldDefinition<typeof order>[],
    onSave: saveOrder,
  });
  
  <DataCard value={details} title="Order details" actions={<DataCard.Actions />} />;
  ```
- 919b11a: `Input` now connects to `Field.Root` like every other AppShell control. Inside a field it links the label, description and error, takes the field's `disabled` state, and registers its value with `Form` under the field's `name`. An `Input` with its own `name`, such as one from React Hook Form's `register()`, keeps it on the element:
  
  ```tsx
  <Field.Root name="email">
    <Field.Label>Email</Field.Label>
    <Input type="email" required />
    <Field.Error match="valueMissing">Email is required.</Field.Error>
  </Field.Root>
  ```
  
  Before, an `Input` inside a field silently got none of this. Outside a `Field.Root` nothing changes.
  
  `<Field.Control render={<Input />} />` is deprecated. It keeps working with a single control and the same values, and logs a console warning once per mounted `Input`; place `<Input />` directly under `Field.Root` instead. `Input` also gains `onValueChange`.
  
  Check apps that render `Input` inside a `Field.Root`: inside a `Form`, constraint attributes such as `required`, `type="email"`, `min` or `max` now block `onFormSubmit` while the value is invalid, even with `noValidate`. Several `Input`s in one `Field.Root` now share one id. See the migrations guide.

### Patch Changes

- dda4ad0: `Combobox` and `Autocomplete` no longer draw long text under their clear and dropdown icons. The input keeps room for the icons it shows, and text that doesn't fit ends in an ellipsis.
- 983e6c9: Replace the four form patterns in the shipped docs and the `app-shell-patterns` skill with one `forms` pattern (`patterns/forms.md`). It covers choosing a dialog, sheet or page, laying fields out with `Grid columns={{ max }}`, sections, dialog sizes and multi-step flows with `Stepper`. `form/composer` is unchanged. If you link to or cite an old pattern, update it:
  
  | Old                                       | New                                                      |
  | ----------------------------------------- | -------------------------------------------------------- |
  | `form/modal` (`patterns/form/modal.md`)   | `forms`, "Modal forms" (`patterns/forms.md#modal-forms`) |
  | `form/single-page`, `form/sectioned`      | `forms`, "Page forms" (`patterns/forms.md#page-forms`)   |
  | `form/wizard` (`patterns/form/wizard.md`) | `forms`, "Steps" (`patterns/forms.md#steps`)             |
- 5c1d85c: Docs: added a `concepts/ux-writing` guide on what on-screen text should hold (labels, values, states and actions), with before/after examples. The agent guide (`dist/docs/AGENTS.md`) and the `app-shell-patterns` skill now point to it. Examples whose `description` or placeholder only restated or explained its title now use a value or leave it out.
- 6a25ca3: Keep malformed numeric drafts visible in DataTable when focus leaves the cell, so users can correct them or press Escape to see the latest data.

## 1.24.0

### Minor Changes

- 61b632d: Add `size` to `Dialog.Content` and a new `Dialog.Body` that scrolls long content while the header and footer stay in view.
  
  ```tsx
  <Dialog.Content size="lg">
    <Dialog.Header>
      <Dialog.Title>New purchase order</Dialog.Title>
    </Dialog.Header>
    <Dialog.Body>
      <Form id="po-form" onFormSubmit={save}>
        …
      </Form>
    </Dialog.Body>
    <Dialog.Footer>
      <Button type="submit" form="po-form">
        Save
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
  ```
  
  `size` is `"sm" | "md" | "lg" | "xl"` (24, 32, 45 or 60rem, default `"md"`, the same steps as `Sheet.Content`), always leaving a 1rem margin on each side. The cap applies at every screen width, so on screens narrower than 640px a default dialog is now at most 32rem wide instead of spanning the screen.
  
  `Dialog.Content` is now a flex column instead of a grid. Direct children other than `Dialog.Body` don't shrink, so a tall dialog without a `Body` still scrolls as a whole; its height limit is unchanged and snapshots of open dialogs will show the new classes. If you made `Dialog.Content` a flex column yourself and gave a child `min-h-0 flex-1 overflow-y-auto`, wrap that content in `Dialog.Body` instead (see the migrations guide). `ActivityCard`'s "All activities" dialog now does this, so its list keeps scrolling under a fixed title. `Dialog.Footer` is unchanged.
- c1cf761: Remove `hideHeader` from `DefaultSidebar`. Use `header={null}` to hide the whole row, including the stock toggle, or omit `header` to keep the default. `header={null}` no longer falls back to the built-in header.
  
  ```tsx
  // Before
  <SidebarLayout.DefaultSidebar hideHeader />
  
  // After
  <SidebarLayout.DefaultSidebar header={null} />
  ```
  
  `GlobalHeaderLayout.DefaultSidebar` now renders a custom `header` above navigation without bringing back the stock title and toggle row. On tablets, custom sidebar headers appear in the open drawer, not in the collapsed icon rail.
- 45fd2ce: `Grid` `columns` takes two new sizing strategies, `{ max }` and `{ minWidth }`, and `minChildWidth` is deprecated.
  
  `columns={{ max }}` (`1 | 2 | 3 | 4`) shows up to that many equal columns that reflow by the grid's **own** width instead of the viewport, so the same markup fits a page, a `Dialog` or a `Sheet`. It shows fewer below 880, 640 and 400px of the grid's width and keeps empty tracks.
  
  ```tsx
  <Grid columns={{ max: 2 }} gapX={6} gapY={4}>
    <Field.Root name="supplier">
      <Field.Label>Supplier</Field.Label>
      <Combobox items={suppliers} />
    </Field.Root>
    <Grid.Item colSpan="full">
      <Field.Root name="notes">
        <Field.Label>Notes</Field.Label>
        <Textarea />
      </Field.Root>
    </Grid.Item>
  </Grid>
  ```
  
  In this mode, auto-placed numeric `Grid.Item` spans clamp to the columns shown (items with `colStart` or `colEnd` keep normal placement), a `Field.Root` in the grid stretches its control to the cell width, and the grid renders inside a `<div data-slot="grid-container">`.
  
  `columns={{ minWidth }}` (a number in pixels or a CSS length such as `"16rem"`) is shorthand for `columns="repeat(auto-fit, minmax(<minWidth>, 1fr))"`. TypeScript rejects mixed strategies such as `{ max: 3, md: 2 }`.
  
  `minChildWidth` is deprecated in favour of `columns={{ minWidth }}` and keeps working as before:
  
  ```tsx
  // Before
  <Grid minChildWidth={240} />
  // After
  <Grid columns={{ minWidth: 240 }} />
  ```
- 8588daf: Add `maxWidth` to `Layout` to centre a page and cap its width, header included, so forms and other reading-width pages don't stretch across wide screens.
  
  ```tsx
  <Layout maxWidth="lg">
    <Layout.Header title="New purchase order" />
    <Layout.Column>…</Layout.Column>
  </Layout>
  ```
  
  `maxWidth` is `"md" | "lg" | "xl"` (48, 64 or 80rem). Without it, `Layout` stays full width.
- 79d316f: Add `useDataTable({ rowInteraction })` to render a primary link or button as a right chevron in the pinned actions column, to the right of the optional secondary actions menu. Ordinary row clicks activate the same control using normal React event bubbling, without extra column interaction settings. Built-in controls and `edit` columns keep their clicks independent. Set `skipRowClick: true` to exclude an entire column's cells from the row shortcut without stopping event propagation, or stop propagation on a single custom control to keep the rest of its cell clickable. Primary controls remain independent of data-column layout. Tables using `rowInteraction` follow native Tab order while retaining editor confirmation and validation. Set `label` for the icon's tooltip and accessible name, with optional `getLabel` and `canApply` for per-row naming and eligibility.
  
  ```tsx
  rowInteraction: {
    type: "link",
    label: "Open",
    getLabel: (row) => row.orderNumber,
    href: (row) => `/orders/${row.id}`,
  }
  ```
  
  For link rows, Cmd/Ctrl-click, Shift-click, and middle-click on ordinary row content open the primary destination in a new tab. The data-cell context menu also offers **Open row in new tab** for enabled link rows.
  
  The existing `onClickRow` input remains supported with its previous propagation behavior, including built-in links and badge overflow, but is deprecated and cannot be combined with `rowInteraction`.
  
  **Breaking for direct consumers of `UseDataTableReturn`:** Replace `table.onClickRow` with `table.rowActivation?.type === "legacy" ? table.rowActivation.onClick : undefined`. When configured, the new `rowInteraction` option is also returned under `rowActivation`. Apps that pass the hook's return value straight to `DataTable.Root` need no changes. The legacy `onClickRow` option and `useDataTableContext().onClickRow` still work.

### Patch Changes

- 3ba3599: Make the `DataTable` footer more compact at phone widths. When the footer is narrower than 480px, `DataTable.Pagination` hides the page-size switcher, shortens the page text to `1/5`, and shrinks the page buttons from 36px to 28px, so the row count and the page buttons fit on one line. The selection count is shortened to `3/240 selected` in the bulk-action bar and in `DataTable.Pagination`; screen readers still get the full text. With rows selected, the footer now takes two lines at 375px instead of three. The English row count now uses `row` or `rows` by count instead of `row(s)`.
- 3a072b4: Updated [react-router](https://www.npmjs.com/package/react-router) (^8.5.1 -> ^8.5.4)
- 09a6e6f: `DescriptionCard` date fields, `ActivityCard` timestamps and day groups, and `DataTable` cells that hold a raw `Date` now follow `<AppShell timeZone>`. Before, they used the browser's timezone, so an app that set `timeZone` could show the same instant on different dates in different components. A date-only `DescriptionCard` value such as `"2026-03-21"` now shows that day in every timezone, as `DataTable` does. Otherwise nothing changes when `timeZone` isn't set.
- 88102a1: The document detail page guide no longer has open questions. It now says that `Layout.Header` carries the title only. The actions panel lists every action, and a related-records card may repeat the one that creates its own record type. A child record opens as a summary in a `Sheet`, and a parent or sibling opens in a new tab. Fields are edited in place unless the change must save or be re-approved as a whole, which uses an edit route. Related-records tables link first and show only the data that matters in context. The guide also notes that a `LineItems` component is coming.
- 2763169: Use the same pattern identifiers in the documentation and the `app-shell-patterns` skill. If you link directly to a pattern doc, update paths such as `patterns/form-wizard.md` to `patterns/form/wizard.md`. Pattern citations such as `form/wizard` are unchanged.
- e7471fc: `--secondary` now fills only the secondary `Button`. The `neutral` Badge and the selected chips of a multiple `Combobox` read `--neutral-solid` and `--neutral-contrast`, which default to `--secondary` and `--secondary-foreground`, so they look the same unless a theme sets those roles. `Badge` now has `data-slot="badge"` and `data-variant`.
  
  Two colours change: the ActivityCard "show more" hover uses `--accent`, and the DataTable filter input label uses `--foreground`. A theme that matched `bg-secondary` to restyle the Badge or the chip should set `--neutral-solid` or select `[data-slot="badge"][data-variant="neutral"]` instead.
- eb09945: Make the default light palette's borders translucent so they adapt to the surface behind them. Standard borders, form controls, and sidebar separators keep the same shade on white cards and gain definition on the light gray page background. ActivityCard's default dot is now opaque, so the timeline connector no longer shows through it with translucent borders.
- 9414970: Preserve explicit `caseSensitive` settings when saving and restoring collection filters through `useURLCollectionVariables` or `withURLCollectionState`.
  Case-insensitive filters now keep the same query after a refresh or shared link, while existing URLs remain supported.

## 1.23.0

### Minor Changes

- 994a699: Add optional per-action confirmation dialogs to `ActionPanel`. Configure `confirmation` and keep the operation in `onClick`; `variant: "destructive"` also styles the confirm button.
  Confirmed callbacks are awaited, with duplicate-execution and dismissal guards while pending. Fulfillment closes the dialog; throwing or rejecting keeps it open with an inline error for retry. Return the Promise and throw a safe, user-facing Error on failure.

  ```tsx
  <ActionPanel
    title="Order Actions"
    actions={[
      {
        key: "delete",
        label: "Delete order",
        icon: <Trash2 />,
        variant: "destructive",
        confirmation: {
          title: "Delete order ORD-1024?",
          description: "This removes the order and cannot be undone.",
          cancelLabel: "Keep order",
        },
        onClick: async () => {
          await deleteOrder(orderId);
        },
      },
    ]}
  />
  ```

  The exported `ConfirmationDialogOptions` type requires `title` and `description`. `confirmLabel` defaults to the action label and stays visible beside a spinner while pending. `cancelLabel` defaults to localized “Cancel”. Actions without confirmation retain their existing click behavior. Confirmation applies only to the panel row, not to callbacks registered independently with the CommandPalette.

### Patch Changes

- 41d9a6b: Raise the minimum React Router version to 8.5.1 to address three high-severity vulnerabilities.

## 1.22.0

### Minor Changes

- 9b110a5: The package now ships its docs at `dist/docs/`, with a guide at `dist/docs/AGENTS.md` that indexes them and lists the house rules, so coding agents can read the docs for the installed version without a skill having to trigger. Point your `AGENTS.md` at the guide with an `@` import (Claude Code, Amp and Gemini CLI load it directly; other agents follow the path):

  ```md
  @node_modules/@tailor-platform/app-shell/dist/docs/AGENTS.md
  ```

  See the new Coding Agents guide for the details.

  The `app-shell-patterns` skill no longer carries its own copy of the docs. It reads them from the installed package, and its `references/` folder now holds pointers to the new location. If you keep a copy of the skill in your repo, replace it with the one in the installed package's `skills/` folder.
- a4898de: Add `DataTable.SortSettings`, a "Sort" toolbar control next to `DataTable.ColumnSettings`. Its popover lists the active sort keys in priority order, each with an Ascending / Descending select and a remove button, adds keys from a searchable list of sortable columns, and clears them all. With `sort: { multiple: true }`, drag a key's handle (or focus it and press Arrow Up / Arrow Down) to change its priority. The trigger shows how many keys are active.

  ```tsx
  <Toolbar.Group>
    <DataTable.SortSettings />
    <DataTable.ColumnSettings />
  </Toolbar.Group>
  ```

  Sorted column headers now show stacked up/down carets with the active direction highlighted, replacing the single ▲/▼ glyph. In forced-colors mode, only the active caret is shown. The caret slot is reserved on every sortable header, so applying a sort no longer widens the column; unsorted sortable headers are about 8px wider than before as a result.

  **Breaking:** `useDataTable`, `UseDataTableReturn`, and `DataTableContextValue` replace `onSort(field, direction)` with `onSortStatesChange(nextStates)`. Every header and SortSettings action now replaces the ordered keys in one call. `CollectionControl.setSortStates` is required and must reset pagination; its existing `setSort` and `clearSort` methods remain available. On metadata-backed controls, `sortStates` and `setSortStates` share the same field-name type, so the current keys can be reordered without a cast.

  ```ts
  // Before
  table.onSort?.("name", "Desc");
  // After: update the existing key without dropping other keys or changing priority.
  table.onSortStatesChange?.(
    table.sortStates.map((sort) => (sort.field === "name" ? { ...sort, direction: "Desc" } : sort)),
  );
  ```

  `useDataTable` also returns `sortMultiple`. In single-sort mode, adding a new field replaces existing keys; changing direction or removing an existing field preserves the other keys, including persisted multiple keys. See the [migration guide](../docs/migrations.md#1220-datatable-sorting-uses-one-ordered-state-callback) for custom control and hand-built root migrations.
- bcce0a6: Add `typeOptions.currencySign` to DataTable money columns and `meta.currencySign` to DescriptionCard money fields, accepting `"standard"` (the default) or `"accounting"`.
  For example, `typeOptions: { currency: "USD", currencySign: "accounting", locale: "en-US" }` displays negative amounts as `($12.35)` in DataTable. Use `meta: { currencySign: "accounting" }` in DescriptionCard for accounting notation in the environment's locale.
- a878213: Breaking change: remove automatic CommandPalette registration from `ActionPanel`. Panel rows keep their existing behavior, and the panel can now render outside `AppShell`.
  Apps that need panel actions in the palette must register them explicitly with `useRegisterCommandPaletteActions` inside `AppShell`.

  Before:

  ```tsx
  <ActionPanel title="Order Actions" actions={actions} />
  ```

  After, inside the component that renders the panel:

  ```tsx
  useRegisterCommandPaletteActions(
    "Order Actions",
    actions.flatMap((action) =>
      !action.disabled && !action.loading && action.onClick
        ? [{ key: action.key, label: action.label, icon: action.icon, onSelect: action.onClick }]
        : [],
    ),
  );

  return <ActionPanel title="Order Actions" actions={actions} />;
  ```

  Import `useRegisterCommandPaletteActions` from `@tailor-platform/app-shell`. The filter preserves the previous eligibility rules; register only a subset if desired.
- 268c833: Add `Stepper` for showing progress through a fixed sequence of steps: the steps of a wizard form, the stages of an approval flow, the quality gates of a project. Pass the `steps` in order (each with an `id`, a required `label`, and either an optional `description` under it or a custom `render({ label, status })` for the text area) and one `progress` value: `not-started`, or `started` with `passedSteps`, an ordered prefix of `"complete"` / `"skipped"` results. The prefix length determines the current step; a result for every step means the flow is complete. This prevents a current or future step from also being marked skipped. The steps sit in a row that scrolls sideways when they don't fit and, below 400px of container width, shows only its markers with "Step 2 of 4" and the current step's label, and each marker names its step in a tooltip. `onStepClick` makes completed and skipped steps clickable, and its ids are inferred from `steps`.

  `description` and `render` are mutually exclusive. The standard layout only adds an optional `description` below the label. Use `render` only when a custom text-area layout is needed. Return non-interactive content only: Stepper owns passed-step buttons, markers, connectors, and progress announcements. Custom passed-step buttons include their visible text, common label, and status in the accessible name. Below 400px, captions and tooltips use the required `label` instead of custom content.

  For local wizard navigation, `useStepper` manages typed progress with `next`, `back`, `skip`, and `moveStep`. `next()` completes the flow on the last step. The return type is a discriminated union: narrow with `flow.hasNext` to call `next` / `skip`, which are `undefined` once complete. `hasNext` stays true on the last step; call `next()` after successful final submission, whose state belongs to the page. `hasPrevious` indicates whether Back can move to or reopen a step. `back` and `moveStep` remain available after completion. Use `moveStep(id, { skipped: true })` to skip the current step through the destination's predecessor; the default completes them. Server-owned flows can pass `progress` directly.

  ```tsx
  import { Stepper, useStepper } from "@tailor-platform/app-shell";

  const flow = useStepper({
    steps: [
      { id: "supplier", label: "Supplier", description: "Choose a supplier" },
      { id: "delivery", label: "Delivery" },
      { id: "review", label: "Review", render: ({ label }) => <span>{label} — Ready</span> },
    ],
    initialStepId: "delivery",
  });

  <Stepper
    aria-label="New purchase order"
    steps={flow.steps}
    progress={flow.progress}
    onStepClick={flow.moveStep}
  />;
  ```
- 8a193ac: Error toasts, and toasts with an `action`, now stay until the user closes them. `useToast` gives `toast.error(...)`, the error state of `toast.promise(...)`, and any call with an `action` the defaults `duration: Infinity` and `closeButton: true`. Before, Sonner closed every toast after 4 seconds, so a failed save could disappear before the user read it, and an Undo could vanish while the user reached for it.

  This changes what users see after the update. To keep the previous behavior, or to set your own defaults, use the new `toastDefaults` prop of `AppShell`. A field set there replaces that field only; fields and kinds left out keep the new default. An empty object such as `error: {}` is a type error. See the migration guide (`docs/migrations.md`, 1.22.0).

  ```tsx
  // The previous behavior (4 seconds, no close button) for both kinds
  <AppShell
    toastDefaults={{
      error: { duration: 4000, closeButton: false },
      action: { duration: 4000, closeButton: false },
    }}
    modules={modules}
  />
  ```

  A `duration` or `closeButton` passed to the call still wins:

  ```ts
  toast.error("Retrying in 5s", { duration: 5000 }); // closes after 5 seconds
  ```

  A call without an `action` that updates one of these toasts by `id` resets `duration` and `closeButton` to Sonner's defaults unless it passes its own. `toast.custom`, toasts with `dismissible: false`, and success, info, warning and plain toasts without an `action` keep Sonner's defaults. The position (bottom right), the number of visible toasts (3) and the z-index are unchanged. A `toast` imported from `sonner` directly does not get the new defaults.

  The toast docs (`patterns/interaction-toast`, `api/use-toast`) now describe the real position, count and durations. They used to say top right, one at a time, and 3 seconds for success.
- 6ce3d2b: Add `Card.Header.action` for controls beside the title and `Card.Footer` for footer content with consistent padding and a top border.
  Header descriptions and children keep their existing below-title layout; action groups wrap in narrow cards. Footer content is start-aligned by default; use `className="justify-end"` for right-aligned actions.

  ```tsx
  <Card.Root>
    <Card.Header title="Order details" action={<Button type="button">Edit</Button>} />
    <Card.Content>{/* Order details */}</Card.Content>
    <Card.Footer className="justify-end">
      <Button type="button" variant="outline">
        Cancel
      </Button>
      <Button type="button">Save</Button>
    </Card.Footer>
  </Card.Root>
  ```

### Patch Changes

- 7bd022e: DataTable's built-in header now shows a faint sort caret on every sortable column, which gets stronger on hover and keyboard focus, so you can tell sortable columns from non-sortable ones without clicking. In a multi-sort, secondary keys show their direction dimmed so the primary key stands out, and `DataTable.SortSettings` shows their order. Custom `header(ctx)` renderers are unaffected.
- 30a0197: The sidebar's item list and the icon rail's group flyout scroll more quietly.

  - The scrollbar is thin with no track, and shows only while the list is scrolling.
  - In the default inset sidebar, it sits on the sidebar's edge instead of 8px inside it, including when the sidebar is resizable.
  - The resize handle's hit area now starts at the sidebar's edge instead of overlapping its last 6px, so it no longer covers the scrollbar. The handle's pill stays where it was.
  - While there is more to scroll, the bottom of the list fades out, like the top of the page content does.

  The global scrollbar style and every other scroll area are unchanged.
- 88e13ce: The shell no longer shifts when a page jumps to an anchor, calls `scrollIntoView` or focuses a field below the fold. On long forms, the hidden inputs inside `Select` and `Combobox` made the shell's outer frame taller than the window, and those jumps scrolled the frame itself, pushing the header out of view. The content scroll area now contains those inputs, and the frame can no longer be scrolled.
- dda13c7: Expand public API documentation with more complete reference coverage and usage examples.
- 3cfe6b0: Give small controls a 24×24px hit area (WCAG 2.5.8 target size) without changing their look: `Checkbox` (16px box), the date field segments, `Dialog`'s close button, `Combobox` chip remove buttons, `DescriptionCard`'s copy button, `DataTable`'s sub-row caret and `BadgeList`'s "+N" trigger.
  Capsule `Tabs` with `size="xs"` now use a 24px tab inside 2px of track padding; the 28px track is unchanged, the active capsule is 4px taller.

## 1.21.0

### Minor Changes

- c90cdf6: Add `AppShellTestingProvider` for memory-routing tests of applications using the recommended file-based routing API. Render the existing application, with its pages configured by the Vite plugin, inside the provider instead of rebuilding its route tree as test modules.
  The provider requires `initialEntries: string[]`, leaves the browser URL unchanged, and lets tests use the application's main-entry `AppShell`, `AppShellProps`, and `AppShellRegister` augmentation.
  
  For example, when `src/App.tsx` is the configured entrypoint:
  
  ```tsx
  import { render } from "@testing-library/react";
  import { AppShellTestingProvider } from "@tailor-platform/app-shell/testing";
  import App from "../src/App";
  
  render(
    <AppShellTestingProvider initialEntries={["/dashboard"]}>
      <App />
    </AppShellTestingProvider>,
  );
  ```
  
  Keep `appShellRoutes()` active in Vitest by reusing the application's Vite config, with `root`, `pagesDir`, and `entrypoint` pointing to the same application files. The provider selects memory routing only; it does not discover or register pages. With `entrypoint: "src/App.tsx"`, importing a new `AppShell` directly in a test file does not inject the application's pages. See the [Testing guide](https://github.com/tailor-platform/app-shell/blob/main/docs/concepts/testing.md#file-based-routing-integration-tests) for the full setup.
  
  For new application tests, prefer the provider-based setup above. When migrating tests that construct AppShell props, use `AppShellProps` from the main entry, move `initialEntries` into the provider, and remove `memory` from AppShell. `TestRouter` and `TestRouterProps` are unchanged and remain supported for focused component unit tests.
  
  `AppShell` and `TestAppShellProps` from `@tailor-platform/app-shell/testing` are now deprecated but remain available for compatibility.
- f782c48: Add `MemoryAuthProvider` and `createMemoryAuthClient` to the `/testing` entry point for isolated authentication UI tests using the real providers and hooks, without OAuth, network requests, or persisted sessions.
  
  Use `MemoryAuthProvider` for initial state fixtures, or supply a memory client and call `setState` to control loading, authentication, and error transitions. The testing guide includes guard, login/logout, and Suspense recipes.
  
  ```tsx
  import { MemoryAuthProvider } from "@tailor-platform/app-shell/testing";
  
  <MemoryAuthProvider initialState={{ isReady: true, isAuthenticated: true, error: null }}>
    <ProfilePage />
  </MemoryAuthProvider>;
  ```
- b3734c4: Add `DataTable.Table`'s `emptyContent` and `errorContent` props to replace empty and error messages with text or custom markup, for example `<DataTable.Table emptyContent="No requests awaiting approval" errorContent="Unable to load requests" />`. Omitting either prop preserves its existing default message.
  
  Empty and error states now fill the available body area when the table root has a fixed height or fills a bounded flex parent, while headers, footers, and data rows keep their natural heights. Their content stays centered in the visible viewport even when columns overflow horizontally, and oversized custom content can be scrolled independently of the columns.
- 8ab89c9: Ship a second agent skill, `skills/app-shell-upgrade/`, for upgrading `@tailor-platform/app-shell`. It carries the migration list and a step-by-step procedure: select the entries between the old and new versions, detect and apply each one, then verify. `app-shell-patterns` no longer includes `references/migrations.md` and now points to `app-shell-upgrade` instead. Its description also now lists the screens and patterns it covers, so agents load it more reliably.
  
  If your app keeps a copy of `app-shell-patterns` (for example under `.claude/skills/`), copy `app-shell-upgrade` next to it from the installed package.
- 0b6e1c8: Expose the 1-based `sortIndex` (undefined when unsorted) and active-key `sortCount` in sortable DataTable `header(ctx)` and `headerProps(ctx)` callbacks, without changing built-in header visuals. After narrowing with `ctx.sortable`, read `ctx.sortIndex` and `ctx.sortCount` to access sort priority without using table context.
  
  Add `aria-sort="ascending"` or `"descending"` to the primary sorted header, including custom headers. Unsorted and secondary headers omit the attribute; use the existing `useDataTable().sortStates` array to read all active sorts.
- b4ede51: Add the optional `RangeCalendar.onSelectionStateChange` callback with `selection-start`, `range-complete`, and `selection-cancel` events.
  Only `range-complete` carries the selected `DateRange`; the existing `onChange` callback remains unchanged.
  Export `RangeCalendarSelectionEvent` for explicitly typed selection event handlers.
  
  ```tsx
  import { RangeCalendar } from "@tailor-platform/app-shell";
  
  <RangeCalendar
    aria-label="Date range"
    onSelectionStateChange={(event) => {
      if (event.type === "range-complete") {
        console.log(event.value);
      }
    }}
  />;
  ```

### Patch Changes

- b4ede51: Use a two-click range calendar with highlighted dates for date and datetime "between" filters in the Add filter panel.
  Remove redundant From/To date summaries while keeping separate start/end time inputs, timezone conversion, and reversed-range validation.
  Preserve unchanged datetime bounds' seconds and fractions, block applying unfinished selections, and reset drafts on Clear all.
- 1b8514a: Correct the DatePicker documentation and migration examples to use `useTimeZone().today()` instead of a standalone `today` import.
  Keep date constraints aligned with AppShell's configured timezone, and clarify how to obtain the current date and time without adding public exports.
- e4b5616: Keep the `DataTable` footer usable at phone widths. `DataTable.Pagination` now wraps its controls onto more lines instead of letting the frame clip them, so **Next** and **Last** stay tappable. When the footer is narrower than 480px, the **Rows per page** label is hidden and the page text is shortened to `1 / 5` (both stay available to screen readers, and the label now names the page-size select). The bulk-action bar also moves every action into the **More actions** menu at that width, so it keeps to one line and the table rows stay visible. The menu button gets an outline at that width, so it stands out more than **Clear**.
- f1e9a31: Clarify English date filter labels in operator lists and filter chips with "on or after" / "on or before".
  The labels now explicitly state that `gte` / `lte` include the selected date; Japanese labels and filter semantics are unchanged.
- 923933d: Replace static documentation snippets with runnable, self-contained examples for components and hooks, including forms, data tables, and AI chat.
  Improve the documentation browser with grouped sidebar navigation, a global header, and a neutral preview background.
- 9b02ecd: Document accessible form-control testing and provider fixtures using the public testing entry point.
  Add guidance for memory routing, application-owned mocks, validation, portals, and segmented date inputs.

## 1.20.0

### Minor Changes

- 4a183fd: Add local tool support to `useAIChat()` and the AI Gateway transport layer. Streamed function names and arguments are assembled across chunks independently for each tool call.
  
  You can now register **local tools** via the `tools` option on `useAIChat()`. Tool-call and tool-result protocol messages stay internal to the hook — the public `messages` array remains user/assistant text only. Provider-native tools are not supported.
  
  Stopped or failed requests retain user messages, partial assistant text, and completed tool exchanges in subsequent request history. Unanswered tool calls are excluded. Stopping does not undo tool side effects or guarantee safe retries of tools that were already running.
  
  **Low-level API compatibility:** `AIGatewayChatMessage` now includes `role: "tool"`, and `AIChatCompletionEvent` now includes `type: "tool-call"`. Exhaustive handlers for these exported unions must handle the new cases, even when tools are not enabled. The high-level `useAIChat().messages` role union remains `"user" | "assistant"`.
  
  ## Local tools
  
  Define tools that run inside AppShell using `defineAIChatTool`. The model decides when to call them, AppShell validates arguments with the schema, executes the handler, and feeds results back into the next model turn automatically.
  
  ```ts
  import { defineAIChatTool } from "@tailor-platform/app-shell";
  import { z } from "zod/v4";
  
  const lookupCustomer = defineAIChatTool({
    description: "Look up a customer by ID and return their profile",
    schema: z.object({
      customerId: z.string().describe("Customer ID"),
      includeInactive: z.boolean().optional(),
    }),
    async execute({ customerId, includeInactive }, { signal }) {
      const res = await fetch(`/api/customers/${customerId}?inactive=${includeInactive ?? false}`, {
        signal,
      });
      return res.json();
    },
  });
  ```
  
  Tool schemas must implement both [Standard Schema](https://standardschema.dev/) validation and Standard JSON Schema generation; Zod 4 does this directly.
  
  ### Tool context
  
  The `execute` function receives a second argument with:
  
  - `signal` — the `AbortSignal` for the in-flight chat request
  - `messages` — the public user/assistant message history at the time of execution
  
  Stopping a request while tool arguments are being validated prevents the tool from starting. Cancellation is propagated rather than returned to the model as a tool error.
  
  ## Registering tools with `useAIChat`
  
  Pass tools as a record to the `tools` option. The key becomes the tool name sent to the model.
  
  ```tsx
  import { useAIChat, defineAIChatTool } from "@tailor-platform/app-shell";
  import { z } from "zod/v4";
  
  const lookupCustomer = defineAIChatTool({
    description: "Look up a customer by ID",
    schema: z.object({
      customerId: z.string(),
    }),
    async execute({ customerId }) {
      return { customerId, name: "Acme Corp", plan: "enterprise" };
    },
  });
  
  function ChatPanel({ client }) {
    const { messages, status, sendMessage } = useAIChat({
      client,
      model: "gpt-5-mini",
      tools: {
        lookupCustomer,
      },
    });
  
    // messages only contains user/assistant text — tool calls are handled internally
    // status transitions: "submitted" → "streaming" → ("submitted" during tool rounds) → "ready"
  }
  ```
  
  The hook runs up to 8 tool rounds per user message, then allows a final model response using the eighth round's results. If the model requests a ninth tool batch, the request fails before those tools execute.
- 8a2368c: Add `Tree` and `TreePicker`. `Tree` shows your own hierarchical items as an ARIA tree, for browsing, picking one node, or ticking many as a form control. `TreePicker` is a checkbox tree in a fixed-height dialog with search and an "Add N items" commit, the way `DatePicker` wraps `DateField`.
  
  Pass your own items with `mapItem`, as with `Select` and `Combobox`. A key is the item's identity across the whole tree, and `mapItem` receives the item's `parents` so you can compose a unique key when codes repeat. The item type comes from `items`; when levels are different types, type `items` as their union (here `categories: (Category | Product)[]`).
  
  ```tsx
  import { Tree } from "@tailor-platform/app-shell";
  
  <Tree
    aria-label="Products"
    items={categories}
    mapItem={(item) =>
      "products" in item
        ? { key: item.id, label: item.name, children: item.products }
        : { key: item.sku, label: item.name }
    }
    selectionMode="checkbox"
    value={skus}
    onValueChange={setSkus}
  />;
  ```
  
  - **Selection modes:** `selectionMode` is `"none"` (the default, for browsing with `onAction`), `"single"` (one selected row through `selectedKey`), or `"checkbox"` (a multi-select `value`). Each mode's props are ruled out in the others, so a form prop without checkbox mode is a type error.
  - **How ticking works:** `selectionStrategy` is `"leaves"` (the default), `"topmost"` or `"all"`, where parents are containers and the value lists leaves, a fully ticked parent in place of its leaves, or everything ticked; or `"cascade"` or `"independent"`, where a parent can be ticked on its own, with or without ticking everything beneath it.
  - **Filtering:** `filter` narrows the tree to matches and their ancestors and opens the groups they're in. The tree has no search box of its own; `TreePicker` adds one, with `matchesSearch` and `filterSlot`.
  - **Forms:** in checkbox mode, `name` submits one hidden input per value key; `required`, `disabled`, `itemToStringValue`, and `Field.Root` integration (label, description, error, invalid state) work as on `Select`.
  - **Keyboard:** `role="tree"` with roving focus. Arrows move and open, Space selects or ticks, and Enter runs `onAction` (or, in checkbox mode with no `onAction`, submits the owning form; the picker commits).
  - **Disabled items:** `disabled` from `mapItem`, cascading from a parent to its children.
  
  Built-in labels are localised (English and Japanese) through the app locale; any label prop overrides them.
- 4a183fd: Show a localized waiting indicator in `AIChat.Conversation` while a response or tool round is pending.
  
  Expose requested tool names in a transient `toolCalls` list from `useAIChat()`. Render them with `toolCalls.map(call => <AIChat.ToolCall key={call.id} call={call} />)`; the localized labels stack vertically and the list clears on completion, stop, or error without changing the message history. Call metadata does not imply successful execution, and tool arguments/results remain internal.
- 2e41a0b: Add `subRows` to `DataTable`, for nested rows such as a chart of accounts or a bill of materials.
  
  ```tsx
  const table = useDataTable<Account>({
    columns,
    data,
    subRows: {
      getSubRows: (account) => account.children,
      hierarchyColumn: { label: "Account", accessor: (account) => account.name },
    },
    rowSelection: { actions: [exportAccounts] },
  });
  ```
  
  - **Hierarchy column:** `subRows.hierarchyColumn` defines a column of its own that carries the indent, the open / close caret, the checkbox and the row's label. Like the row-actions column, it's added by the feature: always first and pinned left, outside column settings and saved layout, and your other columns stay as defined. It takes the regular column display options (`label`, `accessor`, `render`, `type`, `width`, `truncate`, `header`, `footer` and the props hooks).
  - **Pagination:** the page's rows are the top level, and each parent's sub-rows stay on its page.
  - **Selection:** `rowSelection` takes the same `selectionStrategy` as `Tree`, defaulting to `"leaves"`. With `"independent"`, rows are ticked on their own and the checkboxes stay in the left-hand column.
  - **Open rows:** controlled with `expandedIds` + `onExpandedChange`, or started with `defaultExpandedIds`.
  - `subRows` can't be combined with `rowExpansion`: passing both is a type error.
- 1ada9c7: Add `sidebarBehaviour` to `<SidebarLayout />` and `<GlobalHeaderLayout />` with `"fixed"`, `"collapse"`, `"resize"`, and `"collapse-and-resize"` desktop modes; the default enables both operations. `useAppShellSidebar()` exposes the effective, normalized mode alongside its existing state and actions.
  
  Reuse the desktop edge handle for continuous drag-to-expand/resize/collapse, keyboard controls, and double-click reset to 256px. Resize-only mode clamps to 192–480px without resistance or collapsing; double-click never collapses it. Live CSS widths and ARIA updates avoid per-move React renders, with committed width updates at mode changes and gesture completion.
  
  Deprecate the boolean `collapsible` prop: explicit `false` maps to `"fixed"`, explicit `true` maps to `"collapse"`, and specifying both old and new props is a type error. All modes use normal responsive mobile/tablet drawers and overlays. This intentionally changes legacy `collapsible={false}`, which no longer forces a fixed sidebar on mobile/tablet.
  
  ```tsx
  // Before
  <SidebarLayout collapsible={false} />;
  
  // After: fixed desktop, normal responsive drawer/overlay
  <SidebarLayout sidebarBehaviour="fixed" />;
  
  // Resize without collapsing
  <GlobalHeaderLayout sidebarBehaviour="resize" />;
  ```
- dd8bef3: Toasts now appear above open dialogs and sheets. The `Toaster` renders through a portal to the end of `body` instead of inside the content column, where the scroll container's stacking context kept it behind the dialog backdrop. A new `--z-toast` token (100) sits above `--z-popup` and `--z-overlay` (50).
  
  The layout root (the sidebar wrapper shared by `SidebarLayout` and `GlobalHeaderLayout`) now has `isolation: isolate`, so a z-index set inside the page is ordered within the page and never reaches the portaled dialogs, sheets, popups and toasts. Nothing inside AppShell changes; a consumer who relied on an in-page element with a high z-index covering a dialog will see the dialog on top instead.
  
  The `Toaster` element moves from the content column to the end of `body`. Styles that targeted it through the column's ancestors no longer match. The toast position, theme and colours are unchanged.
- b75bfc9: The z-index tokens are named by layer: `--z-nav` (10), `--z-portal` (50) and `--z-toast` (100). The old names keep working as aliases: `--z-sidebar` is `var(--z-nav)`, and `--z-popup` and `--z-overlay` are `var(--z-portal)`. They are deprecated and will be removed in the next major. Nothing moves on screen.
  
  A theme that overrides an old name no longer reaches the components, which read the new names. `--z-sidebar-rail` is no longer read by the sidebar rail; the variable stays declared for elements of your own. See the 1.20.0 note in the migration guide.

### Patch Changes

- d1aacf9: Fix the focus ring offset on the `Dialog` and `Sheet` close buttons. The offset now uses the card color, so in dark mode it no longer shows a white gap around the button. Also remove an unused `pt-4` class from the welcome text that `AppShell` shows when there is no root module. The spacing does not change.
- 18bac15: `Dialog.Content` now stays inside the viewport. Its height is capped at the viewport height minus 2rem, and it scrolls when the content is taller. Before, a tall dialog ran off the top and bottom of the screen, and its title, close button and footer could not be reached.
  
  Because the dialog is now a scroll container, content wider than the dialog no longer spills past its edge. It scrolls sideways inside the dialog instead.
  
  When the content overflows and the first control is below the fold, the dialog itself takes focus on open, so it opens at the top. A first control that is in view, and any dialog that fits, still get focus as before, and `initialFocus` still overrides this.
- 907409a: Refine the title-initial fallback for icon-less `SidebarItem` and `SidebarGroup` in the collapsed icon rail. The initial is now larger and sits in a 22px box with a subtle 0.5px hairline frame (20% of the text color) instead of a heavy 2px outline, so it stays legible for dense CJK characters such as 請 or 発.
- e2240e3: The `Select` list now stays inside the viewport. When it opens below or above the trigger, it is at most 15rem tall, scrolls when there are more options, and opens on the side with more room. Before, a `Select` near the bottom of the screen opened a list whose last options were off screen and could not be scrolled to or clicked.
  
  If you added a global CSS override on `[data-slot="select-content"]` to work around this, you can remove it.
- 60db493: `Tabs.List` now scrolls sideways when the tabs are wider than their container, instead of growing the page. The `tablist` element is the scroll container (scrollbar hidden), and Base UI scrolls the active tab into view on mount and the tab focused with the arrow keys into view, so keyboard navigation never lands on a hidden tab. The container has 4px of padding, a matching negative margin and the same `scroll-padding`, so the focus ring is not clipped and the list keeps its footprint. Nothing changes while the tabs fit.
  
  The tabs now sit in a visual track (`data-slot="tabs-list-track"`) inside the `tablist`, and `className` applies to that track. The `tablist` is a block-level element, so a `Tabs.List` placed next to inline content starts on its own line. `Tabs.List` no longer accepts `render`.
- 7264f4b: On touch devices, tapping a group in the sidebar icon rail now opens its flyout, the same popover a mouse opens on hover, so its pages can be reached. Before, nothing happened: the flyout only opened on hover, and the group's own submenu is hidden at icon width. The flyout closes on a second tap, a tap outside, `Escape`, or when a page in it is opened, and only one group's flyout is open at a time. On a touch device, a group with its own page is a button in the rail; its page is linked from the flyout heading instead. Opening the flyout from the keyboard moves focus into it, and closing it returns focus to the icon. The flyout is now built on Base UI `Popover`, which also keeps it on screen next to its icon. Devices with a mouse keep the hover behaviour. Sidebar item tooltips are now disabled, rather than hidden, outside the icon rail, and `Tooltip.Root` accepts Base UI's `disabled` prop.

## 1.19.0

### Minor Changes

- 1411958: Add the `subtle-neutral` Badge variant, for low-emphasis tags with no status. It reads the neutral roles (`bg-neutral-surface`, `text-neutral-text`, `hover:bg-neutral-surface-hover`), as the other subtle variants read their intent roles.
  
  ```tsx
  <Badge variant="subtle-neutral">Archived</Badge>
  ```
  
  In the default palette it has the same background as `neutral`, because `--muted` and `--secondary` have the same value (gray 100 in light mode, gray 800 in dark mode). In `bloom`, and in `cream` light mode, `--muted` is closer to the page background than `--secondary`, so `subtle-neutral` is quieter than `neutral`.
- b8ead52: Add `cellProps(row)`, `headerProps(ctx)`, and `footerProps(ctx)` callbacks to DataTable columns to set `className`, `style`, and `title` on the entire data/header/footer cell, including padding. Each can return `undefined` to keep the defaults; `headerProps` receives the same label and sort context as `header`, and `footerProps` receives the same current-page `rows` as `footer`.
  Inline body-cell backgrounds remain visible on hover and selection, including in pinned columns. Footer styling is skipped during loading and errors and for hidden columns; it does not create a footer row by itself. Content, sorting, and context menus keep their existing behavior; existing tables are unchanged.
  
  ```tsx
  column({
    id: "hours",
    type: "number",
    headerProps: () => ({
      style: { backgroundColor: "var(--muted)" },
      title: "Monthly overtime hours",
    }),
    footer: ({ rows }) => rows.reduce((sum, row) => sum + row.hours, 0),
    footerProps: ({ rows }) => ({
      style: { backgroundColor: "var(--muted)" },
      title: `Total overtime for ${rows.length} rows on this page`,
    }),
    cellProps: (row) =>
      row.hours >= 60
        ? {
            style: { backgroundColor: "var(--danger-solid)", color: "var(--danger-contrast)" },
            title: "Overtime threshold exceeded",
          }
        : undefined,
  });
  ```
- 3cce13f: Add `Column.footer` for static labels and rendered summaries in a sticky row that follows column layout without adding synthetic data rows.
  Footer renderers receive the current page's read-only rows through the exported `FooterRenderContext<TRow>`, mirroring the named `HeaderRenderContext` API.
  During loading and page changes, the footer row stays mounted with skeletons instead of displaying stale totals or evaluating footer renderers.
  The existing `DataTable.Footer` pagination and bulk-action container is unchanged.
  
  ```tsx
  import type { Column } from "@tailor-platform/app-shell";
  
  const columns: Column<{ quantity: number | null }>[] = [
    {
      id: "quantity",
      label: "Quantity",
      type: "number",
      footer: ({ rows }) => rows.reduce((sum, row) => sum + (row.quantity ?? 0), 0),
    },
  ];
  ```
- 4e7f81b: Add selector-based `aggregations.sum(selector)`, `avg(selector)`, `min(selector)`, `max(selector)`, and `count(selector)` helpers. Each requires a row selector and accepts an optional second, result-only transformer, returning a reusable callback over `{ rows }` without depending on React or DataTable.
  
  Use the callback as an ordinary `Column.footer` renderer to summarize the current page. Numeric selectors are type-checked and selected values are also validated at runtime, without changing the existing column helper or footer context API. The selector determines the source independently of the column's ID or accessor.
  
  ```tsx
  import { aggregations, createColumnHelper } from "@tailor-platform/app-shell";
  
  const { column } = createColumnHelper<Order>();
  column({ id: "quantity", type: "number", footer: aggregations.sum((row) => row.quantity) });
  ```
- 4bc2834: Add `ItemList` for compact icon-and-label navigation and actions with collapsible groups, flat sections, and separators. Items require `onClick` or `render`; groups accept rich `ReactNode` titles, heading-only `onClick`, and an explicit `expandOnClick` setting (default `true`).
  
  Use AppShell's `Link` or `NavLink` through `render` for page navigation. ItemList also emphasizes `aria-current="page"`, so `NavLink` can supply both current-page semantics and the active appearance without a separate `isActive` prop. Sidebar behavior remains unchanged.
  
  ```tsx
  import { ItemList } from "@tailor-platform/app-shell";
  
  <ItemList.Root>
    <ItemList.Group
      title="Getting started"
      render={<a href="#getting-started" />}
      expandOnClick={false}
    >
      <ItemList.Item render={<a href="#installation" aria-label="Installation" />}>
        Installation
      </ItemList.Item>
    </ItemList.Group>
  </ItemList.Root>;
  ```
- eb44189: AppShell components now use the typography roles. Titles, descriptions, captions, messages, error text, and key and value display render with `Text`; controls such as buttons, inputs, menu items, badges, and table cells use the role classes. Most text looks the same. These values change:
  
  - Text below 12px moves to 12px: chat history group titles, tool status and section labels, tool JSON, command palette paths and descriptions, chain-of-thought search result badges, and `xs` and `sm` Avatar initials.
  - Line heights outside the roles move to the role: chat messages (`body-md-relaxed`, 22.75 to 24px), attachment file names and upload text, the ActivityCard activity line, Appearance switcher options, and paragraphs in `Alert.Description`.
  - Section labels use weight 500: the filter rail section legend, the ActivityCard day label, and `Menu.GroupLabel` (600 to 500).
  - Key and value pairs use a 500 key and a 400 value: DescriptionCard values (500 to 400), and the AppInfo, DocumentProgressCard, and CsvImporter summary keys (400 to 500).
  - The chat empty state title and the default sidebar app title use `heading-sm` (600).
  - `Alert.Title` drops its letter spacing (-0.025em to 0).
  - A selected item uses weight 600 (500 before): sidebar items, chat history, and the DataTable filter panel.
  - Inline code and code blocks use `code-sm`, with an 18px line height.
  
  Element types do not change. Elements rendered with `Text` and no `data-slot` of their own get `data-slot="text"`.
- 2413432: Add an optional `emptyContent` prop to `ActionPanel` for localized strings or custom React nodes.
  Align the title, action icons, and empty content while preserving horizontal padding around action hover backgrounds and focus rings.
  Omitting `emptyContent` shows the default message in the AppShell locale (English or Japanese); custom strings use the same muted body styling. Passing `null` hides the content and its additional spacing while keeping the card and title.
  
  ```tsx
  <ActionPanel title="操作" actions={[]} emptyContent={<p>利用可能な操作はありません</p>} />
  ```
- bb54644: Add built-in error popovers to DataTable inline editing. When `onValueChange` or `onValueCommitted` throws or returns a rejected Promise, the affected cell shows an error. Throw the exported `CellEditError` with a translated, user-facing message to display that text; other failures display the localized message “Could not confirm this change”.
  
  Alongside this feedback, the editor now retains pending and failed drafts for correction or retry. Confirmation waits for any pending `onValueChange` check to succeed, and the draft clears only after confirmation succeeds. Drafts remain editable without trapping cell navigation. For direct inputs, Tab and Shift+Tab retain an already failed commit without retrying it; press Enter to retry. Data adoption, persistence, and rollback remain consumer-owned.
  
  Each new failure automatically opens its popover without moving focus. Closing the details retains the draft and error, which can be inspected again with the error icon or Alt+ArrowDown. Tab or Shift+Tab to another cell or out of the table dismisses the details without trapping focus; Tab within interactive error content remains available. Esc closes open details first; a subsequent Esc discards the draft and error together. The standard popover adds no reset action.
  
  For example, reject negative quantities with a user-facing message. Invalid drafts remain editable; successful confirmation updates the consumer-owned rows:
  
  ```tsx
  import { useState } from "react";
  import {
    CellEditError,
    DataTable,
    createColumnHelper,
    useDataTable,
  } from "@tailor-platform/app-shell";
  
  type Item = { id: string; quantity: number | null };
  const { column } = createColumnHelper<Item>();
  
  function EditableItems() {
    const [rows, setRows] = useState<Item[]>([{ id: "item-1", quantity: 5 }]);
    const columns = [
      column({
        id: "quantity",
        label: "Quantity",
        type: "number",
        edit: {
          onValueCommitted: (row, value) => {
            if (value !== null && value < 0) {
              throw new CellEditError("Quantity must be zero or greater");
            }
            setRows((current) =>
              current.map((item) => (item.id === row.id ? { ...item, quantity: value } : item)),
            );
          },
        },
      }),
    ];
    const table = useDataTable({ columns, data: { rows } });
  
    return (
      <DataTable.Root value={table}>
        <DataTable.Table />
      </DataTable.Root>
    );
  }
  ```
  
  The standard error popover needs no configuration. To customize its body or include consumer-owned actions, add `error.render` to the column's `edit` config. The renderer receives the current row and the original thrown value:
  
  ```tsx
  error: {
    render: ({ row, error }) => (
      <div>
        <p>Could not update item {row.id}</p>
        <p>{error instanceof CellEditError ? error.message : "Please try again later"}</p>
      </div>
    ),
  },
  ```
  
  If the callback handles its own failures and feedback instead, set `edit.error: false` to disable callback interception and retain eager edit completion.
- 5db7473: Add element components to `Text`: `Text.h1` to `Text.h6`, `Text.p`, `Text.span`, and `Text.div`. Each one always renders its named HTML element with a default typography role, and takes `variant`, `className`, the element's own attributes, and a ref.
  
  ```tsx
  <Text.h1>Purchase orders</Text.h1>
  <Text.h3 variant="heading-lg">Line items</Text.h3>
  <Text.p className="text-muted-foreground">Orders sent this month.</Text.p>
  <Text.span variant="body-sm">Updated recently</Text.span>
  ```
  
  The defaults are `heading-lg` for `Text.h1`, `heading-md` for `Text.h2`, `heading-sm` for `Text.h3` to `Text.h6`, `body-md` for `Text.p` and `Text.div`, and `label-md` for `Text.span`. Headings written this way do not need a `jsx-a11y/heading-has-content` disable comment. `Text` and its `render` prop do not change; use `render` for other elements and to compose with another component.

### Patch Changes

- aaa4c6a: Mark active internal sidebar links with `aria-current="page"` in custom, grouped, and generated navigation. Screen readers can identify the current page without application code editing the link element.
- cc749d5: `Field.Control` now logs a console warning when it is given an AppShell control that draws its own frame through `render`, such as `<Field.Control render={<Select />} />`. That composition renders a double border. The warning logs in every build, not only in development, because it only fires for UI that is already broken. `Select`, `Combobox`, `Autocomplete`, `Checkbox`, `Textarea`, `DateField`, `DatePicker`, and `DateRangePicker` go directly under `Field.Root` instead. The Form, Select, and form-modal docs now say which controls go where.
- eee5b85: The published package no longer includes `dist/semantic-contrast.test.ts` and `dist/theme-bridge.test.ts`. These internal test files were copied into `dist/` by mistake. No public API or CSS changes.
- b0fd352: Prevent IME confirmation Enter from applying DataTable filters or closing their value editors mid-input.
  Use consistent IME detection, including the keyCode 229 fallback, in filters, cell editors, the command palette, and AI chat.
- 1bd0ecf: `SidebarItem` and `SidebarGroup` without an `icon` now show the first letter of their title in the collapsed icon rail, instead of an empty button.
- 6b6e21c: Document the contrast thresholds for the semantic colour roles: 4.5:1 for text and 3:1 for non-text. The styling guide now states that the hue roles have the same values in every shipped palette, and lists the known exceptions: hover text, status content directly on the `bloom` light shell gradient, and the `warning` solid and indicator against a light card. The contrast test now checks the `cream` and `bloom` palettes as well as `default`. No colour values change.
- 04ca43c: The `app-shell-patterns` skill has two new rules. Text uses `Text` and typography roles, not a bare `<p>`, `<h*>`, or `<span>` with `text-sm` or `text-lg font-semibold`. Status and feedback colors use the semantic color roles, not the deprecated `--status-*`, `--alert-*`, or `--destructive` tokens.
  The document detail page example, the typography guide, and the quickstart now use `Text`. The example's `Value` helper now uses `body-md`, the same role as the built-in `DescriptionCard` values.
- 0d9d449: The bundled `app-shell-patterns` skill now records the `@tailor-platform/app-shell` version it was generated from, in its `metadata.app-shell-version` frontmatter and in a new "Version" section. The skill tells the agent to compare it with the installed package and to suggest re-syncing a vendored copy that has fallen behind.
- 704fd0f: `Select`'s dropdown now has a 4px inner gap, like `Menu`, `Combobox` and `Autocomplete`, so the highlighted option no longer touches the dropdown's edges.
- eb44189: `Text` passes `children` only when you give them. A `render` element that supplies its own content now keeps it, for example `<Text variant="label-md" render={<Field.Error />} />` shows the validation message.
- 7f27830: Fix vertical alignment of alert text with its icon and dismiss button, including alerts using only `Alert.Root` and `Alert.Description`.
  Center items within each grid row while preserving the title, description, and action layout.

## 1.18.0

### Minor Changes

- 06ee7c2: `--destructive` and `--destructive-foreground` are now aliases of `--danger-solid` and `--danger-contrast`, and the shipped components read the danger roles instead of `destructive` utilities. The names, `Button variant="destructive"` and `text-destructive` keep working.
  
  `--destructive`, `--destructive-foreground` and their utilities (`bg-destructive`, `text-destructive`, `border-destructive`, `text-destructive-foreground`) are deprecated and will be removed in the next major. They keep working in 1.x; new code uses the danger roles: `bg-danger-solid` for fills, `text-danger-text` for text, `text-danger-contrast` for text on the solid, and `border-danger-solid` for invalid-state borders (`border-danger-border` is for decorative borders only; it is 1.67:1 on the card). `Button variant="destructive"` has no replacement yet, so it is not deprecated in this release; the next major renames it to `danger`.
  
  Visible changes in the default palette:
  
  - Dark-mode `Button variant="destructive"` is a full `#dc2626` fill with white text. It was `#f87171` at 60% opacity. Hover uses `--danger-solid-hover`.
  - `text-destructive` now resolves to the solid colour: `#dc2626` in dark mode (was `#f87171`), which is below 4.5:1 as text on the dark card. Error text in components uses `text-danger-text` (light `#ce0c17`, dark `#ff9083`). Use `text-danger-text` for text in your own code.
  - Invalid borders and focus rings on `Input`, `Textarea`, `Checkbox`, `Field` and `DateField` read `--danger-solid`. The dark invalid border changes from `#f87171` to `#dc2626` (3.71:1 on the card).
  - `CsvImporter` error cells use `bg-danger-surface`, matching the warning cells.
  - A theme that overrides `--destructive` no longer changes the shipped components; override `--danger-solid` (and the other danger roles) instead. `cream`, `bloom` and the theme template no longer set `--destructive`; their values were the same as the default.
- 37eb4c1: Add a `--backdrop` colour token and the `bg-backdrop` utility for the dim layer behind modals. `Dialog`, `Sheet` and the CsvImporter drawer use it instead of `bg-black/50`. The value is the same (black at 50%), so nothing changes on screen. Override `--backdrop` on `:root` to change every backdrop at once.
  
  In the default palette, the surface and brand colours now read the internal gray scale and a white step, and the dark-mode lines read white alpha steps. All colours are unchanged. If your code reads these tokens with `getComputedStyle(...).getPropertyValue()`, the string changes notation, for example `#171717` instead of `rgba(23, 23, 23, 1)`, for `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--accent-foreground`, `--background`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`, `--muted`, `--sidebar`, `--sidebar-foreground`, and light-mode `--sidebar-border`. `--foreground`, `--muted-foreground`, `--border` and `--input` already read the gray scale in 1.17.0, and the dark-mode lines keep the same `rgba(...)` string. The `cream` and `bloom` palettes are not changed.
- 62ff6a9: Add the `Text` component. It applies a typography role with the `variant` prop and does not set a color. Heading roles render `h2`, body roles render `p`, and label and code roles render `span`. Use the `render` prop to choose a different element, such as the heading level.
  
  ```tsx
  import { Text } from "@tailor-platform/app-shell";
  
  <Text variant="heading-md" render={<h3 />}>Line items</Text>
  <Text variant="body-md" className="text-muted-foreground">Orders sent this month.</Text>
  ```
- 8e83510: Add typed inline editors to `DataTable` columns with optional `edit.onValueChange` for raw drafts and required `edit.onValueCommitted` for changed, confirmed editor outputs. Enter ends editing in the same cell; Tab confirms and moves between editable cells. Date-time drafts preserve incomplete day/time parts and require explicit Done or Clear.
  
  Dropdowns confirm only on Enter, Tab, or clicking a choice; outside click, blur, and Esc cancel without callbacks, including exact-label searches and keyboard-highlighted candidates. Hover is not an explicit selection. Tab focuses a closed dropdown, and one Enter opens it without confirming; Tab without selecting or searching only moves focus.
  
  The consumer owns validation, adoption, persistence, and rollback. Document immediate field saving and collect-then-submit patterns, export the editing option types and `DateTimeDraft`, and retain JavaScript-number-based numeric editing with `.` independently of display locale.
  
  ```tsx
  column({
    id: "received",
    label: "Received",
    type: "number",
    edit: {
      canEdit: (row) => row.status === "draft",
      onValueCommitted: (row, value) =>
        setRows((current) =>
          current.map((line) => (line.id === row.id ? { ...line, received: value } : line)),
        ),
    },
  });
  ```
- 3ac8b19: Rename the typography role variables from `--app-shell-type-<role>-<size|line-height|weight|letter-spacing>` to `--type-<role>-<size|line-height|weight|letter-spacing>`, to match the colour roles (`--danger-*`, ...) and `--semantic-shadow-*`.
  
  The old names still work: each `text-*` utility reads the matching `--app-shell-type-*` first and falls back to `--type-*`, so an override such as `--app-shell-type-heading-md-size` keeps its effect, on `:root` or on any other element. The old names are deprecated and will be removed in the next major. Rename them in your CSS:
  
  ```css
  :root {
    --type-heading-md-size: 1.25rem; /* was --app-shell-type-heading-md-size */
  }
  ```
  
  The `text-*` utilities (`text-heading-md`, ...) do not change.
  
  AppShell no longer defines the `--app-shell-type-*` variables. Code that reads them with `getComputedStyle(...).getPropertyValue()` gets an empty string; read `--type-*` instead.

### Patch Changes

- caf5877: Correct the `defineI18nLabels` guidance for locale-first catalogs, component `useT`, runtime keys, and function-valued labels.
  Add an i18n pattern and a screen-building skill entry point covering UI language, label organization, and stable server codes.
- 925d27f: Clarify that collection hooks return `variables.query` as `undefined` when no filters are active.
  Document `variables.query ?? {}` for callers that need an object; runtime behavior and public types are unchanged.

## 1.17.0

### Minor Changes

- 31e0524: Add semantic colour roles (`--{info|success|warning|danger|neutral}-{surface|surface-hover|border|solid|solid-hover|text|contrast|indicator}`), available as Tailwind colours. `--status-*` and `--alert-*` now alias these roles, and Badge reads them, so `text` on `surface` and `contrast` on `solid` are at least 4.5:1 in the default palette, in light and dark mode.
  
  ```tsx
  <span className="rounded-md bg-success-surface px-2 py-0.5 text-success-text">Paid</span>
  ```
  
  A gray scale (`--primitive-gray-{50..950}`, Tailwind neutral) is also added; the default palette's text and line tokens read it, with no value change.
  
  Visible changes in the default palette:
  
  - `--status-*` and `--alert-*` are deprecated and will be removed in the next major. `bg-status-*` and `bg-alert-*` keep working; new code uses the roles.
  - `bg-status-*` and `bg-alert-*` change values. `--status-default` now follows `--muted-foreground` (it was a fixed `#737373`), so it is theme-dependent and translucent in the `cream` and `bloom` palettes.
  - `--status-*` are fill colours; do not use them as text (below 4.5:1 in dark mode). Use `text-{intent}-text` instead (for example `text-status-completed` becomes `text-success-text`).
  - Badge, Alert, CsvImporter and MetricCard read the semantic roles. To recolour them, override `--{intent}-*`; overriding `--status-*` or `--alert-*` no longer changes these components.
  - Badge `error` and `subtle-error`, and Alert `error`, follow `--danger-*` instead of `--destructive`. Button and `text-destructive` still follow `--destructive`.
  - The warning Badge text is dark instead of white. Alert description text now has the same colour as the Alert title.
- ce4bcf9: Add `padding="none"` to `Card.Content` for edge-to-edge content such as a `Table`, `DataTable` or divided list.
  
  ```tsx
  <Card.Root>
    <Card.Header title="Line items" />
    <Card.Content padding="none">
      <DataTable.Root value={table}>
        <DataTable.Table />
      </DataTable.Root>
    </Card.Content>
  </Card.Root>
  ```
  
  Cells keep their own 24px inset, so the first column lines up with the card title. Row backgrounds stay inside the card's rounded corners, and a nested `DataTable` drops its own border. This replaces the `className="px-0!"` workaround.
- 1402b6f: Add controlled and uncontrolled row selection through `useDataTable`'s `rowSelection` option. Pass `selectedIds` with `onChange` to control selection, or `defaultSelectedIds` to initialize table-owned selection. The existing `onSelectionChange` callback is deprecated in favor of `rowSelection.onChange`, but remains supported for compatibility.
  
  ```tsx
  const table = useDataTable({
    columns,
    data,
    rowSelection: { selectedIds, onChange: setSelectedIds },
  });
  ```
- 5893b12: Add `FilterRail`, an always-visible faceted filter rail that sits beside a `DataTable` and writes the same `CollectionControl`.
  
  Sections are config — any mix of `checkbox`, `radio`, `boolean`, `text`, `numberRange`, `date`, `dateRange` and `custom` — and every other feature is an optional part: `Header`, `ClearAll` and `Settings` (show / hide, reorder, sort). Each section collapses from a chevron by its title (`defaultCollapsed` to start closed) and still shows its selected count while collapsed. Below `lg` the rail turns itself into a left sheet behind a "Filters" button, like the Sidebar; wrap the page in `FilterRail.Provider` to place that button (`FilterRail.Trigger`) anywhere.
  
  ```tsx
  <FilterRail.Root control={control} sections={sections} layout={layout}>
    <FilterRail.Header>
      <FilterRail.ClearAll />
      <FilterRail.Settings />
    </FilterRail.Header>
    <FilterRail.Sections />
  </FilterRail.Root>
  ```
  
  Companion hook: `useFilterRailLayout` (persisted section layout). Checkbox and radio sections are for small, fixed sets of values; the docs explain which control to use for fields whose values keep growing.
- ecc2f57: Add `SidebarSection` for grouping flat sidebar navigation items under a static heading. Unlike `SidebarGroup`, a section is neither collapsible nor navigable, and its items keep top-level styling. In the icon rail the heading is hidden. Combine it with `SidebarSeparator` to add dividers.
  
  `SidebarSeparator` now adds 4px of space above the line and 8px below it, so the items after a separator read as a new section. Sidebars that already use `SidebarSeparator` get this extra spacing.
  
  ```tsx
  <DefaultSidebar>
    <SidebarItem to="/overview" />
    <SidebarSeparator />
    <SidebarSection title="Services">
      <SidebarItem to="/ai-gateways" />
      <SidebarItem to="/applications" />
    </SidebarSection>
  </DefaultSidebar>
  ```
- 94f6a5a: Add ID-based bulk actions to `DataTable`. Pass `rowSelection.actions` to `useDataTable` and, while rows are selected, `DataTable.Footer` becomes a bulk-action bar: the selection count, your actions, and a Clear button, with pagination kept alongside. `onClick` receives a click-time copy of all selected ids, including ids whose rows have not been loaded. Consumers own eligibility checks, required fetching, confirmation UI, and execution; selection actions do not have row-based `canApply` or automatic eligible counts/disabled states.
  
  Return the promise from `onClick` for pending-state tracking: actions and Clear are disabled with a spinner meanwhile. A confirmation dialog can hand a later request back through `helpers.run`. Neither success nor rejection changes selection, and there is no `keepSelection` option. Use controlled `rowSelection` to remove only ids actually changed from the current selection, preserving ineligible records and newer selections. The explicit `clearSelection` helper remains available for intentional clearing of every page.
  
  ```tsx
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const table = useDataTable({
    columns,
    data,
    control,
    rowSelection: {
      selectedIds,
      onChange: setSelectedIds,
      actions: [
        {
          id: "activate",
          label: "Activate",
          onClick: async (ids) => {
            const activatedIds = new Set(await activate(ids));
            setSelectedIds((current) => current.filter((id) => !activatedIds.has(id)));
          },
        },
      ],
    },
  });
  ```
  
  `RowAction<TRow>` and the non-generic `SelectionAction` share the non-generic presentation base `DataTableAction` (`id`, `label`, `icon`, `variant`). `RowAction` gains row-based `canApply`; its `isDisabled`, which reads the other way round, is deprecated but still honoured. Bulk eligibility belongs in the consumer's ID-based workflow.
  
  Selection stores IDs only, without a row-object cache; consumers fetch records required by their bulk-operation workflow. Providing `rowSelection` enables selection, including `{ actions }` without a callback. Omitted or empty `actions` show no bulk-action bar but still enable checkboxes. The first three actions render as buttons and the rest collapse into a "More actions" menu. On a page-scrolling table the bar sticks to the bottom of the viewport until the table's end scrolls into view.
  
  **Behavior change:** the header checkbox is now page-scoped in both directions. Checking it adds the current page's rows to the selection instead of replacing it, and unchecking it removes only the current page's rows instead of clearing every page. `clearSelection` still empties everything (and is now a no-op when nothing is selected), and the new `deselectAllRows` is the page-scoped counterpart of `selectAllRows`.
  
  The `interaction/multi-select` pattern in the bundled `app-shell-patterns` skill is rewritten around `rowSelection.actions`, replacing the floating bar on a hand-built table. The hook return value and table context also expose the original configuration as `rowSelection`, keeping actions under `rowSelection.actions` throughout.
- 403eebe: Add typography role tokens. A role sets font size, line height, font weight, and letter spacing together. Ten `text-*` utilities are available after you import `@tailor-platform/app-shell/styles`: `text-heading-lg`, `text-heading-md`, `text-heading-sm`, `text-body-md`, `text-body-sm`, `text-label-md`, `text-label-sm`, `text-code-sm`, `text-body-md-relaxed`, and `text-body-sm-relaxed`.
  
  ```tsx
  <h2 className="text-heading-md">Purchase orders</h2>
  <p className="text-body-md text-muted-foreground">Orders sent to suppliers this month.</p>
  ```
  
  Each role reads four CSS variables named `--app-shell-type-<role>-<size|line-height|weight|letter-spacing>`, which you can override on `:root`. AppShell's `cn()` now keeps a role together with a text color class, for example in `className="text-label-md text-muted-foreground"` passed to an AppShell component. If your app has its own `tailwind-merge` setup, see the Typography section of the styling guide.
- 95bc8f2: Add `showDayOfWeek` to `DateField`, `DatePicker`, and `DateRangePicker`. It appends the locale's short day of the week where the locale places it (`2025/12/19(金)`, `Fri, 12/19/2025`). It is read-only and derived from the entered date. While a date segment is mid-entry it keeps showing the previous day of the week, so typing `25` never flashes the 2nd's. Screen readers hear the full day name with each date segment's value.
  
  ```tsx
  <DatePicker aria-label="Closing date" showDayOfWeek />
  ```

### Patch Changes

- 529b3ac: Fix the `form/modal` pattern in the docs and the bundled `app-shell-patterns` skill. Both examples built the dialog body on a native `<form onSubmit>` with `new FormData(event.currentTarget)`, which skips `Form` validation and server-error routing and contradicts the pattern's own rules. They now use `Form` with `onFormSubmit(values)`, plain `<Field.Control />`, and a `type="button"` Cancel. Refs tailor-inc/platform-planning#2000.
- 8bf9540: Fix `DataTable.Filters` datetime values to serialize as RFC 3339 instants and display existing instants in the configured timezone (or the user's local timezone when unset).
  
  Document that apps should set `AppShell.timeZone` for shared business-day filtering; `locale` does not determine the timezone. Clarify date-only versus datetime fields and the handling of programmatic and persisted filter values.
- 8bf9540: Normalize datetime filters in metadata-backed collection hooks before initial queries and filter updates, including URL and saved-view restoration. Interpret timezone-less values in the AppShell timezone and reject invalid datetime values without dropping filter constraints; hooks without metadata remain unchanged.
  
  Use the AppShell timezone consistently for built-in DataTable date cells and cell-menu filters, while preserving date-only calendar values. Reuse date formatters per column across rows and unchanged-column renders instead of constructing them for every cell.
- 4c366d1: Fix 12-hour time display in `DateField`, `DatePicker` and `DateRangePicker`. With `granularity` set to `hour`, `minute` or `second` and a 12-hour cycle (`hourCycle={12}`, or a 12-hour locale such as `en-US`), afternoon values showed as e.g. "18:00 AM", and editing any segment saved them 12 hours early (06:xx). PM values now show as "06:00 PM", midnight and noon as 12 AM / 12 PM, and edits keep the correct hour. Changing `hourCycle` (or a locale change that flips the default cycle) on a mounted field now re-encodes the time segments instead of misreading them. Refs tailor-inc/platform-planning#2039.
- 430fd6a: `DatePicker` and `DateRangePicker` now open their calendar on the current field value. Previously a date typed into the segments (or set from outside while closed) was ignored, so the popover opened on today's month — or on whatever month was last viewed — and arrow-key + Enter selected relative to that. The calendar now focuses the selected/typed date on every open (the range start, else a typed end), falling back to today when empty.
- 5893b12: Fix `<Layout fill>` with several columns on narrow screens. Below the breakpoint where the columns stack (`lg` for two columns, `xl` for three), the layout no longer bounds its rows, so no column is squashed to zero height and the content area scrolls as usual — as the `fill` docs already describe. Side-by-side behaviour is unchanged.
- 266c945: Remove the shadow from Button `secondary` and from the text controls (Input, Textarea, Field.Control, DateField, Select, Combobox, Autocomplete).
- 5481215: Fix the hook documentation and the bundled `app-shell-patterns` skill where the examples did not match the real return types. Both `useAppShell()` and `useAppShellData()` expose a `contextData` property (not `context`, and not the data object itself); `useAppShell()` also returns the configuration. `useAppShellConfig()` returns `{ title, icon, favicon, appInfo, configurations }` with `modules` under `configurations`, and `useToast()` returns the sonner `toast` function (`toast("Saved")`, `toast.success(...)`) rather than `{ toast }` with a `{ title, description, variant }` object. Copying the old examples produced TS2339 and TS2353 errors.
- 589a66f: Use the current viewport for the sidebar's first client-only render instead of initially treating mobile and tablet widths as desktop.
  Existing breakpoints and the desktop fallback during server rendering and initial hydration remain unchanged.
- d8d4ec3: Fix the selected sidebar item ignoring `--sidebar-accent-foreground`. `SidebarItem`, linked `SidebarGroup` headers, and the auto-generated sidebar now mark the current page's button as active (`data-active="true"`), so its background, weight, and text colour all follow the sidebar accent tokens. Built-in themes look the same; themes that set a distinct `--sidebar-accent-foreground` now show it without a custom `render` workaround. Refs tailor-inc/platform-planning#1946.
- 8f0250f: Keep the GraphQL documentation and skill example's query context stable between renders.
  This avoids urql query re-execution loops when the example is used in a component.
- 8e58b98: Fix localized breadcrumb overrides by recognizing translation functions created by `labels.t()` and resolving callback-returned `LocalizedString` values using the current AppShell locale. This applies to modules, resources, and file-based page metadata while preserving existing URL-segment callbacks.
  
  Use `breadcrumbTitle: labels.t("orders")` directly, or `breadcrumbTitle: (segment) => labels.t("order", { id: segment })` for dynamic labels, without `as string`. The existing `() => labels.t(key)` form remains supported.
- 06c59b8: Fix Decimal metadata and query types to use strings with numeric sort/filter operators, matching the GraphQL Decimal scalar.
  Preserve decimal precision when adding, editing, or restoring DataTable filters. Regenerate SDK metadata to update decimal fields previously marked as `number`.
- b7769c5: Fix image preview Blob URLs leaking when `useAttachment` unmounts after a successful `applyChanges()` call.
  Previews remain available while displayed and are released on deletion or unmount.
- 1fbf1c8: Button `outline` now has a transparent background (like Input) instead of `--background`, and no shadow, so it no longer shows up as a slightly gray fill on white surfaces such as `Card`. The `cream` and `bloom` themes no longer need their own transparent override for outline buttons, so those rules are removed.
  
  Tabs `capsule` uses a translucent black track (`bg-black/5`) instead of `--background`, and the active capsule tab uses `--card` (white in light mode, a slightly lighter `bg-input/60` in dark mode) instead of a tinted `bg-primary/10`, so it no longer follows the theme colour.

## 1.16.0

### Minor Changes

- 820ddb3: Add a full-width `Toolbar` with composable rows, grouped controls, separators, and optional edge-to-edge row layout.
  
  ```tsx
  <Toolbar.Root>
    <Toolbar.Row justify="between" aria-label="List actions">
      <Toolbar.Group>
        <DataTable.Filters />
      </Toolbar.Group>
      <Toolbar.Group>
        <DataTable.ColumnSettings />
      </Toolbar.Group>
    </Toolbar.Row>
  </Toolbar.Root>
  ```
  
  AppShell Buttons, inputs, selects, comboboxes, and tabs automatically participate in toolbar keyboard navigation.
- 7abf5a0: Update `@tailor-platform/auth-public-client` to `^0.7.0` and preserve the current path, query string, and hash across authentication redirects.
  
  `useAuth().login()` accepts an optional same-origin `returnTo` destination.

### Patch Changes

- 486607c: The 1.15.0 release notes were amended. Its `@base-ui/react` update from 1.6.0 to 1.8.0 changed two behaviours that can break consumer tests:
  
  - `Select` no longer renders its options into the DOM until it is opened. Open it before asserting option text.
  - Opening a `Dialog` or `AlertDialog` applies a scroll lock that can move a button under a Playwright click. Press dialog buttons with `locator.press("Enter")` instead of `click()`.
  
  See the [1.15.0 migration entry](https://github.com/tailor-platform/app-shell/blob/main/docs/migrations.md#1150-base-ui-180-breaks-closed-select-and-dialog-click-tests).
- afe5479: Fix the `DatePicker`, `DateField` and `DateRangePicker` calendar rendering behind a `Dialog` when opened inside one.
- 48f9f90: Rebuild the `form/composer` pattern on `Form` + `Field`. It was the only `form/*` pattern with neither — a bare `Card` of controls with an `onClick` submit — which left it inconsistent with its four siblings and short of three things a composer actually needs.
  
  The body now sits in a `Field.Root` with a `sr-only` `Field.Label` (a real label instead of `aria-label`, so error and description wiring stays available), Send is `type="submit"` so validation gates it, and server rejections — moderation, rate limit, thread closed — route through `Form`'s `errors` prop into `Field.Error` rather than a toast, landing next to the text the user still has.
  
  The body stays **controlled**: it is read during render to gate Send and to swap the placeholder, which a submit-time handler cannot do. The pattern doc now says so explicitly, because this is the one `form/*` pattern where field state is load-bearing rather than redundant — elsewhere `onFormSubmit` reads registered `Field.Root`s and mirroring values into state is the anti-pattern.
  
  Also fixes a data-loss path in the reference implementation: it cleared the body unconditionally, losing the user's text when a submit failed. It now clears only on success.
- bad3569: Updated [sonner](https://www.npmjs.com/package/sonner) (^2.0.7 -> ^2.0.8)
- bc52460: Updated [@internationalized/date](https://www.npmjs.com/package/@internationalized/date) (3.12.2 -> 3.12.4)
- c3e4b52: Fix `Combobox.Async` to search a pasted or programmatically filled value on its first open.
- 4e49591: Fix `SidebarItem` title overrides accepting localized strings. Pass a value from `defineI18nLabels` directly to `title` and it resolves with the active AppShell locale.

## 1.15.0

### Minor Changes

- 16d0748: Add `AIChat`, a component for building an LLM assistant UI — a streaming conversation view over a composer. Migrates the UI Catalogue "AI chat" pattern (platform-planning#1748).
  
  `AIChat` places three regions in a fixed order — `AIChat.Header` (optional), `AIChat.Conversation`, `AIChat.Composer` (optional) — each carrying its own props, with the chat's `status` on the root. The transcript inside `AIChat.Conversation` is composed from attached parts: `AIChat.Message`, `.Response`, `.EmptyState`, `.Suggestions`/`.Suggestion`, `.Actions`/`.Action`, `.Reasoning*`, `.ChainOfThought*`, `.Tool*`, `.Sources*`, and `.History`. The composer's body is `Textarea`, following the `form/composer` pattern; `status` plugs directly into `useAIChat()`.
  
  ```tsx
  import { AIChat, useAIChat, createAIGatewayClient } from "@tailor-platform/app-shell";
  
  function Assistant() {
    const { messages, status, sendMessage, stop } = useAIChat({ client, model: "gpt-5" });
  
    return (
      <AIChat status={status}>
        <AIChat.Header title="Assistant" />
        <AIChat.Conversation>
          {messages.map((message) => (
            <AIChat.Message key={message.id} from={message.role}>
              <AIChat.Response>{message.content}</AIChat.Response>
            </AIChat.Message>
          ))}
        </AIChat.Conversation>
        <AIChat.Composer onSubmit={sendMessage} onStop={stop} />
      </AIChat>
    );
  }
  ```
- 05ad29f: Add right-click context menus to `DataTable` headers and cells for common column and value actions.
  
  Headers can copy labels, pin/unpin columns, sort ascending or descending, reset sort, and hide columns. Cells can copy values, copy `"[header] [value]"`, and add a single-value filter from the clicked cell.
- 218936e: Add a reusable `Spinner` component and use it for built-in loading indicators such as `ActionPanel`, command palette search, and CSV import progress. Size it with the `size` prop (`xs`, `sm`, `default`, `lg`).
  
  ```tsx
  import { Spinner } from "@tailor-platform/app-shell";
  
  <Spinner size="xs" aria-label="Loading" />;
  ```
- c9c0d54: Add a `body` slot to `SidebarLayout` for laying out your own columns beside the sidebar — a table-of-contents rail, an assistant panel docked flush against the viewport edge — without overriding AppShell internals. Whatever you pass becomes a flex row alongside the sidebar, so it widens and narrows with the sidebar automatically.
  
  Compose it from the namespaced building blocks rather than rebuilding them. `SidebarLayout.ContentContainer` is the stock content column (inset padding, pinned header slot, scroll region, and `useAppShellScrollContainer()`), so the main column keeps its normal chrome while you add columns around it.
  
  ```tsx
  <SidebarLayout
    body={
      <>
        <aside className="w-64 shrink-0 overflow-y-auto border-r">
          <TableOfContents />
        </aside>
        <SidebarLayout.ContentContainer header={<SidebarLayout.DefaultHeader />}>
          <SidebarLayout.Outlet />
        </SidebarLayout.ContentContainer>
        <aside className="w-96 shrink-0 overflow-y-auto border-l">
          <AssistantPanel />
        </aside>
      </>
    }
  />
  ```
  
  `body` replaces the region that `header` and `children` describe, so the three are mutually exclusive: passing `body` alongside either is a type error, and you place the header yourself via `ContentContainer`. Existing `header` / `children` / `sidebar` usage is unaffected.
  
  Also adds `useAppShellSidebar()` for reading and controlling the sidebar's collapsed state, replacing workarounds that observed `[data-slot="sidebar"][data-state]` with a `MutationObserver` or clicked the trigger through the DOM. `SidebarLayout.Trigger` exposes that toggle for custom headers.
  
  ```tsx
  const { open, isMobile, setOpen, toggle } = useAppShellSidebar();
  ```
- 956d728: Add `GlobalHeaderLayout` — an opinionated app-shell layout with an app-wide header above the whole shell and a sidebar that collapses to a persistent icon rail. It is a thin wrapper over `SidebarLayout` that wires the whole mode so consumers get the intended experience without reconstructing it from individual props; reach for `SidebarLayout` directly when you need the flexible primitive.
  
  ```tsx
  <GlobalHeaderLayout
    header={<GlobalHeaderLayout.DefaultHeader actions={[<AppearanceSwitcher key="a" />]} />}
    sidebar={
      <GlobalHeaderLayout.DefaultSidebar>
        <SidebarItem to="/" />
        <SidebarGroup title="Main" icon={<LayersIcon />}>
          <SidebarItem to="/dashboard" />
          <SidebarItem to="/orders" />
        </SidebarGroup>
      </GlobalHeaderLayout.DefaultSidebar>
    }
  >
    {({ Outlet }) => <Outlet />}
  </GlobalHeaderLayout>
  ```
  
  - `GlobalHeaderLayout` namespaces `.DefaultHeader` (the new `GlobalHeader` — app title + route breadcrumb + an `actions` cluster), `.DefaultSidebar` (drops its own header and turns on the icon rail, with the collapse toggle at the bottom-left), `.ContentContainer`, `.Outlet`, `.Trigger`, and `.Breadcrumb`.
  - The route-driven **`DynamicBreadcrumb`** is now exported (with the `usePathSegments` hook) — no need to hand-roll a breadcrumb.
  
  It's built on these `SidebarLayout` additions, which are also public for the primitive/escape-hatch path (all opt-in and backward compatible):
  
  - `SidebarLayout` gains a `topBar` slot — a full-width bar above the sidebar + content row; the fixed sidebar is offset to start beneath it (via `--appshell-topbar-h`, `0px` when there is no `topBar`). The bar should be `3.5rem` tall.
  - `SidebarLayout.DefaultSidebar` gains `hideHeader`, `hideSearch`, and `iconRail`. `iconRail` collapses to a persistent icon rail that stays visible at every width — including mobile, where the rail stays put and its toggle opens the full sidebar as a slide-in drawer — instead of sliding off-canvas.
  - In the icon rail, hovering a `SidebarGroup`'s icon reveals its child pages in a flyout popover (portaled so it escapes the rail's clipping, and kept within the viewport); items without children show their name in a tooltip.
  - The low-level `SidebarMenuItem` and `SidebarMenuButton` primitives are now exported, for composing custom sidebar entries (e.g. a notifications action) that behave in the icon rail like the built-ins.

### Patch Changes

- 7748583: Remove the `astw:` prefix advice from the public docs under `docs/`, applying the same styling boundary the bundled skill now states: ordinary Tailwind utilities on application markup and documented layout hooks, and component props, variants, or composition for a component's own appearance.
  
  Seventeen of the 55 classes these pages used to recommend (`astw:p-8`, `astw:mb-4`, `astw:max-h-96`, `astw:container`, `astw:max-w-7xl`, …) are absent from the shipped stylesheet, so they emitted no CSS at all — silently, with no error or warning. `docs/concepts/styling-theming.md` now explains the boundary and why a plain utility cannot override an AppShell default, and the component pages link to it.
  
  Also corrects `ActionPanel`'s JSDoc, which ships in the published `.d.ts` and told consumers to write the prefix. The Vite showcase's own demo pages were converted to plain utilities too.
- 7748583: Fix 14 utility classes in `Alert`, `MetricCard`, `AppearanceSwitcher` and `CsvImporter` that were written as `<variant>:astw:<utility>` instead of `astw:<variant>:<utility>`.
  
  Tailwind v4 requires a configured prefix to be the first segment of a class name, so none of these classes were recognised and no CSS was emitted for them — silently, with no error or warning. The styles their authors intended now apply:
  
  - `Alert` — description text uses the muted variant foreground rather than the full-strength one; `[&_p]` descriptions get relaxed line-height; the dismiss button gets its hover feedback and, more importantly, a visible focus ring (previously there was no focus indicator at all).
  - `MetricCard` — dark-mode trend colors apply instead of the light-mode `text-green-600` / `text-red-600` persisting in dark mode.
  - `AppearanceSwitcher` — the menu radio-item indicator is hidden as intended.
  - `CsvImporter` — the trailing border is removed from the last mapping row.
- ee90145: Stop documenting the `astw:` prefix as an application customization API. It is an internal prefix for AppShell's precompiled CSS, so consumer-authored utilities may be absent from the shipped stylesheet and couple applications to component internals.
  
  Use ordinary Tailwind utilities on application markup and documented layout hooks instead. For example, use `containerClassName="px-6"` on `Table.Root` and `gap={6}` on `Layout`; use component props, variants, or composition for appearance changes.
- 297f7e0: Fix the built-in Command Palette so routes under dynamic segments stay navigable when the current URL already fixes those params, including the current dynamic page. Only resolve dynamic segments on the current route branch, rather than substituting their values into sibling routes. Display resolved parameter values in palette paths, abbreviating values over eight characters with `...`.
  
  For example, when the app is on `/users/42`, the palette can include `/users/42` and `/users/42/profile` instead of dropping the `:id` branch entirely.
- a86d37c: Promote the detail-screen guidance in the bundled `app-shell-patterns` skill from a pattern to a page, rebuild it around how three real implementations structure these screens, and fix two pieces of composition advice that were wrong.
  
  `detail/hero-with-actions` moves out of `src/pattern/` to become `page/detail`, the first entry in the `page` category. A detail screen is the shape of a whole route rather than one recipe used inside one, so it belongs at the page layer where an agent meets it before choosing anything else.
  
  The main column is now a fixed card order that a record skips into but never reorders: terminal-state alerts, the summary, upstream sources and blocks, line items, downstream documents and the journal. The rail is actions, then external-system context, then history.
  
  Points worth calling out:
  
  - **Card or field is decided by cardinality, not direction.** A to-one relationship is a link field on the summary; a to-many one — or one the API can't traverse — earns a card. A record with several upstream sources gets an upstream card, above the lines.
  - **Every status axis gets its own badge, and derived axes get no control.** A lifecycle status is filled, progress statuses are `outline-*`, and a select or "mark received" button over a value another module owns claims an ownership the screen doesn't have.
  - **A total row is a claim.** `Table.Footer` only where the column genuinely sums — quantities in mixed units don't, and a currency symbol on a record with no currency reads as fabrication.
  - **Only fields the schema can answer.** Deriving one from loaded data is fine; inventing one is how a page ships broken.
  - **No back button in the rail, or anywhere in a screen's top-right.** Navigation is not an action on the record, and the top-right is not where anyone looks to go back — that is the breadcrumb's job, top left. In a terminal state the rail is omitted entirely rather than padded with navigation to avoid looking empty.
  - **No pre-computed disabled state over a refusal the server owns**, and no confirm dialog stricter than the command behind it.
  - **One scrolling column, with a single specified exception for tabs.** A second tab is earned only when the record posted a separate accounting or inventory record — a stock movement or a GL entry — and that record is the tab's subject. Column length, card count and "a details tab and an activity tab" are all explicitly not grounds for one.
  
  Consumer-facing examples use plain, unprefixed Tailwind classes, per the measured rule on tailor-inc/platform-planning#1651: a real prop where one exists, a plain utility to add a property AppShell doesn't set, and the `!` importance modifier to override one it does. `astw:` stays where it belongs — on AppShell's own internal classes.
  
  The entry takes a firm position on **editing**: prefer editing in place. Where a field is editable in the record's current state, it swaps to an input where it already sits, so someone learns one screen position per field rather than two and the page doesn't rearrange itself around the act of editing. A dialog is for a group that must validate together; a sub-route only for a whole-record edit. Both client apps reviewed already work this way. A **reference documents** card covers attachments, and a note on **width** records that AppShell imposes no maximum — apps must cap the content width themselves, which is a gap rather than a decision.
  
  It also documents a `DescriptionCard` layout trap: fields lay out as a grid in DOM order, so dropping an empty field shifts every field after it into the vacated slot, and two records of the same type then present the same information in different positions. Default to the em dash; remove a field only where its absence is itself meaningful; and group conditional fields at the end of their section, since `{ type: "divider" }` starts a new grid and bounds the shift.
  
  On **line items**, the entry no longer presents them as always few and fully fetched. A plain `Table` over lines fetched with the record is the default and covers the typical document; where a document type can run to hundreds of lines the table bounds itself with an internal scroll region and paging, and a query cap is called out as bounding the query rather than the table. Columns drawn from related records are documented as depending on where the record sits in its document chain, not as a fixed part of the table.
  
  Six questions are marked **Team input needed** with a checkbox each, to be resolved before merge: whether AppShell should own a line-items component, how far a related-records table goes before it becomes its own screen, whether a modal or Sheet is ever right for cross-checking a related record, where the boundary sits between editing in place and opening an edit route, whether an action may appear both in the actions panel and in the card listing its results, and what `Layout.Header` carries besides the title.
  
  Two other things settle rather than open. **History gets one treatment whatever its length** — an `ActivityCard` with `maxVisible` set — because a trail's length varies between records of the same type and so can't decide its presentation. And the **external-system card** now points at tailor-inc/platform-planning#775 (Integration Card), the component tracked to replace it.
  
  Two conventions that were implicit are now written down. **Links**: `text-primary` at rest, underline only on hover, app-shell's `Link` for internal routes, and `<a target="_blank" rel="noopener noreferrer">` plus a lucide `ExternalLink` for external ones — the treatment `DescriptionCard` already applies and two client apps independently converged on, added as `design-system.md` §4b. **Rail icons**: one lucide glyph per verb (`Pencil` edit, `FileEdit` amend, `Copy` duplicate, `Send` submit/post, `Check` approve, `Ban` reject, `XCircle` cancel/close, `PackagePlus` create receipt, `History` revisions, …), drawn from the icons a client codebase actually ships so the rail reads the same on every document.
  
  Two corrections to `fundamental/components.md`, both verified against the built stylesheet and a rendered page rather than inferred:
  
  - **A table inside a card needs one geometry change, not two.** The docs said to zero `Card.Content`'s padding _and_ pass `containerClassName="astw:px-6"` on `Table.Root`, claiming the cell's intrinsic `first:pl-6` "does NOT render reliably". It does — `.astw\:first\:pl-6:first-child` is in the shipped CSS — so the container's padding stacks on top of it and pushes the first column 24px right of the card title. The recipe, the two canonical examples and the DON'T example were all inverted.
  - **`ActionPanel`'s `actions` was documented as `{ label, onSelect, variant?, disabled?, hidden? }`.** The real row requires `key`, `label` and `icon`, the handler is `onClick`, and there is no `hidden` — the documented example could not compile. The row type isn't exported separately, so an actions array annotates as `ActionPanelProps["actions"]`.
  
  Also recorded: `DescriptionCard`'s `type: "date"` parses a date-only `"YYYY-MM-DD"` string with `new Date(...)`, i.e. as UTC midnight, so it renders the previous day in negative-offset timezones. Date-only fields should be pre-formatted through `render`; real timestamps keep `type: "date"`.
- 6e4f783: Update the bundled `@base-ui/react` from 1.6.0 to 1.8.0. The AppShell public API is unchanged, but two upstream behaviour changes can break consumer tests:
  
  - `Select` no longer renders its options into the DOM until it is opened. Tests that assert option text on a closed `Select` must open it first, then query the option (for example with `findByText`).
  - Opening a `Dialog` or `AlertDialog` applies a scroll lock that can shift layout while Playwright is clicking, so a coordinate click can land on the backdrop and close the dialog. Press dialog buttons with `locator.press("Enter")` instead of `click()`. `click({ force: true })` only skips Playwright's stability check and is not recommended.
  
  See the [1.15.0 migration entry](https://github.com/tailor-platform/app-shell/blob/main/docs/migrations.md#1150-base-ui-180-breaks-closed-select-and-dialog-click-tests) for examples.
  
  _This entry was amended after release to name the from-version and the two behaviour changes. The original text gave only the new version and named no behaviour change._
- 821bb49: Prefer literal route metadata when resolving `SidebarItem` labels and icons, even when a dynamic sibling route was registered first.

## 1.14.0

### Minor Changes

- 6bcbd51: Let forms be driven natively: `Form` now accepts `id`, and `Select`, `Combobox`, and `Autocomplete` accept `name`, `form`, `required`, and `inputRef` (plus `itemToStringValue` on `Select` and `Combobox`). These props were already supported by the underlying Base UI roots but were filtered out by the wrapper `Pick<>` types, so there was no way to reach them.
  
  **`Form` `id`** — a submit button rendered outside the form can now target it with the native `form` attribute, which is what the common "Save in the page header, fields in the body" layout needs:
  
  ```tsx
  <Layout.Header
    title="Create product"
    actions={[<Button key="save" type="submit" form="product-form">Save</Button>]}
  />
  <Form id="product-form" onFormSubmit={save}>…</Form>
  ```
  
  **`name` on the dropdowns** — Base UI renders a hidden input under that name, so the selected value is now visible to native submission: `new FormData(form)`, an uncontrolled `<form>`, and server actions. Previously these controls contributed nothing to the DOM payload, so a native form silently submitted without them.
  
  For non-string items, `itemToStringValue` controls serialisation (items shaped `{ value, label }` use `value` automatically). It is not available on `Combobox`'s creatable variants, which derive it internally so the pending-item sentinel serialises correctly.
  
  Note this is a _separate_ mechanism from `Form`'s `onFormSubmit`, which collects values from registered `Field.Root`s keyed by the field's `name` — that path already worked without `name` on the control and is unchanged. Consequently, **inside a `Field.Root` the field's `name` wins and the control's own `name` is ignored**; set it only when the control is used outside a `Field.Root`.
- 483a501: Re-export `AppShellRoutesPluginOptions` and `TypedRoutesOptions` from `@tailor-platform/app-shell/vite-plugin` so the subpath can be used as the canonical TypeScript entrypoint.
  
  Update the file-based routing docs and examples to consistently import the Vite plugin from the `@tailor-platform/app-shell/vite-plugin` subpath.

### Patch Changes

- ecc3f93: Show the DataTable first-page button even when the backend does not return a total count.
  
  This keeps cursor-based pagination usable for datasets that support going back to the first page but do not know the last page.
- 7639516: Add `page` as a catalogue category, so the bundled `app-shell-patterns` skill can carry screen-level guidance alongside its patterns.
  
  A page is the shape of a whole screen — the outer choice, made before picking patterns for the parts inside it. Where a pattern is one recipe ("how do I build this bit?"), a page compares the layouts a screen could take and says when each applies. The two are siblings rather than nested: a page cites the pattern entries that implement each variant instead of inlining them, so an implementation has exactly one home.
  
  This adds the machinery only — the generator category, the `PAGE.md` entry convention, and an "Available Pages" section in the skill ahead of "Available Patterns". No page entries are written yet, so the section currently carries the definition of the layer and no rows.
- 58de8b1: Fix `DataTable` to reset its internal scroll position to the top when pagination changes page or page size.
- 6bcbd51: Fix the bundled `app-shell-patterns` skill, whose form guidance contradicted the package. `components.md` described `Form` as "wired to react-hook-form" and `Field` as binding "to react-hook-form via `name`" — neither is true. `Form`/`Field`/`Fieldset` wrap Base UI and own accessibility wiring and visual state only; `react-hook-form` stopped being a runtime dependency in 1.4.0. Meanwhile every `form/*` reference implementation ignored `Form` entirely and hand-rolled `<form onSubmit>` + `new FormData(...)`, which skips validation and server-error routing — while the skill's own rules say to use AppShell components over raw HTML.
  
  The four `form/*` patterns now use `Form` with `onFormSubmit`, and document the model they implement: `onFormSubmit` collects values from registered `Field.Root`s rather than reading `FormData`, so **every** control — `Select`, `Combobox` and `Autocomplete` included — participates simply by being wrapped in a `Field.Root name="…"`. No `name` on the control, no `useState`, no merging in the submit handler.
  
  Documents two things that were previously undiscoverable: an object-valued dropdown submits as a JSON string unless `itemToStringValue` is supplied (items shaped `{ value, label }` use `value` automatically), and a page-header Save reaches a body form by matching `Form`'s `id` with a detached `<Button type="submit" form="…">`.
  
  Also corrects `docs/components/form.md`, which built its `Select` example from `Select.Trigger` / `Select.Popup` / `Select.Item`. That code could never have compiled: `Select` is the pre-assembled standalone component and its low-level sub-components live under `Select.Parts.*` by design, while `Select.Popup` has never existed at all — AppShell's is `Select.Content`.
- Updated dependencies [b624df2]
- Updated dependencies [387efec]
  - @tailor-platform/vite-plugin-app-shell@0.3.0

## 1.13.0

### Minor Changes

- 41ae0e3: Add `filter.operators` on DataTable columns to narrow which conditions the built-in filter UI exposes.
  
  ```tsx
  column({
    label: "Customer",
    filter: { field: "customer", type: "string", operators: ["contains", "eq"] },
  });
  ```
  
  `inferColumns()` now also accepts `filter: { operators: [...] }` so metadata-derived columns can use the same restriction.
- fdf7e6a: Bundle Noto Sans JP so `font-medium` is a real weight in Japanese text.
  
  Inter carries no CJK glyphs, so Japanese fell through to the system font. On Windows that is Yu Gothic UI, which ships only Light/Semilight/Regular/Semibold/Bold — no 500 — so CSS weight matching resolved `font-weight: 500` down to Regular and `font-medium`, the weight behind most labels, table cells and card titles, was indistinguishable from body copy. Current macOS was unaffected, since it ships Hiragino Sans W5. Bundling a variable font makes the weight scale hold on every platform instead of depending on what the OS installs.
  
  `@tailor-platform/app-shell/styles` now ships Noto Sans JP Variable (continuous 100–900 axis) alongside Inter, metric-harmonised against it so mixed Japanese/Latin strings read at one optical size and a line containing Japanese is exactly as tall as one without. No import change is needed.
  
  **This changes how Japanese text renders.** Japanese previously drew from the OS font (Hiragino Sans on macOS, Yu Gothic UI on Windows) and now draws from Noto Sans JP. Japanese runs measure about 6% narrower, which can relieve truncation and wrapping but not cause it; Latin is unaffected. Layouts pinned to the old Japanese metrics may need a look.
  
  It also adds roughly 4.8 MB of woff2 subsets to your build output even if your app renders no Japanese, and takes the stylesheet from about 98 KB to 200 KB uncompressed (15 KB to 45 KB gzipped). The faces are restricted to Japanese codepoint blocks, so users download only the subsets their content touches — nothing at all for an app with no Japanese, ~910 KB for a typical first Japanese screen — and weight costs nothing extra, since every weight shares one file.
  
  To opt out, or to use a brand font, set the new `--app-shell-font-sans` on `:root` after importing the styles:
  
  ```css
  @import "@tailor-platform/app-shell/styles";
  
  :root {
    --app-shell-font-sans: "Your Brand Sans", ui-sans-serif, system-ui, sans-serif;
  }
  ```
  
  Naming no Japanese family opts out of the download entirely, since each face carries a `unicode-range`. A replacement should be a variable font, or otherwise supply real 400/500/600/700 faces — the weight scale assumes all four exist.
  
  See [Typography and Fonts](https://github.com/tailor-platform/app-shell/blob/main/docs/concepts/styling-theming.md#typography-and-fonts).
- 891a253: Fix the published type declarations, which referenced types they never declared.
  
  `dist/app-shell.d.ts` shipped with nine errors inside our own package. Consumers who compile with `skipLibCheck: false` saw all nine attributed to `@tailor-platform/app-shell`, not to their own code. We never noticed because `packages/core/tsconfig.json` sets `skipLibCheck: true`, so neither `pnpm type-check` nor CI ever looked at the declarations we emit.
  
  Three defects, all now fixed at the source:
  
  - **`PositionProps` was referenced but never declared.** It is the type of the `position` prop on `Menu.Content` and `Tooltip.Content`, but it was tagged `@internal`, so the declaration rollup stripped it while keeping five references to it. It is now **exported from the package root**, which is the additive change that makes this release a minor: consumers can finally name the type they are required to pass.
  
    ```tsx
    import { Menu, type PositionProps } from "@tailor-platform/app-shell";
  
    const dropdown: PositionProps = { side: "bottom", align: "start", sideOffset: 8 };
    <Menu.Content position={dropdown} />;
    ```
  
  - **`Form` emitted a broken merged declaration** (TS2395). A `function` declaration carrying an expando `displayName` is emitted as a function/namespace merge, and the rollup duplicated the namespace — once exported, once local. `Form` is now a const with an explicit component type, following the same idiom already used by `Select`, `Combobox`, and `Autocomplete`. Its generic is unchanged, so `<Form<MyValues>>` still infers callback values.
  
  - **`Layout.Header` was emitted as a type instead of a value** (TS2709). `Layout.Header = Header` emitted `var Header: typeof import("./Layout").Header`, which the rollup rewrote to a bare `Header` — a namespace, not a type. `Layout` now uses the explicit `Object.assign` idiom, like `Grid`.
  
  The public runtime API is unchanged: the built bundle exports exactly the same 100 names as before, and `PositionProps` is a type-only export.
  
  A `check-dts` gate now runs in CI to keep this from returning. It builds, packs the tarball, installs it into a scratch project, and type-checks every entry point that publishes `types` with `skipLibCheck: false` — the same thing a consumer does. Entry points are read from `package.json`, so new ones are covered as soon as they are added.
- 7e1a1e3: Expand the re-exported React Router surface so an app never needs `react-router` as a direct
  dependency, and add `memory` routing to `AppShell` for tests.
  
  AppShell owns the router — it builds the route tree, constructs the router, and renders the
  `RouterProvider`. An app that also resolves its own copy of `react-router` ends up with two
  copies in the bundle and two unrelated router contexts: AppShell's navigation keeps working
  while the app's own `useNavigate` / `useLocation` / `<Link>` throw
  `may be used only in the context of a <Router> component`, with nothing for TypeScript to catch.
  Apps were reaching for a direct dependency because the re-exported surface was incomplete. This
  closes those gaps.
  
  **Newly available from `@tailor-platform/app-shell`:**
  
  - `useMatch`, `useResolvedPath` — route matching, for active states and relative paths
  - `useNavigation` — the in-flight navigation, for pending UI
  - `NavLink` — a link that knows when it is active
  - `useBlocker`, `useBeforeUnload` — guard navigation away from unsaved changes
  - Types: `Location`, `NavigateFunction`, `NavigateOptions`, `To`, `Params`, `PathMatch`,
    `LinkProps`, `NavLinkProps`, `Navigation`, `Blocker`, `BlockerFunction`
  
  **New `@tailor-platform/app-shell/testing` entry point**, so tests need no `react-router` either:
  
  - `AppShell` — the same shell, additionally accepting `memory` / `initialEntries` to mount at a
    fixed URL without touching `window.location`. For page and integration tests.
  - `TestRouter` — a minimal router context for unit-testing a single component that uses
    `useNavigate` or renders a `<Link>`, without booting the whole shell. Pass `path` when the
    component reads the route (`useParams`, `useMatch`), so the location matches something.
  
  ```tsx
  import { AppShell, TestRouter } from "@tailor-platform/app-shell/testing";
  
  render(
    <AppShell memory initialEntries={["/orders/A42"]} modules={modules}>
      <SidebarLayout />
    </AppShell>,
  );
  ```
  
  Memory routing is reachable only from `/testing`. The production `AppShell` pins it off, so it
  holds for JS callers and `any` spreads as well as typed ones.
  
  Router construction (`createBrowserRouter`, `RouterProvider`, `MemoryRouter`, `Routes`, `Route`)
  and the data-router APIs (`useLoaderData`, `useSubmit`, `useFetcher`, `useActionData`) remain
  deliberately unexported: AppShell owns the former and does not wire up the latter. If something
  you need is missing, ask for it rather than adding a direct `react-router` dependency.
- 719ba91: Add standalone `Textarea` component
  
  - New `Textarea` — a styled multi-line text control wrapping Base UI's field control rendered as a `<textarea>`. Integrates with `Field` and React Hook Form for label association, `aria-describedby`, `disabled`, and invalid/error state exactly like `Input`/`Checkbox` (no bespoke `error` prop), and works standalone outside a `Field.Root`. The invalid state is styled off both `data-invalid` (AppShell `Field.Root`) and `aria-invalid` (shadcn-style `FormControl`), so it fits either form stack.
  - Unlike `Input`, it has no fixed height: `rows` sets the visible line count, `min-h-16` is the floor, and `resize-y` lets the user drag it taller. Previously the only multi-line route was `<Field.Control render={<textarea />} />`, which inherited the single-line `h-9` and clipped the box to 36px.
  - `cols` and `wrap` are not accepted: the control is always `w-full`, so `cols` can never affect its width, and per the HTML spec every `wrap` value depends on `cols` being set. `className` is typed as `string` rather than Base UI's `string | ((state) => string | undefined)`, because it is merged through `cn()`, which silently drops a function.
  - Internal: `inputBaseClasses` now composes from a shared `controlBaseClasses` so `Input` and `Textarea` keep the same border/focus/placeholder treatment while owning their own height and padding. The emitted class list for `Input` and `Field.Control` is unchanged apart from ordering.

### Patch Changes

- 7b08250: Fix sessions hanging permanently after the server rejects the grant, by raising `@tailor-platform/auth-public-client` to `^0.6.1`. The new floor also picks up 0.6.1's callback-URL cleanup: a failed OAuth callback no longer leaves `?code=` / `?error=` in the URL, and cleanup on every outcome preserves unrelated query parameters, the hash, and the router's history state.
  
  When a refresh token expired or was revoked, the auth client kept `isAuthenticated` true and reattached the dead token to every request, so apps sat in a permanent `{"errors":[{"message":"unauthorized","type":"Gateway"}]}` loop that only a manual IndexedDB clear recovered from. Any token-endpoint rejection now ends the session (`use_dpop_nonce` excepted), emitting `logout` and `auth_state_changed`. `AuthProvider` responds as it already does for a signed-out user: `guardComponent` renders, and with `autoLogin` the app redirects to sign-in. A timeout, a network failure, and a plain 5xx still leave the session intact. Note that the boundary is the response shape rather than the underlying cause: any 4xx carrying an `error` code ends the session, so a token endpoint that reports overload as `400 {"error":"server_error"}` will sign users out.
  
  One behaviour change worth checking even though this is a patch: `fetch` and `getAuthHeaders` no longer throw `Error("No valid access token")` when a refresh is rejected — they throw the underlying error. If your app detects dead sessions by matching that message, it has stopped detecting them; listen for `logout` / `auth_state_changed` instead, which fire on exactly that condition. Grepping the installed package for the string will not tell you whether you are affected, because the throw still exists for the genuinely-no-token case — check your own error handling.
- 17a03fe: Fix `autoLogin` being permanently disabled after a failed OAuth callback.
  
  `@tailor-platform/auth-public-client` cleans the callback parameters out of the URL only when the code exchange succeeds; every failure path leaves `?code=` or `?error=` in the query string (tailor-platform/auth-public-client#139). `AuthProvider` decided whether a callback was in progress by reading that URL, so after any failed callback it treated the page as a live callback forever: auto-login never fired again, the app sat on `guardComponent`, and reloading only replayed the same failing callback.
  
  Auto-login now decides from the callback's status rather than the URL — which is what the check meant all along: "is an exchange in flight", not "has this page ever been a callback". The URL is still the authority when no callback has been claimed at all, where redirecting away from unconsumed parameters would be unsafe.
  
  It will not loop, either. A recoverable failure is retried once per tab; beyond that, and for any refusal the authorization server issues explicitly, AppShell stops rather than redirecting the user back for the same answer. The outcome is classified from the resulting auth state rather than from whether the callback threw, because two failure paths — a server `error` and a state mismatch — return normally after recording the error.
  
  That makes `guardComponent` where a failed sign-in becomes visible: a guard that only renders a spinner will spin indefinitely, so render `useAuth().error` and offer a retry. See the authentication guide.
  
  The stale parameters themselves remain in the URL after a failure until the cleanup is fixed upstream (tailor-platform/auth-public-client#139) — app-shell no longer misbehaves because of them, but deliberately does not reimplement the library's URL cleanup.

## 1.12.0

### Minor Changes

- 6171c84: Add a `render` escape hatch to `DescriptionCard` fields, so custom rendering no longer requires a new built-in field type.

  ```tsx
  <DescriptionCard
    data={orderData}
    title="Order"
    fields={[
      { key: "orderNumber", label: "Order Number" }, // default text
      { key: "status", label: "Status", type: "badge" }, // preset
      {
        key: "deliveryBreakdown",
        label: "Delivery",
        render: (data) => <PieChart data={data.deliveryBreakdown} />,
      },
    ]}
  />
  ```

  `render` receives the whole `data` object — the same shape as `render` on DataTable's `Column`, which takes the whole row. Destructure the keys you need, and a field can be derived from several at once:

  ```tsx
  {
    key: "total",
    label: "Balance Due",
    render: ({ total, amountPaid, currency }) => (
      <Money amount={total - amountPaid} currency={currency} />
    ),
  }
  ```

  Semantics match DataTable's `render`: it always wins over `type`, and its return value replaces the built-in output entirely (so `meta` — copy button, truncation, badge maps, the `–` placeholder — is not applied). `key` is still required; it identifies the field and is what `emptyBehavior` tests, but it is not resolved into a value for `render`. A custom renderer still runs when the value at `key` is empty; `emptyBehavior: "hide"` is checked first.

  `DescriptionCard` is now generic over the shape of `data`, inferred from the `data` prop, so everything `render` reaches for keeps its declared type. This is backward compatible — `DescriptionCardProps` defaults to `Record<string, unknown>`. To declare a fields array separately, parameterise it so `render` callbacks stay typed:

  ```tsx
  const fields: DescriptionCardProps<Order>["fields"] = [...];
  ```

- 08c29d6: Add expandable detail rows to `DataTable`. Pass `rowExpansion` to `useDataTable` and each row gets a chevron column (auto-pinned to the left edge, after the selection column) that reveals a full-width detail panel beneath the row — nothing new to compose in JSX.

  ```tsx
  const table = useDataTable<Order>({
    columns,
    data,
    control,
    rowExpansion: {
      render: (row) => <OrderLineItems orderId={row.id} />,
      canExpand: (row) => row.lineItemCount > 0,
      getLabel: (row) => row.orderNumber, // → "Expand row INV-1001"
    },
  });
  ```

  Rows must have a string or number `id` (the same constraint as row selection); rows without one render no chevron. Several rows can be open at once, and expansion survives page changes — `collapseAllRows()` resets it. Pass `expandedIds` + `onChange` inside `rowExpansion` to control expansion yourself; the type requires them together, so a half-configured controlled table is a compile error rather than inert chevrons.

  Also fixes `onSelectionChange` firing twice per toggle under React StrictMode. It was dispatched from inside a state updater, which StrictMode intentionally double-invokes to surface impurity, so handlers doing real work (fetches, analytics, history entries) ran twice in development. It is now dispatched from the event handler and fires exactly once. No signature change; if you added your own de-duplication to work around this, it is no longer needed.

- b5289fc: Re-export react-router's `Navigate`, so apps no longer need `react-router` as a direct dependency for declarative redirects.

  ```tsx
  import { Navigate } from "@tailor-platform/app-shell";

  if (!allowed) return <Navigate to="/dashboard" replace />;
  ```

  See [Declarative Redirects](https://github.com/tailor-platform/app-shell/blob/main/docs/concepts/routing-navigation.md#declarative-redirects) for when to prefer the route-level `redirectTo()` guard instead.

- fd2f4bc: Refactor `DateField` / `DatePicker` to follow the same composition model as `Field`, `Select`, `Combobox`, and `Autocomplete`.

  The date controls are now **control-first**: field chrome moved out of the control props and into `Field.Root` composition. They also interoperate correctly with `Form` / `Field.Root` label wiring, `onFormSubmit` value collection, and submit-time validation for required and out-of-range default values.

  Breaking changes:

  - `label`, `description`, and `errorMessage` were removed from `DateField` / `DatePicker`; compose them with `Field.Root`, `Field.Label`, `Field.Description`, and `Field.Error` instead.
  - `hideTimeZone` was removed; it was previously accepted by the prop types but had no effect.

  `isInvalid` still remains a top-level prop for externally-controlled invalid styling, and the semantic date props (`isRequired`, `isDisabled`, `isReadOnly`, `minValue`, `maxValue`, `isDateUnavailable`) remain top-level and aligned with `Calendar`.

  Before:

  ```tsx
  <DatePicker
    label="Delivery date"
    description="When should we ship your order?"
    minValue={today(getLocalTimeZone())}
    errorMessage={error}
    isInvalid={!!error}
  />
  ```

  After:

  ```tsx
  <Field.Root invalid={!!error}>
    <Field.Label>Delivery date</Field.Label>
    <DatePicker
      aria-label="Delivery date"
      minValue={today(getLocalTimeZone())}
    />
    <Field.Description>When should we ship your order?</Field.Description>
    <Field.Error match={!!error}>{error}</Field.Error>
  </Field.Root>
  ```

  Standalone usage still works with accessible naming:

  ```tsx
  <DateField aria-label="Invoice date" />
  ```

- fa587b2: Bridge `--alert-*` tokens into Tailwind's theme as `--color-alert-*`

  The `--alert-*` design tokens (`neutral` / `success` / `warning` / `error` / `info` × `background` / `foreground` / `foreground-muted` / `border`) are now exposed through `@theme inline`, matching how `--status-*` is already bridged.

  Application code can now use ordinary color utilities for callouts, banners, and status-highlighted rows:

  ```tsx
  // Before — arbitrary values, no autocomplete, silent failure on a typo
  <div className="bg-[color:var(--alert-info-background)] text-[color:var(--alert-info-foreground)]" />

  // After
  <div className="bg-alert-info-background text-alert-info-foreground" />
  ```

  This is purely additive — existing arbitrary-value usage keeps working, and the generated CSS is unchanged.

- 1a768e1: Add `DateRangePicker` and `RangeCalendar` components with a `{ start, end }` range value (exported as `DateRange`). Selection follows the react-aria model: the first calendar pick anchors the range and keeps the popover open, the highlight live-extends to the hovered/focused day, and the second pick completes it — picking backwards swaps the endpoints, while a range typed in reverse is flagged invalid instead of swapped.

  Like `DateField` / `DatePicker`, they are standalone composite controls that also compose inside `Field.Root` (label / description / error / form validation). A single combined proxy input is registered as the one Field control (empty until both ends are complete, so `isRequired` blocks a partial range); `name` gives that combined input a name for native POST (`start/end`, with a wrapping `Field.Root` name taking precedence), while `startName` / `endName` emit two plain hidden inputs for classic form POST.

  ```tsx
  import {
    DateRangePicker,
    Field,
    type DateRange,
  } from "@tailor-platform/app-shell";

  const [range, setRange] = useState<DateRange | null>(null);

  // standalone
  <DateRangePicker
    aria-label="Billing period"
    value={range}
    onChange={setRange}
  />;

  // composed
  <Field.Root name="period">
    <Field.Label>Billing period</Field.Label>
    <DateRangePicker />
    <Field.Error match="customError" />
  </Field.Root>;
  ```

### Patch Changes

- 8b72b55: Document how to remove the `@theme` bridge workaround, which silently breaks dark mode on 1.7+.

  Apps that pasted the `@theme inline` block, `@custom-variant dark (&:is(.dark *))`, and a copy of the palette into their entry CSS (the workaround while `styles` shipped without the bridge, 1.5.0–1.6.1) keep those definitions winning over AppShell's own palette, because the default palette is imported inside `layer(theme.defaults)` and consumer CSS is unlayered. The build succeeds with no warning, but surfaces added since the copy render light-mode colours in dark mode.

  Adds `docs/migrations.md`, a curated list of breaking changes and the steps each one requires, newest first — separate from the changelog so upgraders and AI agents have one narrow place to look. The first entry covers detecting and removing this workaround, including the requirement to be on 1.7.0 or later first, since the workaround is load-bearing before that.

  That page now ships with the package. The published tarball contains only `dist/**` and `skills/**` — no `docs/`, no `CHANGELOG.md` — so a consumer app previously had no migration record available locally at all. `docs/migrations.md` is generated into the bundled `app-shell-patterns` skill as `references/migrations.md` (with relative links rewritten to repo URLs), and the skill now names upgrades and post-version-bump styling breakage among its triggers, so coding agents reach it from `node_modules`. `packages/core/README.md` links it for the human path, since the README is the only human-readable file npm publishes.

  `docs/concepts/styling-theming.md` and the bundled `app-shell-patterns` skill now document `:root` / `:root.dark` as the override form to use. A bare `.dark` override silently loses against the branded palettes (`cream`, `bloom`), which are imported unlayered and define their dark values on `:root.dark`.

- 2a3f5e6: Polish the built-in sidebar search entry so it looks more like a compact text field.

  The search affordance now shows the platform-specific keyboard shortcut (`⌘K` on Apple platforms, `Ctrl+K` elsewhere) and uses subtler spacing and typography.

- 45218cc: Fix the bundled `app-shell-patterns` skill, whose `design-system.md` documented a token system that does not exist in the package. Agents read it as canonical and emitted classes like `bg-surface-1`, `text-fg-default`, and `bg-danger`, which produce no CSS at all — a silent failure with no error or warning.

  Tokens, dark mode (`.dark` on `<html>`), elevation, z-index, and the `styles` import now match the shipped CSS, and the fabricated spacing, typography, motion, and icon scales are gone in favour of stock Tailwind. Also drops references to `Icon` and `Stat`, which aren't exported, and to a `Sheet` `contentClassName` prop that doesn't exist.

  Documentation only — no runtime or CSS changes.

## 1.11.0

### Minor Changes

- af7bd0f: Make `Sheet` omit its backdrop automatically when `modal={false}` so non-modal sheets no longer dim or block the page.

  ```tsx
  <Sheet.Root modal={false}>
    <Sheet.Content>...</Sheet.Content>
  </Sheet.Root>
  ```

### Patch Changes

- 8cdb5cd: DataTable filter and column UI fixes:

  - **Filter placement & style**: `DataTable.Filters` now renders the **Add filter** trigger on the **left** by default (was right-aligned), with active chips flowing to its right, and the trigger is **icon-only by default** (the label is kept as an `aria-label`). Pass `addIconOnly={false}` to show the "Add filter" text label. The add-filter popover now anchors to the left edge of the trigger.
  - **Pinned columns**: closed a sub-pixel gap between adjacent frozen columns where scrolling rows could bleed through — column offsets are now measured with fractional widths so pinned columns sit flush.
  - **Column settings popup**: added a search box at the top that filters the **Scrollable** column list by name, and that list now scrolls within a height cap while the **Fixed left** / **Fixed right** zones and the Show/Hide-all footer stay pinned and always fully visible — so the popup stays within the viewport even with many columns. Drag-to-reorder and drag-between-zones keep working while searching. The popup width is capped so long column names truncate.
  - **Add-filter panel**: the field picker now has a **search box** to quickly find a field, and the field column hugs the field-name width (up to a cap) so names aren't needlessly truncated while the value editor keeps its width.
  - **Truncated names**: long field/column names in the add-filter and column-settings pickers carry a native `title` so the full text shows on hover.

- 492c2bb: Upgrade AppShell to React Router v8 and raise the minimum supported `react` / `react-dom` version to `19.2.7`.
- 09fcaa8: Update the internal Base UI dependency to v1.6.0.

## 1.10.1

### Patch Changes

- adf2119: Fix `DataTable` empty/error-state message not being vertically centered — it now
  centers in the reserved area instead of sitting near the top. The message was
  positioned with `position: sticky`, whose offset only applies while scrolling,
  so in the common (non-scrolling) case it stayed at the top of the cell; it now
  uses `vertical-align: middle`.
- f45aa47: Raise the bundled `react-router` dependency to the latest v7 release.

  This picks up the current v7 security and hardening fixes while avoiding the breaking changes in React Router v8.

## 1.10.0

### Minor Changes

- 73d0c0a: Add a built-in error state to `Combobox.Async`, `Autocomplete.Async`, and `Select.Async`

  When an async fetcher throws or rejects, the components now render an inline error state in the popover — a "Couldn't load results." message plus a **Retry** button that re-runs the last fetch — instead of silently falling back to the misleading "No results." empty state. This makes failed fetches distinguishable from genuinely-empty results without any consumer code.

  The debounce/abort lifecycle is handled centrally: aborted/superseded requests are ignored, and outages are de-duped so typing during an outage doesn't stack repeated announcements.

  Three new props on each `.Async` component:

  | Prop           | Type                       | Default                    | Description                                                        |
  | -------------- | -------------------------- | -------------------------- | ------------------------------------------------------------------ |
  | `errorText`    | `string`                   | `"Couldn't load results."` | Message shown in the popover when the fetcher fails                |
  | `retryText`    | `string`                   | `"Retry"`                  | Label for the retry button                                         |
  | `onFetchError` | `(error: unknown) => void` | -                          | Called once per outage when a fetch fails (logging/error tracking) |

  The `Combobox.useAsync` / `Autocomplete.useAsync` / `Select.useAsync` hooks now also expose `error` and a `retry()` function and accept an `onFetchError` option, for consumers building custom compositions with `Parts`.

- 16c1046: Add a built-in `/__appinfo` page to `AppShell` for exposing app metadata and the current AppShell version.

  ```tsx
  <AppShell
    title="My App"
    appInfo={{
      metadata: [
        { label: "Environment", value: "staging" },
        { label: "Release", value: "2026.07.16" },
      ],
    }}
  />
  ```

  The page stays out of AppShell's built-in auto-generated sidebar navigation, appears in the Command Palette as a page entry, and includes a copy button for the rendered app information.

- 35ab98a: DataTable: sticky/pinned columns and user column settings

  - **Pinned columns** — add `pin: "left" | "right"` to a `Column` to freeze it during horizontal scroll (sticky offsets are measured from the rendered layout; `width` is optional but recommended for stable sizing). The selection column auto-pins left and the row-actions column auto-pins right, with a subtle freeze shadow at the frozen edge once content scrolls under it.
  - **Column settings** — pass `columnSettings` to `DataTable.Toolbar` to render a built-in "Columns" control (top-right) that lets users show/hide columns, reorder them (drag), and change pinning by dragging a column between the Fixed left / Scrollable / Fixed right zones.
  - **Persisted column layout** — pass a stable `tableId` to `useDataTable` to persist each user's column visibility, order, and pinning to `localStorage` (per-user preference; not stored in the URL). Omit for in-memory-only layout.
  - `Table.Root` now accepts an optional `containerRef` for its scroll container.

- b32f003: Redesign `DataTable.Filters` for a faster, more direct filtering experience.

  - **Add-filter panel**: replaces the old popover + nested selects with a single popover laid out in up to three columns — **field ▸ condition ▸ value**. The condition column appears for fields with more than one operator; single-operator fields (enum, uuid) go straight to the value. Values are drafted and committed with an **Apply**/**Update** button, and the panel stays open so several filters can be added in a row. A per-field **Clear** and a sticky **Clear all filters** are built in.
  - **Segmented filter chips**: each active filter renders as `field │ operator │ value │ ✕`. The operator segment opens a searchable dropdown to switch the condition; the value segment opens the type-specific editor. Long values are truncated.
  - **Date & time use app-shell's own components**: single date → inline `Calendar`; single datetime → inline calendar + a "Choose time" picker; `date`/`datetime` **between** → one inline calendar with **From / To** tabs; `time` → native time input. (Swaps to the dedicated date-range / datetime pickers 1:1 once those land.)
  - Friendlier operator labels (`is`, `is not`, `is between`, `is any of`, …), multi-select enum values summarized as "N items" (localized), an inline error for reversed `between` ranges, and a consistent primary-colored checkbox across every filter surface.
  - **New `slot` prop** on `DataTable.Filters` (`"all"` | `"chips"` | `"add"`) to render the chips and the **Add filter** trigger separately for custom toolbar layouts (e.g. trigger in a header row, chips on the row below).

- 19bc874: Add `header` to DataTable columns so consumers can fully customize header UI while keeping the built-in header behavior when `header` is omitted.

  ```tsx
  column({
    label: "Amount",
    sort: { field: "amount", type: "number" },
    header: (ctx) =>
      ctx.sortable ? (
        <button type="button" onClick={ctx.activateSort}>
          {ctx.label}{" "}
          {ctx.sortDirection === "Asc"
            ? "▲"
            : ctx.sortDirection === "Desc"
            ? "▼"
            : null}
        </button>
      ) : (
        ctx.label
      ),
  });
  ```

  `header` is a typed render function. Non-sortable columns receive `{ label, sortable: false }`; sortable columns also receive `sortDirection` and `activateSort()`. Custom headers own their click surface and sort indicator, while the default header keeps the built-in sort button and hit area.

- 7832718: Add standalone `Checkbox` component

  - New `Checkbox` — a styled boolean control wrapping Base UI's checkbox. Supports controlled (`checked`) and uncontrolled (`defaultChecked`) use, an `indeterminate` state, and an optional inline `label`. Integrates with `Field` and React Hook Form for label association, `disabled`, and invalid/error state exactly like `Input`/`Select` (no bespoke `error` prop) — drive it via `Controller` with `onCheckedChange`/`inputRef`. The invalid state is styled off both `data-invalid` (AppShell `Field.Root`) and `aria-invalid` (shadcn-style `FormControl`), so it fits either form stack.
  - DataTable now uses `Checkbox` internally for row selection, the header select-all (indeterminate), the enum and case-sensitive filter controls, and the column-settings visibility toggles — replacing the previously hand-rolled, slightly inconsistent checkbox styling with one shared control.

### Patch Changes

- 7a9e958: Fix DataTable row-selection highlight. Selecting a row now tints the **whole** row, not just the pinned selection/actions cells. The row sets `data-state="selected"` (which `Table.Row` keys its selected background off of) in addition to the existing `aria-selected`; previously only the pinned cells — which carry their own `group-aria-selected:bg-muted` — were highlighted.

## 1.9.0

### Minor Changes

- 423ae75: Add an `xs` (16px) size to `Avatar`

  `Avatar.Root` now accepts `size="xs"` for a 16px circle, extending the existing `sm` / `default` / `lg` scale:

  | `size`    | circle |
  | --------- | ------ |
  | `xs`      | 16px   |
  | `sm`      | 24px   |
  | `default` | 28px   |
  | `lg`      | 40px   |

  `xs` is intended for compact/inline contexts and single-glyph or icon content; two-letter initials will be cramped at this size. Purely additive — the default size is unchanged.

- 6f767f5: Add QuickBooks-style keyboard shortcuts to `DateField` / `DatePicker`

  When any date segment is focused, the field now supports whole-date navigation (all case-insensitive):

  - `t` — today
  - `m` / `h` — first / last day of the entered month (or the current month when no date is entered)
  - `y` / `r` — first / last day of the entered year
  - `w` / `k` — first / last day of the week (locale-aware week start)
  - `-` — previous day; `=` / `+` — next day. Both step across month **and** year boundaries (e.g. 1 Jan − 1 day → 31 Dec of the prior year). `+` works whether or not Shift is held.
  - `/` — commit the current segment as-is and advance to the next (e.g. typing `1` then `/` means "January", not the start of `1x`)
  - `Alt+↓` — open the calendar popover (`DatePicker` only)

  A 1–2 digit year is also expanded to the 2000s on blur (`26` → `2026`).

  Both `DateField` and `DatePicker` now accept an optional `firstDayOfWeek` prop to override the locale's week start for the `w`/`k` shortcuts (previously `DatePicker`-only).

  The shortcuts also work **while the calendar popover is open** — there they move the highlighted day (like the arrow keys), and `Enter` confirms. Targets are clamped to `minValue`/`maxValue` in both the field and the calendar, so a shortcut can't jump to an out-of-range date; unavailable days can be highlighted but not confirmed.

- 0817cf1: AppShell now bundles and injects a small default favicon set instead of a single 32×32 icon. When no `favicon` prop is passed (and the host page declares no `<link rel="icon">`), AppShell renders 16×16 and 32×32 PNG tab icons plus a 180×180 Apple touch icon — all embedded as data URIs, so no asset-copy step is needed. The Apple touch icon covers "Add to Home Screen" on both iOS and Android; the legacy `.ico` and PWA `android-chrome-*` icons are intentionally omitted to keep the bundle small (this is not a PWA).

  Behavior for consumers is unchanged: passing `favicon` still replaces the whole set with your single href, and an existing host-page favicon is still respected.

- 2497a2d: Add `useOpenCommandPalette()` for opening the built-in command palette from application code.

  ```tsx
  const openCommandPalette = useOpenCommandPalette();

  openCommandPalette();
  openCommandPalette({ search: "PO: alice" });
  ```

- 57a3870: Add composable `Timeline` primitives for building time-based layouts, including axis guides/levels, row backgrounds, intervals, and dependency links.

  - `Timeline.Root` defines the shared start/end range.
  - `Timeline.Viewport` renders the axis, decorations, scrolling area, and link layer.
  - `Timeline.Row` defines one timeline lane and owns row height/background.
  - `Timeline.Interval` positions content across a time range.
  - `Timeline.Link` draws dependency lines between timeline items.

  ```tsx
  import { Timeline } from "@tailor-platform/app-shell";

  <Timeline.Root start={0} end={100}>
    <Timeline.Viewport
      axis={{
        guides: [{ at: 0 }, { at: 50 }, { at: 100 }],
        levels: [
          {
            kind: "spans",
            items: [
              { start: 0, end: 50, label: "Phase 1" },
              { start: 50, end: 100, label: "Phase 2" },
            ],
          },
        ],
      }}
    >
      <Timeline.Row height={40}>
        <Timeline.Interval start={10} end={35}>
          <div className="h-full rounded-md bg-primary" />
        </Timeline.Interval>
      </Timeline.Row>
    </Timeline.Viewport>
  </Timeline.Root>;
  ```

  `Tooltip.Content` also now accepts `noArrow` for popover-like timeline labels and custom overlays.

### Patch Changes

- ca1c8c7: Raise the `@tailor-platform/auth-public-client` dependency floor from `^0.5.0` to `^0.5.1` so fresh installs cannot resolve the broken `0.5.0` release.
- 6e61cc2: Fix `DateField` / `DatePicker` not validating typed input against `minValue`, `maxValue`, or `isDateUnavailable`. A date entered by typing (or via a keyboard shortcut) that fell outside the allowed range was silently accepted. It's now flagged invalid (`aria-invalid` + a built-in message) while the value still flows through `onChange` — matching how the calendar already behaves and the react-aria validation contract.

  - Keyboard shortcuts (`t`, `m`, `y`, …) no longer clamp their target to the boundary; like typing, an out-of-range result is surfaced as invalid instead of being silently coerced.
  - `isDateUnavailable` now also drives field validation (e.g. weekends or specific blackout dates typed into the field are flagged), not just calendar selection.
  - Consumer `errorMessage` still takes precedence over the built-in messages.

## 1.8.0

### Minor Changes

- a4f735c: Add DateField, DatePicker, and Calendar components (@internationalized/date + Base UI implementation)

  Introduces three accessible date-input components, implemented on `@internationalized/date` (value layer) and Base UI (`Popover`) with hand-rolled segmented-input and calendar-grid behaviour:

  - `DateField` — segmented date/time input with label, description, and error message
  - `DatePicker` — date field with a popover calendar
  - `Calendar` — standalone calendar grid

  All three accept `LocalizedString` labels/descriptions and resolve locale + timezone from the AppShell context. The `@internationalized/date` value types (`CalendarDate`, `CalendarDateTime`, `ZonedDateTime`, …) and helpers (`parseDate`, `getLocalTimeZone`, …) are re-exported from `@tailor-platform/app-shell`.

  New AppShell context hooks:

  - `useResolvedLocale()` — full BCP-47 locale (e.g. `"en-GB"`) plus the language code
  - `useTimeZone()` — returns a `TimeZone` object with `.value` (IANA string), `.today()`, and `.now()` bound to the configured timezone

  AppShell now accepts an optional `timeZone` prop.

  > This is the **`@internationalized/date` + Base UI** variant — the lighter foundation tracked in the design proposal (§9). Net-new dependency is just `@internationalized/date` (~11 KB gz); Base UI is already in the bundle. Public API and accessibility contract are identical to the react-aria variant.
  >
  > **Known limitation:** the segmented input is built from `role="spinbutton"` elements that aren't `contentEditable`, so on-screen-keyboard typing on touch devices is limited — the calendar popover is the touch-friendly path (desktop keyboard entry works fully). The APG behaviour is unit-tested but not yet screen-reader-audited.

- ef5c788: DataTable now scrolls internally: add `fill` prop to `Layout` to pin page chrome and scroll only the table rows.

  ```tsx
  <Layout fill>
    <Layout.Header title="Products" />
    <Layout.Column>
      <DataTable.Root value={table}>
        <DataTable.Toolbar>…</DataTable.Toolbar>
        <DataTable.Table />
        <DataTable.Footer>
          <DataTable.Pagination />
        </DataTable.Footer>
      </DataTable.Root>
    </Layout.Column>
  </Layout>
  ```

  With `fill`, the page title, table toolbar, column header row (sticky), and footer stay visible at all heights — only the rows region scrolls vertically. Without `fill`, pages grow and scroll as before. Tables short enough to fit render without a scrollbar or layout shift.

  **Behavior change:** the AppShell layout is now viewport-bounded (`h-svh` instead of `min-h-svh`), so page content scrolls inside the content area rather than on the document. Code relying on `window`/document scroll position should target the content area instead.

  Also fixes the empty/error state reserving `pageSize`-worth of height — it is now capped at 5 rows, so large page sizes no longer produce a huge blank region below "No data".

- ef5c788: Add `useAppShellScrollContainer()` — a supported handle to the content scroll container

  Now that the shell is viewport-bounded (`h-svh`) and page content scrolls inside the content area rather than on the document, consumers that previously relied on `window`/document scroll need a stable way to reach the element that actually scrolls.

  `useAppShellScrollContainer()` returns a ref to that element:

  ```tsx
  const scrollRef = useAppShellScrollContainer();
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () =>
      setProgress(el.scrollTop / (el.scrollHeight - el.clientHeight));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [scrollRef]);
  ```

  Use it wherever you would previously have reached for `window.scrollY`, a `window` `scroll` listener, `window.scrollTo(...)`, or an `IntersectionObserver` with the default viewport root.

  - On a `<Layout fill>` page the element does not scroll (its children manage their own scrolling).
  - Outside a `SidebarLayout` the ref's `current` is always `null`.
  - The container also carries a `data-appshell-scroll-container` attribute for non-React access (CSS, tests, `document.querySelector`).

- aa9306a: Add a `header` slot to `SidebarLayout` and a `SidebarLayout.DefaultHeader` building block

  `SidebarLayout` now accepts a full-region `header?: ReactNode` prop, mirroring the existing `sidebar` slot. It defaults to the built-in header (`SidebarLayout.DefaultHeader`), so existing usage is unchanged.

  To extend the built-in header (e.g. add a notification bell or user menu) without reconstructing the trigger and breadcrumb, use `SidebarLayout.DefaultHeader` with its `actions` slot:

  ```tsx
  <SidebarLayout
    header={
      <SidebarLayout.DefaultHeader
        actions={[
          <NotificationBell key="bell" />,
          <AppearanceSwitcher key="appearance" />,
        ]}
      />
    }
  />
  ```

  - `DefaultHeader`'s `actions` prop (single node or array) controls the entire right-hand cluster, laid out in a horizontal, vertically-centered row.
  - `actions` **defaults to `[<AppearanceSwitcher />]`**, and **passing `actions` replaces the whole cluster including the switcher** — include `<AppearanceSwitcher />` explicitly to keep it. This keeps the API a single slot instead of accumulating one-off props.
  - `DefaultHeader` is available as `SidebarLayout.DefaultHeader` and as a top-level `DefaultHeader` export.
  - `DefaultSidebar` is now also exposed as `SidebarLayout.DefaultSidebar` for symmetry; the top-level `DefaultSidebar` export is retained for backwards compatibility.

  This provides an official, composable extension point for the top bar, replacing fragile consumer workarounds that queried the header DOM and injected a React portal.

- 078130e: Add a `size` prop to `Tabs` and make `capsule` icon-only tabs square

  `Tabs.Root` now accepts `size?: "xs" | "sm" | "default" | "lg"` (default `"default"`), mirroring `Button`'s height tiers. It sets a **minimum** height on the `capsule` variant — taller content still grows — so a capsule track sits flush next to a `Button`:

  | `size`    | capsule track | matches Button |
  | --------- | ------------- | -------------- |
  | `xs`      | 28px          | `size="xs"`    |
  | `sm`      | 32px          | `size="sm"`    |
  | `default` | 36px          | default        |
  | `lg`      | 40px          | `size="lg"`    |

  Two `capsule` fixes from the same change:

  - The list no longer hard-locks to `h-10` (40px); its height derives from the tab size floor.
  - A tab whose only child is an icon now renders **square** (`min-width` follows `min-height`), instead of the previous wider-than-tall, shrunken look — ideal for icon-only view toggles.

  The default `capsule` height moves from 40px to 36px to align with `Button`'s default height. `size` only affects the `capsule` variant; `line` and `default` are unchanged.

### Patch Changes

- eeb10ab: Remove the `stream` option from `useAIChat()` and `AIGatewayChatRequest`.

  AppShell now selects the appropriate transport (streaming vs JSON) automatically based on the model. Passing `stream` is no longer needed.

## 1.7.0

### Minor Changes

- 7f33506: Allow the standalone `Select`, `Combobox`, and `Autocomplete` (including their `.Async` variants) to receive an accessible name via `aria-label`, `aria-labelledby`, and `id`. Previously these props were silently dropped, leaving the combobox with only its current value as an accessible name — a WCAG 4.1.2 issue for filters and toolbars used outside a `Form`. The props are now forwarded to the underlying trigger/input.

  ```tsx
  // Announced as "Direction filter, combobox" instead of just its value
  <Select
    items={items}
    value={value}
    onValueChange={setValue}
    aria-label="Direction filter"
  />

  // Or point at a visible label
  <span id="dir-label">From</span>
  <Combobox items={items} aria-labelledby="dir-label" />
  ```

### Patch Changes

- ff30974: Fix `@tailor-platform/app-shell/styles` so consumer Tailwind utilities like `bg-card`, `border-border`, and `text-muted-foreground` resolve again without requiring `theme.css`.

  `theme.css` remains a no-op compatibility shim, while `styles` now restores the Tailwind theme bridge and keeps the precompiled AppShell component CSS importable from a single entrypoint.

## 1.6.1

### Patch Changes

- 147aacf: Fix Vitest and other Node-evaluated test setups that import `@tailor-platform/app-shell` by keeping the package's JS entry free of CSS imports.

  `@tailor-platform/app-shell/styles` continues to ship the default AppShell styles and bundled Inter font assets. Applications should import that stylesheet explicitly, as shown in the docs and examples.

## 1.6.0

### Minor Changes

- 820b75b: Add `DocumentProgressCard` — a generic, presentational card for a document's lifecycle/fulfilment state: an optional headline percentage, a stacked progress bar, and a status legend driven by arbitrary `segments`. It's domain-agnostic, so it stretches to any status breakdown (shipped / cancelled / pending, PO received / returned / yet-to-receive, etc.).

  ```tsx
  import { DocumentProgressCard } from "@tailor-platform/app-shell";

  <DocumentProgressCard
    title="Shipment status"
    percent={60}
    segments={[
      { label: "Shipped", value: 30, color: "green" },
      { label: "Returned", value: 3, color: "red" },
      { label: "Pending", value: 17, color: "neutral" },
    ]}
  />;
  ```

  Each segment is `{ label, value, color }`. Pass an explicit `percent`, an optional `total` (leave a value larger than the segment sum to render an unfilled track remainder), and an optional `legend` override for when the legend should differ from the bar (e.g. overlapping buckets). Percentage and any domain-specific breakdown are derived in the consumer — see the docs for a purchase-order fulfilment recipe.

- d1cac39: Add `Grid` — a generic, presentational CSS-Grid layout primitive for arranging arbitrary children into equal or custom-width columns, with responsive reflow, gap control, auto-fit, and optional `Grid.Item` spanning. Complements `Layout` (page scaffold) by handling content-level grids.

  ```tsx
  import { Grid } from "@tailor-platform/app-shell";

  // Responsive KPI grid: 1 → 2 → 4 columns
  <Grid columns={{ initial: 1, sm: 2, lg: 4 }} gap={4}>
    <Card.Root>…</Card.Root>
  </Grid>

  // Auto-fitting gallery — no breakpoints needed
  <Grid minChildWidth={240} gap={6}>{items}</Grid>

  // Custom column widths + spanning
  <Grid columns="280px 1fr" gap={6}>
    <Grid.Item colSpan={2}>Wide</Grid.Item>
  </Grid>
  ```

  Props: `columns`, `rows`, `gap`/`gapX`/`gapY` (defaults to `3` / 12px), `minChildWidth`, `flow`, `align`, `justify`. `Grid.Item` supports `colSpan`, `rowSpan`, `colStart`, `colEnd` — all responsive.

- 2beb757: Add `align?: "left" | "center" | "right"` to `Table.Head` and `Table.Cell` so raw table primitives can align numeric and status columns without relying on consumer Tailwind utility overrides.

  ```tsx
  <Table.Head align="right">Amount</Table.Head>
  <Table.Cell align="right">123</Table.Cell>

  <Table.Head align="center">Status</Table.Head>
  <Table.Cell align="center">Active</Table.Cell>
  ```

- 116d2cc: Add a low-level AI Gateway client and a simple text-only chat hook for AppShell.

  ```tsx
  import { createAIGatewayClient, useAIChat } from "@tailor-platform/app-shell";

  const aiClient = createAIGatewayClient({ gatewayUri, authClient });
  const { messages, sendMessage, stop } = useAIChat({
    client: aiClient,
    model: "gpt-5-mini",
  });
  ```

- ae2396b: Add `useURLCollectionVariables` for wiring collection state (filters, sort, page size) to the URL query string in a single call. It seeds initial state from the current router search params and writes changes back as the user filters, sorts, or pages.

  ```tsx
  const { variables, control } = useURLCollectionVariables({
    tableMetadata,
    params: { pageSize: 20 },
  });
  ```

  For cases that need URL persistence without react-router's `useSearchParams` (e.g. a custom binding), the pure `withURLCollectionState(options, [searchParams, setSearchParams])` decorator is also exported and can be composed with `useCollectionVariables` directly.

  `useCollectionVariables` now reports state updates through `onParamsChange` using the same `params` shape it accepts.

### Patch Changes

- 40e0f1c: Restore the `@tailor-platform/app-shell/theme.css` export as a no-op compatibility shim.

  Apps that still import `@tailor-platform/app-shell/theme.css` alongside `@tailor-platform/app-shell/styles` now keep building while the real theme tokens continue to come from `styles`.

## 1.5.0

### Minor Changes

- 00f9aa7: Manage the browser tab from AppShell — title and favicon.

  - **Title**: AppShell now keeps `document.title` in sync with the active route as `"<page> · <title>"`, where `<page>` is the current breadcrumb leaf (including any `useOverrideBreadcrumb` override, so detail pages show their record name automatically) and `<title>` is the `title` prop passed to `<AppShell>`. Works for every page with no per-page wiring; when no `title` is set the tab shows just the page name.
  - **Favicon**: new `favicon` prop on `<AppShell>` sets the document favicon (any `<link rel="icon">` href — a public-path URL or a data URI). When omitted it defaults to the bundled Tailor favicon, so apps get correct branding out of the box.

  Both are rendered declaratively (React 19 hoists `<title>`/`<link rel="icon">` into `<head>`), so it works in client-only apps, streaming SSR, and Server Components.

  If your app already updates `document.title` manually, you can drop that wiring and let AppShell own the tab title. A host-page `<link rel="icon">` can remain in place unless you explicitly pass the new `favicon` prop.

- 5353303: Introduce theming support — **ColorTheme** axis, static **theme palettes** via CSS imports, a new `AppearanceSwitcher` component, and bundled Inter variable fonts.

  #### ColorTheme (end-user preference, persisted)

  `ColorTheme` (`"light" | "dark" | "system"`) is the end-user color mode preference. Applied to `<html>` as `.light` / `.dark` class.

  - `<AppShell defaultColorTheme="system">` sets the initial preference; user choice is persisted to localStorage.
  - `useTheme()` hook returns `{ theme, resolvedTheme, setTheme }`.

  #### Theme Palettes (static CSS imports)

  Each palette (`default`, `cream`, `bloom`) ships both light and dark variants.
  Select a palette by importing its CSS file — no prop needed:

  ```ts
  import "@tailor-platform/app-shell/themes/cream";
  ```

  The default palette is included automatically via `@tailor-platform/app-shell/styles`.

  #### AppearanceSwitcher

  - New `<AppearanceSwitcher />` component for toggling color theme (light / dark / system).

### Patch Changes

- 3d48b24: Remove `loader` from file-based page definitions (`Page.appShellPageProps`). This removes an accidentally exposed incomplete API and makes `guards` the single source of page-level route behavior in file-based routing.
- 3138c6a: Fix DataTable checkbox vertical alignment. Remove unnecessary wrapper div and `translate-y-[2px]` hack so checkboxes align correctly with row content via `align-middle`.
- 5353303: Set explicit `--accent` values per palette and mode, reorganise palette CSS into numbered tiers with a `_template.css` authoring guide, add `--alert-*` semantic tokens to the default palette, and wire `Alert` variants to those tokens (including lighter dark-mode foregrounds).
- Updated dependencies [3d48b24]
  - @tailor-platform/app-shell-vite-plugin@0.2.3

## 1.4.1

### Patch Changes

- f176477: Fix cursor consistency across `Button` and `Badge`:

  - **`Button`**: restore the pointer cursor. Tailwind v4 dropped the Preflight
    rule that gave `button`/`[role="button"]` a `cursor: pointer`, so the base
    `Button` showed the default arrow cursor while components that hardcode
    `astw:cursor-pointer` (e.g. `ActionPanel`) did not. Added `astw:cursor-pointer`
    to the `buttonVariants` base classes so all `Button` instances are consistent.
    Disabled buttons keep the default cursor via the existing
    `astw:disabled:pointer-events-none`.
  - **`Badge`**: pin `astw:cursor-default`. A `Badge` is non-interactive but
    renders a `<div>` with no cursor of its own, so it inherited `cursor: pointer`
    from clickable ancestors (e.g. a `DataTable` row with `onClickRow`). Explicitly
    setting the default cursor stops a badge from signalling clickability.

## 1.4.0

### Minor Changes

- 5a251fd: Add `Alert` compound component with `neutral`, `success`, `warning`, `error`, and `info` variants. Each variant renders a contextual icon automatically.

  ```tsx
  import { Alert } from "@tailor-platform/app-shell";

  <Alert.Root variant="success">
    <Alert.Title>Saved</Alert.Title>
    <Alert.Description>Your changes have been saved.</Alert.Description>
  </Alert.Root>;
  ```

- 49f10e3: Improve Sheet component customizability:

  - Add `size` prop to `Sheet.Content` for width variations (`sm`, `md`, `lg`, `xl`, `full`)
  - Add `action` prop to `Sheet.Header` for placing action buttons to the right of the title
  - Increase `Sheet.Title` font size to `text-lg` for better visibility
  - Move close button to the left side of the header, with title inline next to it
  - Header now has a bottom border, Footer has a top border for visual separation

  ```tsx
  <Sheet.Root side="right">
    <Sheet.Trigger render={<Button />}>Open</Sheet.Trigger>
    <Sheet.Content size="lg">
      <Sheet.Header action={<Button size="sm">Save</Button>}>
        <Sheet.Title>Edit Record</Sheet.Title>
      </Sheet.Header>
    </Sheet.Content>
  </Sheet.Root>
  ```

### Patch Changes

- 58b76ce: Add `info` and `subtle-info` badge variants for informational or in-progress status labels (blue palette, matching the existing `outline-info` dot color). Also extend the primitives demo to show all five outline variants (previously only `outline-success` was rendered).

  ```tsx
  <Badge variant="info">New</Badge>
  <Badge variant="subtle-info">In Progress</Badge>
  ```

- 98270c5: Add optional `variant` prop to `ActionItem` for the `ActionPanel` component. Use `variant: "destructive"` to style dangerous actions (e.g., delete) with red text and hover background.

## 1.3.0

### Minor Changes

- 902fad2: Add `Tabs` compound component for tab-based navigation, backed by Base UI's Tabs primitive.

  ```tsx
  import { Tabs } from "@tailor-platform/app-shell";

  <Tabs.Root defaultValue="overview">
    <Tabs.List>
      <Tabs.Tab value="overview">Overview</Tabs.Tab>
      <Tabs.Tab value="projects">Projects</Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value="overview">Overview content</Tabs.Panel>
    <Tabs.Panel value="projects">Projects content</Tabs.Panel>
  </Tabs.Root>;
  ```

- 2197c3f: Add array badge support to DataTable and DescriptionCard with shared `BadgeList` rendering and overflow popover.

  ```tsx
  // DataTable — badge column with array accessor
  column({
    ...infer("tags"),
    type: "badge",
    typeOptions: {
      badgeVariantMap: { Premium: "warning", Office: "outline-info" },
      maxVisible: 2,
    },
  })

  // DescriptionCard — array badges with maxVisible
  <DescriptionCard
    data={{ tags: ["urgent", "fragile", "international"] }}
    fields={[{
      key: "tags",
      label: "Tags",
      type: "badge",
      meta: {
        badgeVariantMap: { urgent: "error", fragile: "warning", international: "outline-info" },
        maxVisible: 2,
      },
    }]}
  />
  ```

  Additional changes:

  - Unify badge variant resolution into shared `resolveBadgeVariant()` utility with `"outline-neutral"` as the default variant (previously `"neutral"` in DataTable)
  - Export `BadgeVariant` and `BadgeOptions` types from the public API
  - `inferColumns()` no longer sets a default `render` function — columns without an explicit `type` or `render` now display `—` for null/empty values (aligns with typed-column behavior)
  - Deprecate `BadgeVariantType` in favor of `BadgeVariant`

### Patch Changes

- 4998df4: Fix and improve `DescriptionCard` component:

  - Fix relative date formatting producing incorrect output for future dates (negative time diff)
  - Add i18n label support for relative date strings
  - Use react-router `<Link>` for internal navigation in link and reference fields instead of plain `<a>` tags

- b70e3d5: Updated [@base-ui/react](https://www.npmjs.com/package/@base-ui/react) (1.4.1 -> 1.5.0)
- 99f6b6d: Updated [graphql](https://www.npmjs.com/package/graphql) (^16.13.2 -> ^16.14.0)

## 1.2.0

### Minor Changes

- 8a09b26: Add `align: "left" | "right"` to `DataTable` `Column`. When set to `"right"`, the header label, body cell, and loading-skeleton bar are right-aligned together — eliminating the inline `<span className="text-right">` wrappers callers were adding inside `render` for numeric columns (Amount, Score, Total).

  `align` is **auto-defaulted to `"right"` for `type: "number"` and `type: "money"`** so the common case Just Works without extra config. Other types default to `"left"`. Pass `"left"` explicitly to opt a numeric column out.

  ```tsx
  // Auto-aligned right — no `align` needed
  column({
    label: "Total",
    type: "money",
    accessor: (row) => row.total,
    typeOptions: { currency: "USD" },
  });

  // Explicit alignment for a custom-render column
  column({
    label: "Amount",
    align: "right",
    render: (row) => formatMoney(row.amount),
  });
  ```

- b644bdb: Add `truncate: boolean` to `DataTable` `Column`. When set, the cell content is truncated with an ellipsis on overflow, and an app-shell `<Tooltip>` is auto-wired to reveal the full value on hover when the cell value is a stringifiable primitive. The tooltip resolves through the same precedence rule the built-in `type` renderers use — `accessor` first, then `row[col.id]` — so `inferColumns` consumers get the tooltip for free without an explicit accessor. Pair `truncate` with `width` on neighboring columns to anchor row width, since truncate cells use `max-w-0` to stay shrinkable.

  ```tsx
  column({
    label: "Description",
    render: (row) => row.description,
    accessor: (row) => row.description,
    truncate: true,
  });

  // Or with `inferColumns`, no explicit `accessor` needed — the inferred
  // column pins `id` to the field name so the tooltip resolves automatically:
  column({ ...infer("description"), truncate: true });
  ```

  `inferColumns` now also pins `id` to the metadata field name (previously omitted). This makes the cell renderer's `row[col.id]` fallback resolve cleanly and stabilizes the React key / column-visibility identifier across re-renders.

- 4c89923: Add `defaultOpen` and `collapsible` props to `SidebarLayout` for controlling sidebar behavior.

  ```tsx
  // Sidebar closed by default on desktop
  <SidebarLayout defaultOpen={false} />

  // Non-collapsible sidebar (always visible, toggle buttons hidden)
  <SidebarLayout collapsible={false} />
  ```

- c4fbfa2: Add `type` and `typeOptions` to `DataTable` `Column` for built-in cell rendering. Set `type` to `text`, `number`, `money`, `date`, `badge`, or `link` to skip writing a `render` function for the common cases. `render` stays required for untyped columns and becomes an optional override when `type` is set.

  `Column<TRow>` is a discriminated union on `type`, so wrong-shape options are a compile error rather than silently ignored at runtime — and `type: "link"` requires `typeOptions.href`.

  ```tsx
  column({
    label: "Total",
    accessor: (row) => row.total,
    type: "money",
    typeOptions: { currency: "USD" },
  });

  column({
    label: "Status",
    accessor: (row) => row.status,
    type: "badge",
    typeOptions: {
      badgeVariantMap: { active: "success", draft: "neutral" },
      badgeLabelMap: { active: "Active", draft: "Draft" },
    },
  });
  ```

### Patch Changes

- c4fbfa2: Narrow `Column.accessor`'s return type per built-in `type` so the typed cell renderers reject values they can't display. Returning an array or a plain object from a `text` / `number` / `money` / `date` / `badge` / `link` accessor is now a compile error instead of silently rendering `[object Object]` or a stringified list. `null` and `undefined` are still allowed and continue to render the `—` placeholder. Columns without a `type` retain the loose `unknown` return type — they pair with `render` to draw whatever shape they like.

  ```tsx
  column({
    label: "Tags",
    type: "text",
    // ^ compile error: text accessor cannot return an array.
    accessor: (row) => row.tags,
  });
  ```

- eecff8e: Add `subtle-success`, `subtle-warning`, and `subtle-error` badge variants for low-emphasis status labels.

  ```tsx
  <Badge variant="subtle-success">Matched</Badge>
  <Badge variant="subtle-warning">Needs Attention</Badge>
  <Badge variant="subtle-error">Needs Review</Badge>
  ```

## 1.1.1

### Patch Changes

- d4d15f5: Add `DescriptionCard` badge field support for `meta.sentenceCaseBadges = false` so apps can opt out of the default sentence-case badge labels.

## 1.1.0

### Minor Changes

- 9654369: Fix root page (`/`) showing `"/"` as its title in `SidebarItem` and breadcrumb.

  The root page is now treated as a first-class page (module) so that title, icon, and guards are resolved consistently. `DefaultSidebar` and `CommandPalette` now include the root page when it is defined. When no title is set, the fallback is localized `"Home"` / `"ホーム"`.

- 39a8521: Change `useDataTable()` to use single-column sorting by default and add a `sort` option for configuring sorting behavior.

  Before:

  ```tsx
  const table = useDataTable({
    columns,
    data,
    control,
  });
  ```

  After:

  ```tsx
  const table = useDataTable({
    columns,
    data,
    control,
    sort: { multiple: true },
  });
  ```

  Use `sort: false` to disable sorting entirely.

- c2a50b9: Add row count and selection info to `DataTable.Pagination`.

  - When `total` is provided: shows `"X row(s)"`
  - When rows are selected with `total`: shows `"Y of X row(s) selected"`
  - When rows are selected without `total`: shows `"Y row(s) selected"`

- 642aa1e: Add case-sensitivity control for string filters in `DataTable.Filters`. String filters are now case-insensitive by default (using Tailor Platform's `regex` operator with `(?i)` prefix). A "Case sensitive" checkbox allows users to opt into exact-case matching.

  The `Filter` type and `CollectionControl.addFilter` now accept an optional `caseSensitive` property to control this behavior programmatically.

- a3d0170: Add "between" filter mode to `DataTable.Filters` for numeric and date/time columns, allowing users to filter by a range with min and max bounds.

### Patch Changes

- 2a860d9: Fix DataTable filter types for `datetime` and `time` fields. Previously these were incorrectly mapped to the `date` filter type, causing wrong input formats. Each temporal type now uses its proper HTML input type (`datetime-local`, `date`, `time`) and format handling.
- 125aee2: Fix a `Select.Async` bug where reopening the dropdown after the first async load could leave the popup invisible while the page stayed scroll-locked.

  This could happen after options were fetched once, the dropdown was closed, and then opened again. The fix cancels in-flight requests on close and avoids the Base UI modal and anchored alignment paths that were leaving the async popup in that broken reopen state.

- 681333f: Remove `next-themes` dependency by using the internal `ThemeProvider` context for the Sonner toast theming.
- 826bd97: Updated [@base-ui/react](https://www.npmjs.com/package/@base-ui/react) (^1.3.0 -> ^1.4.1)

## 1.0.2

### Patch Changes

- 27bb5df: Remove `richColors` prop from the `Toaster` component. Toast notifications will no longer use color-coded styling for success, error, warning, and info variants.
- Updated dependencies [ee7f7c7]
  - @tailor-platform/app-shell-vite-plugin@0.2.2

## 1.0.1

### Patch Changes

- 598bc90: Fix cursor-based pagination in `DataTable`.

  - Fix "Previous" button not working correctly when the GraphQL server returns unreliable `hasPreviousPage` (common with `first + after` queries per the Relay spec)
  - Fix navigating back after jumping to the last page incorrectly returning to page 1
  - Fix "Next" button remaining enabled past the last page when `total` is known

- 4aaf5ab: Fix "Go to Last Page" pagination alignment. When total items aren't evenly divisible by page size, `goToLastPage` now requests `last: total % pageSize` instead of `last: pageSize`, so the last page boundaries match forward pagination.

## 1.0.0

### Major Changes

- 3f31e8a: Add `DataTable` compound component. Also introduces `@tailor-platform/app-shell-sdk-plugin` — a companion SDK plugin that generates `tableMetadata` from TailorDB type definitions for use with `createColumnHelper`.

  ## DataTable

  - Sortable columns (click header to cycle Asc → Desc → off)
  - Filter chips with per-type editors (string, number, date, enum, boolean, uuid)
  - Cursor-based pagination with optional total-aware First/Last navigation
  - Per-row action menu (kebab menu)
  - Multi-row checkbox selection (current page only)
  - Loading, error, and empty states
  - Metadata-driven column inference via `createColumnHelper` and `inferColumns`

  ### Example with urql (Relay Cursor Connection GraphQL API)

  ```tsx
  import { gql, useQuery } from "urql";
  import {
    DataTable,
    useDataTable,
    useCollectionVariables,
    createColumnHelper,
  } from "@tailor-platform/app-shell";

  const LIST_JOURNALS = gql`
    query ListJournals(
      $after: String
      $before: String
      $first: Int
      $last: Int
      $order: [JournalOrderInput]
      $query: JournalQueryInput
    ) {
      journals(
        after: $after
        before: $before
        first: $first
        last: $last
        order: $order
        query: $query
      ) {
        edges {
          node {
            id
            contents
            authorID
          }
        }
        pageInfo {
          endCursor
          hasNextPage
          hasPreviousPage
          startCursor
        }
        total
      }
    }
  `;

  const { column } = createColumnHelper<{
    id: string;
    contents: string;
    authorID: string;
  }>();

  const columns = [
    column({ field: "id", label: "ID", type: "uuid" }),
    column({ field: "authorID", label: "Author", type: "string" }),
    column({ field: "contents", label: "Contents", type: "string" }),
  ];

  function JournalsPage() {
    // variables: { query, order, pagination } — maps directly to GraphQL variables.
    // control: holds filter/sort/pagination state and methods (addFilter, setSort, nextPage, …).
    //          Passing it to useDataTable wires UI interactions (column clicks, filter chips,
    //          pagination buttons) to state updates, which re-derive variables and re-run the query.
    const { variables, control } = useCollectionVariables({
      params: { pageSize: 20 },
    });

    // pagination holds { first, after? } (forward) or { last, before? } (backward).
    const [result] = useQuery({
      query: LIST_JOURNALS,
      variables: {
        first: variables.pagination.first,
        after: variables.pagination.after,
        last: variables.pagination.last,
        before: variables.pagination.before,
        query: variables.query,
        order: variables.order,
      },
    });

    const table = useDataTable({
      columns,
      data: result.data
        ? {
            rows: result.data.journals.edges.map((e) => e.node),
            pageInfo: result.data.journals.pageInfo,
            total: result.data.journals.total,
          }
        : undefined,
      loading: result.fetching,
      control,
    });

    // DataTable.Root + DataTable.Table are the only required sub-components.
    // DataTable.Toolbar / DataTable.Filters / DataTable.Pagination are opt-in sensible defaults.
    // If they don't fit, use useDataTableContext() to build your own sub-components —
    // it exposes the full DataTable state (rows, columns, sort, pagination, selection, etc.)
    // from the nearest DataTable.Root.
    return (
      <DataTable.Root value={table}>
        <DataTable.Toolbar>
          <DataTable.Filters />
        </DataTable.Toolbar>
        <DataTable.Table />
        <DataTable.Footer>
          <DataTable.Pagination pageSizeOptions={[10, 20, 50]} />
        </DataTable.Footer>
      </DataTable.Root>
    );
  }
  ```

  `useCollectionVariables` is intentionally decoupled from DataTable and any other UI component. The hook owns only the query state and exposes plain `variables` — how those variables are rendered is entirely up to the consumer. This means future collection-based views such as Kanban boards can adopt the same hook without modification, and any custom component you build can use a GraphQL cursor-based API as its backend with minimal wiring.

  ## sdk-plugin (`@tailor-platform/app-shell-sdk-plugin`)

  `tableMetadata` is what bridges your TailorDB schema to the DataTable. It tells `inferColumns` how to render and filter each field — for example, which fields get a date picker, which get an enum dropdown (and with what options), and which are numeric. Without it, you would need to declare all of this manually per column.

  The metadata is generated at SDK code-gen time from your TailorDB type definitions. Register the plugin in `tailor.config.ts` and run `tailor-sdk generate`:

  ```ts
  import { definePlugins } from "@tailor-platform/sdk";
  import { appShellPlugin } from "@tailor-platform/app-shell-sdk-plugin";

  export const plugins = definePlugins(
    appShellPlugin({
      dataTable: {
        metadataOutputPath: "src/generated/app-shell-datatable.generated.ts",
      },
    })
  );
  ```

  The generated file exports `tableMetadata`, `tableNames`, and `TableName`. Pass `tableMetadata` to `inferColumns` to get type-safe column definitions with filter editors automatically configured:

  ```ts
  import { tableMetadata } from "@/generated/app-shell-datatable.generated";
  import { createColumnHelper } from "@tailor-platform/app-shell";

  const { column, inferColumns } = createColumnHelper<Order>();
  const infer = inferColumns(tableMetadata.order);

  const columns = [
    column(infer("title")), // string column → text filter
    column(infer("status")), // enum column  → dropdown filter with generated values
    column(infer("createdAt")), // datetime column → date picker filter
  ];
  ```

  ### Typed query variables with `tableMetadata`

  When using typed GraphQL documents (e.g. `TypedDocumentNode` from `@graphql-typed-document-node/core` or codegen-generated types), urql and other GraphQL clients enforce strict types on the `variables` object passed to `useQuery`. In that case, passing `tableMetadata` to `useCollectionVariables` is **required** — it is what narrows `variables.query` and `variables.order` from `unknown` to the precise types expected by the generated document.

  Without `tableMetadata`, `variables.query` is typed as `Record<string, Record<string, unknown>> | undefined`, which will not satisfy the stricter generated variable types and will cause a TypeScript error at the `useQuery` call site.

  Use `sdk-plugin` to generate `tableMetadata` and pass it to `useCollectionVariables`:

  ```ts
  const { variables, control } = useCollectionVariables({
    tableMetadata: tableMetadata.order, // required for typed documents
    params: { pageSize: 20 },
  });

  // variables.query is now BuildQueryVariables<typeof tableMetadata.order>
  // variables.order is now { field: OrderableFieldName; direction: "Asc" | "Desc" }[]
  // Both satisfy the types generated by GraphQL codegen.
  const [result] = useQuery({
    query: LIST_ORDERS, // TypedDocumentNode — variables are fully type-checked
    variables: {
      ...variables.pagination,
      query: variables.query,
      order: variables.order,
    },
  });
  ```

## 0.36.0

### Minor Changes

- e2a6f81: Add `Attachment` component and `useAttachment` hook for ERP attachment workflows with drag-and-drop upload, image/file previews, and per-item `Download`/`Delete` actions.

  Use `useAttachment` to manage upload/delete state locally and flush operations to your backend on submit via `applyChanges`. Spread the returned `props` directly onto `<Attachment />`.

  ```tsx
  import { Attachment, useAttachment } from "@tailor-platform/app-shell";
  import type { AttachmentOperation } from "@tailor-platform/app-shell";

  const { props, applyChanges } = useAttachment({
    initialItems: existingAttachments,
    accept: "image/*,.pdf",
  });

  async function handleSubmit() {
    // The component is agnostic to backend shape — run all operations in parallel.
    await applyChanges((operations) =>
      Promise.all(
        operations.map((op) => {
          if (op.type === "upload") return uploadToServer(op.file);
          if (op.type === "delete") return deleteFromServer(op.item.id);
        })
      )
    );
  }

  <Attachment {...props} uploadLabel="Upload" onDownload={handleDownload} />;
  ```

## 0.35.1

### Patch Changes

- 3b11ca4: Fix CommandPalette and DefaultSidebar not showing top-level pages that have no child pages.

  When using file-based routing with a flat page structure (e.g. `pages/dashboard/page.tsx` with no sub-pages), those pages were silently excluded from the CommandPalette and the DefaultSidebar auto-generation. They now appear correctly as navigable entries.

- 0d8d87e: Add top-padding in Card component"
- 8c0eed5: Adjust `Table` cell padding so the first column uses 24px left inset and the last column uses 24px right inset (middle columns unchanged). Update `Card.Header` titles to `text-lg` to align with `DescriptionCard`, `ActivityCard`, and `ActionPanel`.
- e841014: Enable richColors in toast

## 0.35.0

### Minor Changes

- d284d6a: Add `searchSources` prop to `AppShell` to wire async, prefix-based search into the CommandPalette. Each source declares a short `prefix` (e.g. `"ORD"`) and an async `search` function. When the user types that prefix followed by `:`, the palette switches into search mode: Actions and Pages sections are hidden and only results from that source are shown.

  The empty-input state of the palette now includes a **Search Modes** section that lists every registered source, so users can discover and activate a mode with a single click instead of remembering the prefix syntax.

  `DefaultSidebar` always renders a **Search** entry that opens the palette (Cmd+K also works globally), because routes and registered actions are always searchable regardless of whether any `searchSources` are configured.

  ```tsx
  import { AppShell, type SearchSource } from "@tailor-platform/app-shell";

  const searchSources: readonly SearchSource[] = [
    {
      prefix: "ORD",
      title: "Orders",
      search: async (query, { signal }) => {
        const results = await api.searchOrders(query, { signal });
        return results.map((o) => ({
          key: o.id,
          label: o.number,
          path: `/orders/${o.id}`,
        }));
      },
    },
  ];

  <AppShell searchSources={searchSources}>
    <SidebarLayout sidebar={<DefaultSidebar />} />
  </AppShell>;
  ```

### Patch Changes

- 5dc2d7f: Dependencies updated

  - Updated [react](https://www.npmjs.com/package/react) (^19.2.4 -> ^19.2.5)
  - Updated [react-dom](https://www.npmjs.com/package/react-dom) (^19.2.4 -> ^19.2.5)

- 202f046: Updated [react-router](https://www.npmjs.com/package/react-router) (^7.14.0 -> ^7.14.1)
- 307c4ef: Updated [lucide-react](https://www.npmjs.com/package/lucide-react) (^1.7.0 -> ^1.8.0)
- b5e4352: Fixed a bug where placing a guard component between `AuthProvider` and `AppShell` could block `AppShell` from mounting, preventing the authentication flow from ever starting and leaving the app stuck in an unauthenticated state.

## 0.34.0

### Minor Changes

- 0dac517: Add contextual action registration for CommandPalette via `useRegisterCommandPaletteActions` hook. `ActionPanel` actions are now automatically registered to the CommandPalette, making them discoverable and triggerable via keyboard shortcut.

  ```tsx
  import { useRegisterCommandPaletteActions } from "@tailor-platform/app-shell";

  function MyPage() {
    useRegisterCommandPaletteActions("My Page", [
      { key: "save", label: "Save", onSelect: handleSave },
    ]);
  }
  ```

- c6afaca: Add `CsvImporter` component — a guided, multi-step CSV import flow with drag-and-drop upload, interactive column mapping, Standard Schema validation, inline cell editing, and async server-side validation support.

  Key features:

  - **Drag & drop upload** with file size limit enforcement
  - **Auto column matching** via aliases and fuzzy header detection
  - **Standard Schema validation** with built-in `csv.string()`, `csv.number()`, `csv.boolean()`, `csv.date()`, and `csv.enum()` validators that handle coercion and validation in one step
  - **Inline error correction** — users can fix validation errors directly in the review table before importing
  - **Async `onValidate`** callback for server-side checks (e.g. uniqueness constraints)
  - **Built-in i18n support** — English and Japanese labels included out of the box

  ```tsx
  import {
    CsvImporter,
    useCsvImporter,
    csv,
    type CsvCellIssue,
  } from "@tailor-platform/app-shell";

  const { open, props } = useCsvImporter({
    schema: {
      // Each column defines a mapping target for CSV headers
      columns: [
        {
          // Becomes the object key in parsed row data
          key: "name",
          // Display label shown in the mapping UI
          label: "Name",
          // Must be mapped to a CSV header before proceeding
          required: true,
          // Alternative CSV header names for auto-matching
          aliases: ["product_name"],
          // Standard Schema validator — coerces and validates in one step
          schema: csv.string({ min: 1 }),
        },
        {
          key: "price",
          label: "Price",
          schema: csv.number({ min: 0 }), // Coerces the raw CSV string to a number and rejects NaN
        },
        {
          key: "active",
          label: "Active",
          schema: csv.boolean(), // Recognises "true"/"1"/"yes" and "false"/"0"/"no" (case-insensitive)
        },
      ],
    },

    // Async callback invoked after schema validation passes.
    // Use it for server-side checks such as uniqueness or foreign-key lookups.
    onValidate: async (rows) => {
      // Async API request that returns CsvCellIssue[] — shown inline in the review table
      return await validateOnServer(rows);
    },

    // Called when the user confirms the import after resolving all errors.
    // `event` contains the final rows, mappings, corrections, and summary stats.
    onImport: async (event) => {
      // buildRows() returns typed rows inferred from the schema definition.
      // e.g. { name: string; price: number; active: boolean }[]
      const rows = await event.buildRows();
      await saveToBackend(rows);
    },
  });

  // open() opens the import drawer
  <Button onClick={open}>Import CSV</Button>

  // Renders a multi-step flow CSV importer component in drawer
  <CsvImporter {...props} />
  ```

### Patch Changes

- 6a39f50: Updated [react-router](https://www.npmjs.com/package/react-router) (^7.13.1 -> ^7.14.0)
- dc4b24b: Updated [lucide-react](https://www.npmjs.com/package/lucide-react) (^0.577.0 -> ^1.7.0)
- 3dd41da: Improve authentication initialization

  - Avoids React strict mode double-invocation issues by running auth side effects outside of React's lifecycle
  - OAuth redirections are now handled before component rendering, eliminating unnecessary UI renders during the callback flow

- Updated dependencies [01984ee]
  - @tailor-platform/app-shell-vite-plugin@0.2.1

## 0.33.0

### Minor Changes

- 6f5c23f: **Breaking:** `AsyncFetcherFn` now receives `string | null` instead of `string` as the `query` parameter.

  The fetcher is called with `null` when the user has not typed anything (e.g. the dropdown was just opened or the input was cleared). Return initial/default items for `null`, or return an empty array to show nothing until the user starts typing.

  `useAsync` also now returns an `onOpenChange` handler that triggers `fetcher(null)` on the first open, so `Combobox.Async` shows initial items immediately when the dropdown opens.

  ```tsx
  // Before
  const fetcher = async (query: string, { signal }) => { ... };

  // After
  const fetcher = async (query: string | null, { signal }) => {
    const res = await fetch(`/api/items?q=${query ?? ""}`, { signal });
    return res.json();
  };
  ```

- 7917328: Add `useOverrideBreadcrumb` hook for dynamically overriding breadcrumb titles from within page components. This is useful for displaying data-driven titles (e.g., record names) instead of static route-based titles.

  With `defineResource`:

  ```tsx
  import { useOverrideBreadcrumb } from "@tailor-platform/app-shell";

  defineResource({
    path: ":id",
    component: () => {
      const { data } = useQuery(GET_ORDER, { variables: { id } });

      // Update breadcrumb with the order name
      useOverrideBreadcrumb(data?.order?.name);

      return <OrderDetail />;
    },
  });
  ```

  With file-based routing (`pages/orders/[id]/page.tsx`):

  ```tsx
  import { useOverrideBreadcrumb, useParams } from "@tailor-platform/app-shell";

  const OrderDetailPage = () => {
    const { id } = useParams();
    const { data } = useQuery(GET_ORDER, { variables: { id } });

    // Update breadcrumb with the order name
    useOverrideBreadcrumb(data?.order?.name);

    return <div>...</div>;
  };

  export default OrderDetailPage;
  ```

- 58f8024: Fix guards defined via `appShellPageProps` being silently ignored in file-based routing. Guards now correctly produce route loaders for both root and non-root pages.

### Patch Changes

- 1cad50d: Fix portal-based components (`Menu`, `Select`, `Combobox`, `Autocomplete`, `Tooltip`) rendering behind the sidebar by establishing a stacking context on each portal container.

  Centralize all z-index values into CSS custom properties (`--z-sidebar`, `--z-sidebar-rail`, `--z-popup`, `--z-overlay`) defined in `globals.css`.

- afec4f7: Updated [graphql](https://www.npmjs.com/package/graphql) (^16.13.0 -> ^16.13.2)

## 0.32.0

### Minor Changes

- 3c1e939: Add `ActivityCard` APIs for both simple and advanced use cases:

  - Standalone API (`<ActivityCard />`) for quick timeline rendering with sensible defaults
  - Compound API (`ActivityCard.Root` / `.Items` / `.Item`) for fully custom item rendering (icons, links, buttons, badges, mixed item kinds)

  ## Standalone API

  ```tsx
  import { ActivityCard } from "@tailor-platform/app-shell";

  <ActivityCard
    items={items}
    title="Updates"
    maxVisible={6}
    overflowLabel="more"
    groupBy="day"
  />;
  ```

  ## Compound API

  ```tsx
  import { ActivityCard, Badge } from "@tailor-platform/app-shell";
  import type { ActivityCardBaseItem } from "@tailor-platform/app-shell";

  interface MyItem extends ActivityCardBaseItem {
    kind: "approval" | "update";
    label?: string;
    message?: string;
  }

  <ActivityCard.Root items={items} title="Updates" groupBy="day">
    <ActivityCard.Items<MyItem>>
      {(item) =>
        item.kind === "approval" ? (
          <ActivityCard.Item indicator={<ApprovedIcon />}>
            <p>{item.label}</p>
            <Badge variant="default">Complete</Badge>
          </ActivityCard.Item>
        ) : (
          <ActivityCard.Item>
            <p>{item.message}</p>
            <a href="#">View changes</a>
          </ActivityCard.Item>
        )
      }
    </ActivityCard.Items>
  </ActivityCard.Root>;
  ```

  Each item must satisfy `ActivityCardBaseItem` (`id` + `timestamp`). Items without an `indicator` render a default timeline node. The `indicator` prop accepts any `ReactNode` (avatars, icons, etc.).

- 3c1e939: Add `Avatar` (Base UI): `Avatar.Root`, `Avatar.Image`, and `Avatar.Fallback` with `size` variants (`sm`, `default`, `lg`) and exported `avatarVariants` and `AvatarProps`. `ActivityCard` uses this shared avatar; export `ActivityCardItem` from the package root for typed activity lists.

  ```tsx
  import { Avatar } from "@tailor-platform/app-shell";

  export function UserAvatar() {
    return (
      <Avatar.Root>
        <Avatar.Image src="/user.png" alt="" />
        <Avatar.Fallback>AB</Avatar.Fallback>
      </Avatar.Root>
    );
  }
  ```

- 693d8aa: Add `xs` size variant to `Button` component — a compact extra-small button (`h-7`, `text-xs`) for inline actions within cards and tight layouts.

  ```tsx
  <Button size="xs" variant="outline">
    Resubmit
  </Button>
  ```

- 497be49: Add `Card` compound component (`Card.Root`, `Card.Header`, `Card.Content`) as a general-purpose container with consistent styling. Existing card-style components (`DescriptionCard`, `MetricCard`, `ActionPanel`) now use `Card` internally.

  ```tsx
  import { Card } from "@tailor-platform/app-shell";

  <Card.Root>
    <Card.Header title="Order Details" description="Summary of order #1234" />
    <Card.Content>
      <p>Content goes here</p>
    </Card.Content>
  </Card.Root>;
  ```

- ea4b256: Add `Form`, `Fieldset`, and `Field` components for building validated forms.

  ### `Form`

  A form element with consolidated error handling and validation. Supports `onFormSubmit` for type-safe parsed form values, and `onSubmit` for native `FormEvent` access. External errors (e.g. API responses) can be fed via the `errors` prop and are automatically routed to matching `Field.Error` components.

  ```tsx
  <Form onFormSubmit={(values) => save(values)}>
    <Field.Root name="email">
      <Field.Label>Email</Field.Label>
      <Field.Control type="email" required />
      <Field.Error match="typeMismatch">Enter a valid email.</Field.Error>
    </Field.Root>
    <button type="submit">Save</button>
  </Form>
  ```

  ### `Fieldset`

  A compound component (`Fieldset.Root`, `Fieldset.Legend`) for grouping related fields with a shared legend for accessible form sectioning.

  ```tsx
  <Fieldset.Root>
    <Fieldset.Legend>Billing details</Fieldset.Legend>
    <Field.Root name="company">
      <Field.Label>Company</Field.Label>
      <Field.Control />
    </Field.Root>
  </Fieldset.Root>
  ```

  ### `Field`

  A compound component (`Field.Root`, `Field.Label`, `Field.Control`, `Field.Description`, `Field.Error`, `Field.Validity`) that groups all parts of a form field and manages its validation state.

  `Field.Root` creates a Field context boundary. All child sub-components (`Field.Label`, `Field.Control`, `Field.Description`, `Field.Error`, `Field.Validity`) and any Base UI-backed AppShell component (e.g. Select, Combobox, Autocomplete) placed inside `Field.Root` automatically connect to this context — inheriting label association (`htmlFor`), `aria-describedby`, disabled state, and validation state (`invalid`, `dirty`, `touched`).

  `Field.Control` is a styled `<input>` that shares its base styles with the `Input` component. It can be omitted when using another AppShell input component (e.g. Select, Combobox, Autocomplete) as a sibling — those components register themselves with the Field context automatically. It also supports native HTML constraint attributes (`required`, `type="email"`, `pattern`, etc.) for built-in validation.

  ```tsx
  <Field.Root name="email">
    <Field.Label>Email</Field.Label>
    <Field.Control type="email" required />
    <Field.Description>We'll never share your email.</Field.Description>
    <Field.Error match="typeMismatch">Please enter a valid email.</Field.Error>
  </Field.Root>
  ```

  #### Using another AppShell component as the control

  `Field.Control` can be omitted when using a Base UI-backed AppShell component (e.g. Select, Combobox). The component registers itself with the Field context automatically, inheriting label association and validation state.

  ```tsx
  <Field.Root name="country">
    <Field.Label>Country</Field.Label>
    <Select>
      <Select.Trigger>
        <Select.Value placeholder="Select a country" />
      </Select.Trigger>
      <Select.Popup>
        <Select.Item value="jp">Japan</Select.Item>
        <Select.Item value="us">United States</Select.Item>
      </Select.Popup>
    </Select>
    <Field.Error>Please select a country.</Field.Error>
  </Field.Root>
  ```

  #### Custom rendering with `Field.Validity`

  `Field.Validity` exposes the field's `ValidityState` via a render callback, allowing fully custom validation UI.

  ```tsx
  <Field.Root name="password">
    <Field.Label>Password</Field.Label>
    <Field.Control type="password" required minLength={8} />
    <Field.Validity>
      {(state) => (
        <ul>
          <li>{state.validity.valueMissing ? "❌" : "✅"} Required</li>
          <li>{state.validity.tooShort ? "❌" : "✅"} At least 8 characters</li>
        </ul>
      )}
    </Field.Validity>
  </Field.Root>
  ```

  ### React Hook Form + Zod integration

  `Field.Root` accepts `isTouched`, `isDirty`, `invalid`, and `error` props that align with RHF's `fieldState` shape, so you can spread `fieldState` directly. Use `Form`'s `onSubmit` prop to connect RHF's `handleSubmit`.

  ```tsx
  import { useForm, Controller } from "react-hook-form";
  import { zodResolver } from "@hookform/resolvers/zod";
  import { z } from "zod";

  const schema = z.object({ email: z.string().email() });

  function MyForm() {
    const { control, handleSubmit } = useForm({
      resolver: zodResolver(schema),
    });

    return (
      <Form onSubmit={handleSubmit((data) => save(data))}>
        <Controller
          name="email"
          control={control}
          render={({ field, fieldState }) => (
            <Field.Root {...fieldState}>
              <Field.Label>Email</Field.Label>
              <Field.Control {...field} />
              <Field.Error>{fieldState.error?.message}</Field.Error>
            </Field.Root>
          )}
        />
        <button type="submit">Save</button>
      </Form>
    );
  }
  ```

  The Field context co-exists with RHF — it only drives accessibility wiring (`htmlFor`, `aria-describedby`) and visual state (`data-invalid`, `data-dirty`, `data-touched`) without interfering with RHF's value management or validation lifecycle.

- 524d49a: Add `MetricCard` component for dashboard KPI summaries (title, value, optional trend and description).

  ```tsx
  import { MetricCard } from "@tailor-platform/app-shell";

  <MetricCard
    title="Net total payment"
    value="$1,500.00"
    trend={{ direction: "up", value: "+5%" }}
    description="vs last month"
  />;
  ```

- 135d5a9: Render module-level breadcrumb segments as non-clickable text when the module has no component.
  Modules defined without a `component` (group-only modules) now display their breadcrumb as plain text instead of a link, preventing navigation to non-existent pages.

### Patch Changes

- 6dec130: Add `color-scheme: dark` to the `.dark` selector in theme CSS so that native form controls (e.g. `<select>`) render correctly in dark mode on Windows.
- ae37125: Fix `breadcrumbTitle` not being propagated in file-based routing. The `breadcrumbTitle` set in `AppShellPageProps.meta` is now correctly reflected in breadcrumbs, matching the behavior of the `defineResource` API.
- 49e2e3a: Fix `DefaultSidebar` not applying active style when `basePath` is not specified. The sidebar now correctly normalizes URLs before comparing with the current pathname, ensuring the active highlight appears on the correct menu item.
- 10c0cd3: Add `min-h-0` to `SidebarInset` so that nested content areas can scroll independently instead of causing the entire page to scroll.

## 0.31.1

### Patch Changes

- e81fbd7: Updated [react-router](https://www.npmjs.com/package/react-router) (^7.4.0 -> ^7.13.1)
- Updated dependencies [01a2249]
  - @tailor-platform/app-shell-vite-plugin@0.2.0

## 0.31.0

### Minor Changes

- e7a1177: Add `Menu`, `Select`, `Combobox`, and `Autocomplete` components.

  ## New components

  ```tsx
  import {
    Menu,
    Select,
    Combobox,
    Autocomplete,
  } from "@tailor-platform/app-shell";
  ```

  ### Menu

  Dropdown menu with compound component API (`Menu.Root`, `Menu.Trigger`, `Menu.Content`, `Menu.Item`, etc.). Supports checkbox/radio items, grouped items, separators, and nested sub-menus via `Menu.SubmenuRoot` / `Menu.SubmenuTrigger`.

  ```tsx
  <Menu.Root>
    <Menu.Trigger>Open menu</Menu.Trigger>
    <Menu.Content>
      <Menu.Item>Edit</Menu.Item>
      <Menu.Item>Duplicate</Menu.Item>
      <Menu.Separator />
      <Menu.Item>Delete</Menu.Item>
    </Menu.Content>
  </Menu.Root>
  ```

  ### Select

  Single or multi-select dropdown. Pass `items` and get a fully assembled select out of the box. Also supports async data fetching via `Select.Async`.

  ```tsx
  <Select
    items={["Apple", "Banana", "Cherry"]}
    placeholder="Pick a fruit"
    onValueChange={(value) => console.log(value)}
  />
  ```

  ### Combobox

  Searchable combobox with single/multi selection. Pass `items` and get a fully assembled combobox with built-in filtering. Supports async data fetching via `Combobox.Async` and user-created items via `onCreateItem` prop.

  ```tsx
  <Combobox
    items={["Apple", "Banana", "Cherry"]}
    placeholder="Search fruits..."
    onValueChange={(value) => console.log(value)}
  />
  ```

  ### Autocomplete

  Text input with a suggestion list. The value is the raw input string, not a discrete item selection. Also supports async suggestions via `Autocomplete.Async`.

  ```tsx
  <Autocomplete
    items={["Apple", "Banana", "Cherry"]}
    placeholder="Type a fruit..."
    onValueChange={(value) => console.log(value)}
  />
  ```

  ### Low-level primitives via `.Parts`

  `Select`, `Combobox`, and `Autocomplete` each expose a `.Parts` namespace containing the styled low-level sub-components (e.g. `Root`, `Input`, `Content`, `Item`, `List`, etc.) and hooks (`useFilter`, `useAsync`, `useCreatable`) for building fully custom compositions when the ready-made component doesn't fit your needs.

  ```tsx
  const { Root, Trigger, Content, Item } = Select.Parts;
  ```

### Patch Changes

- 8e11a5e: Updated [lucide-react](https://www.npmjs.com/package/lucide-react) (^0.562.0 -> ^0.577.0)

## 0.30.0

### Minor Changes

- a8c5dcf: Export primitive UI components (`Button`, `Input`, `Table`, `Dialog`, `Sheet`, `Tooltip`) and update `@base-ui/react` to v1.3.0.

  ## New components

  ```tsx
  import {
    Button,
    Input,
    Table,
    Dialog,
    Sheet,
    Tooltip,
  } from "@tailor-platform/app-shell";
  ```

  ### Button

  Styled button with variant (`default`, `outline`, `destructive`, etc.) and size options.

  ```tsx
  <Button variant="outline" size="sm">
    Click me
  </Button>
  ```

  ### Input

  Styled text input with consistent theming.

  ```tsx
  <Input placeholder="Enter your name" />
  ```

  ### Dialog

  Modal dialog with compound component API (`Dialog.Root`, `Dialog.Content`, etc.).

  ```tsx
  <Dialog.Root>
    <Dialog.Trigger render={<Button />}>Open</Dialog.Trigger>
    <Dialog.Content>
      <Dialog.Title>Confirm</Dialog.Title>
      <Dialog.Description>Are you sure?</Dialog.Description>
      <Dialog.Footer>
        <Dialog.Close render={<Button variant="outline" />}>
          Cancel
        </Dialog.Close>
        <Button>Confirm</Button>
      </Dialog.Footer>
    </Dialog.Content>
  </Dialog.Root>
  ```

  ### Sheet

  Slide-in panel backed by Drawer with native swipe-to-dismiss gesture support.

  ```tsx
  <Sheet.Root side="right">
    <Sheet.Trigger render={<Button />}>Open</Sheet.Trigger>
    <Sheet.Content>
      <Sheet.Title>Settings</Sheet.Title>
    </Sheet.Content>
  </Sheet.Root>
  ```

  ### Tooltip

  Hover/focus tooltip with configurable placement and delay via `Tooltip.Provider`.

  ```tsx
  <Tooltip.Root>
    <Tooltip.Trigger render={<Button />}>Hover me</Tooltip.Trigger>
    <Tooltip.Content>Help text</Tooltip.Content>
  </Tooltip.Root>
  ```

  ### Table

  Semantic HTML table with pre-styled header, body, and footer sub-components.

  ```tsx
  <Table.Root>
    <Table.Header>
      <Table.Row>
        <Table.Head>Name</Table.Head>
        <Table.Head>Email</Table.Head>
        <Table.Head>Role</Table.Head>
      </Table.Row>
    </Table.Header>
    <Table.Body>
      <Table.Row>
        <Table.Cell>Alice</Table.Cell>
        <Table.Cell>alice@example.com</Table.Cell>
        <Table.Cell>Admin</Table.Cell>
      </Table.Row>
    </Table.Body>
  </Table.Root>
  ```

  ## Other changes

  - `DescriptionCard`, `Layout`, and `Layout.Column` now accept an optional `style` prop for inline styles.
  - Fixed Dialog and Sheet overlay flashing on close animation.
  - Fixed missing `astw:` prefixes on sidebar utility classes that caused mobile sidebar UI bugs.

## 0.29.0

### Minor Changes

- fc59c8a: Add ActionPanel component for ERP-style action lists.

  **ActionPanel** — Card with a title and vertical list of actions (icon + label). Each row is a button triggered via `onClick`. The panel uses full width of its parent by default.

  ### Example

  ```tsx
  import { ActionPanel } from "@tailor-platform/app-shell";

  <ActionPanel
    title="Actions"
    actions={[
      {
        key: "create",
        label: "Create new invoice",
        icon: <ReceiptIcon />,
        onClick: () => openCreateModal(),
      },
      {
        key: "docs",
        label: "View documentation",
        icon: <DocIcon />,
        onClick: () => window.open("/docs", "_blank", "noopener,noreferrer"),
      },
    ]}
  />;
  ```

- 3e36ece: Allow modules and resources without a component for path-only definitions

  Modules and resources can now be defined without a `component`, both via `defineModule()`/`defineResource()` and file-based routing. This is useful when a directory exists solely to group child routes under a shared path prefix.

  Accessing a component-less path directly returns a 404 response, while child routes remain accessible as normal.

  ```tsx
  // Module without component — groups child resources under a shared path
  defineModule({
    path: "admin",
    meta: { title: "Admin" },
    resources: [
      defineResource({ path: "users", component: () => <Users /> }),
      defineResource({ path: "roles", component: () => <Roles /> }),
    ],
  });
  // /admin → 404
  // /admin/users → renders Users
  // /admin/roles → renders Roles

  // Resource without component — groups sub-resources under a namespace
  defineResource({
    path: "namespace",
    subResources: [
      defineResource({ path: "page-a", component: () => <div>Page A</div> }),
    ],
  });
  // /namespace → 404
  // /namespace/page-a → renders Page A
  ```

  For file-based routing, simply omit `page.tsx` from a directory:

  ```
  pages/
    admin/
      users/
        page.tsx   ← /admin/users renders this
      roles/
        page.tsx   ← /admin/roles renders this
      (no page.tsx for /admin itself → 404)
  ```

  Guards on component-less routes now execute correctly. Previously, guard loaders were silently ignored when no component was present. Now, guards such as `redirectTo()` will fire as expected, and if all guards return `pass()`, the route falls back to a 404.

- 565ae70: Add `Layout.Header` sub-component and `area` prop to `Layout.Column`.

  ## Motivation

  The current `Layout` component requires a `columns` prop that must exactly match the number of `Layout.Column` children, and embeds header concerns (`title`, `actions`) directly into the layout component. This coupling creates several issues:

  - **Redundant declaration** — The column count can be inferred from the number of `Layout.Column` children, making the `columns` prop unnecessary boilerplate.
  - **Limited column placement** — The 2-column template always treats the 1st column as main (flex) and the 2nd as a fixed sidebar. There is no way to express a "left sidebar + main content" layout.
  - **Mixed responsibilities** — `Layout` handles both page heading (title/actions) and column arrangement. Separating these into `Layout.Header` and `Layout.Column` makes each concern independently composable — for example, placing tabs between the header and columns.

  ## What's New

  - **`Layout.Header`**: Compose inside `Layout` for title, actions, and extra content (e.g. tabs) above columns.
  - **`Layout.Column` `area` prop**: Declare column roles (`left`, `main`, `right`) for area-based width templates, enabling layouts like left sidebar + main that were previously not possible.
  - **`columns` and `gap` props are deprecated**: Column count is auto-detected from children; use `className` for gap.
  - **No runtime breaking changes** — existing code continues to work as-is. Note: `columns` is now optional, so code that directly reads `LayoutProps["columns"]` as a non-optional type will need adjustment.

  ## Usage

  ```tsx
  // With Layout.Header (title, actions, and extra content such as tabs)
  <Layout className="gap-6">
    <Layout.Header title="Edit" actions={[<Button key="save">Save</Button>]}>
      <Tabs>...</Tabs>   {/* Renders below title/actions, above Columns */}
    </Layout.Header>
    <Layout.Column>Main content</Layout.Column>
    <Layout.Column>Side panel</Layout.Column>
  </Layout>

  // With area prop (Left + Main)
  <Layout>
    <Layout.Column area="left">Side nav</Layout.Column>
    <Layout.Column area="main">Main content</Layout.Column>
  </Layout>

  // With area prop (3 columns)
  <Layout>
    <Layout.Column area="left">Left panel</Layout.Column>
    <Layout.Column area="main">Main content</Layout.Column>
    <Layout.Column area="right">Right panel</Layout.Column>
  </Layout>

  // Existing API still works
  <Layout title="Edit" actions={[<Button key="save">Save</Button>]} columns={2}>
    <Layout.Column>Main content</Layout.Column>
    <Layout.Column>Side panel</Layout.Column>
  </Layout>
  ```

  ## Sub-components

  | Component       | Status   | Props                                                           |
  | --------------- | -------- | --------------------------------------------------------------- |
  | `Layout.Column` | Retained | `area?: "left" \| "main" \| "right"`, `className?`, `children?` |
  | `Layout.Header` | **New**  | `title?`, `actions?: ReactNode[]`, `children?: ReactNode`       |

  ## Children Rules

  - **`Layout.Header`** — At most one. If multiple are provided, only the first is rendered.
  - **`Layout.Column`** — 1–3 columns use position-based or area-based width templates. 4+ columns use equal-width (`repeat(N, 1fr)`).
  - **`area` prop** — When any column specifies `area`, all columns switch to area-based widths. Columns without `area` default to `1fr`.
  - **Anything else** — Silently filtered out (not rendered).

  ## Width Templates

  ### Position-based (no `area`, unchanged from current API)

  | Column Count | Responsive Behavior                        | Width Distribution                           |
  | ------------ | ------------------------------------------ | -------------------------------------------- |
  | 1            | Always stacked vertically                  | Full width                                   |
  | 2            | < 1024px: stacked / ≥ 1024px: side-by-side | 1st flex-1, 2nd fixed 280px                  |
  | 3            | < 1280px: stacked / ≥ 1280px: side-by-side | 1st fixed 320px, 2nd flex-1, 3rd fixed 280px |
  | 4+           | < 1280px: stacked / ≥ 1280px: side-by-side | All columns equal width (`repeat(N, 1fr)`)   |

  ### Area-based (with `area` prop)

  | Area    | Width       |
  | ------- | ----------- |
  | `left`  | Fixed 320px |
  | `main`  | flex-1      |
  | `right` | Fixed 280px |

  Responsive behavior is the same: 2 columns break at 1024px, 3+ columns break at 1280px.

## 0.28.0

### Minor Changes

- 4cb5295: Replaced `getAuthHeadersForQuery` with `auth-public-client` 0.5.0's built-in `fetch()` method.

  **Breaking change:** `EnhancedAuthClient.getAuthHeadersForQuery()` has been removed. Use `authClient.fetch` instead, which transparently handles DPoP proof generation and token refresh.

  **Migration:**

  ```diff
   const urqlClient = createClient({
     url: `${authClient.getAppUri()}/query`,
  -  fetchOptions: async () => {
  -    const headers = await authClient.getAuthHeadersForQuery();
  -    return { headers };
  -  },
  +  fetch: authClient.fetch,
   });
  ```

## 0.27.3

### Patch Changes

- 10cb588: Remove horizontal padding in Layout component
- 24f8eb1: Updated [es-toolkit](https://www.npmjs.com/package/es-toolkit) (^1.44.0 -> ^1.45.1)

## 0.27.2

### Patch Changes

- b01718f: Updated [graphql](https://www.npmjs.com/package/graphql) (^16.12.0 -> ^16.13.0)
- ed5f14f: Fixed incorrect `types` path in `package.json` exports. The `"."` entry was pointing to `./dist/index.d.ts` which does not exist. Updated to `./dist/app-shell.d.ts` to match the actual build output.
- d0dc61b: Reorganized README and documentation structure for public-facing clarity. Added `docs/quickstart.md`, created NPM-facing `packages/core/README.md` with motivation and feature highlights, and ensured each documentation layer (root README, package READMEs, docs/) serves a distinct purpose.

## 0.27.1

### Patch Changes

- e1a12c8: Migrated internal UI primitives from Radix UI/shadcn to Base UI.

  **Updated dependencies:**

  - Removed: `@radix-ui/react-checkbox`, `@radix-ui/react-collapsible`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-label`, `@radix-ui/react-navigation-menu`, `@radix-ui/react-popover`, `@radix-ui/react-separator`, `@radix-ui/react-slot`, `@radix-ui/react-tooltip`
  - Added: `@base-ui/react` (^1.2.0)

  This is an internal refactoring with no changes to the public API.

## 0.27.0

### Minor Changes

- a7f686f: Adds new Sidebar custom items API for flexible sidebar navigation customization.

  ## New Components

  - `SidebarItem` - Navigation item that auto-resolves title/icon from resource meta
  - `SidebarGroup` - Collapsible group for organizing navigation items
  - `SidebarSeparator` - Visual separator between sidebar sections
  - `WithGuard` - Conditional rendering wrapper based on guard functions

  ## New Hook

  - `usePageMeta` - Hook to access current page metadata (title, icon)

  ## Usage

  ```tsx
  import {
    SidebarLayout,
    DefaultSidebar,
    SidebarItem,
    SidebarGroup,
    SidebarSeparator,
  } from "@tailor-platform/app-shell";

  // Auto-resolved navigation from resource definitions (DefaultSidebar is used by default)
  <SidebarLayout />

  // Fully customized sidebar navigation
  <SidebarLayout
    sidebar={
      <DefaultSidebar>
        <SidebarItem to="/dashboard" />
        <SidebarSeparator />
        <SidebarGroup title="Products" icon={<Package />}>
          <SidebarItem to="/products/all" />
          <SidebarItem to="/products/categories" />
        </SidebarGroup>
        <SidebarItem to="https://docs.example.com" external />
      </DefaultSidebar>
    }
  />

  // Custom rendering with render prop
  <SidebarItem
    to="/tasks"
    render={({ title, icon, isActive }) => (
      <div className={isActive ? "active" : ""}>
        {icon} {title}
      </div>
    )}
  />
  ```

  ## WithGuard Component

  New `WithGuard` component for conditional rendering based on guard functions. Use it to control visibility of sidebar items or any other components.

  ```tsx
  import { WithGuard, pass, hidden } from "@tailor-platform/app-shell";

  // Define a guard function
  const isAdminGuard = ({ context }) =>
    context.currentUser.role === "admin" ? pass() : hidden();

  // Wrap components with WithGuard
  <DefaultSidebar>
    <SidebarItem to="/dashboard" />
    <WithGuard guards={[isAdminGuard]}>
      <SidebarGroup title="Admin" icon={<Shield />}>
        <SidebarItem to="/admin/users" />
      </SidebarGroup>
    </WithGuard>
  </DefaultSidebar>;

  // Curried guards for parameterized conditions
  const hasRole =
    (role: string) =>
    ({ context }) =>
      context.currentUser.role === role ? pass() : hidden();

  <WithGuard guards={[hasRole("manager")]}>
    <SidebarItem to="/reports" />
  </WithGuard>;

  // Use in page components for conditional UI
  const DashboardPage = () => (
    <div>
      <h1>Dashboard</h1>
      <WithGuard guards={[isAdminGuard]}>
        <AdminPanel />
      </WithGuard>
      <WithGuard guards={[hasRole("editor")]}>
        <EditButton />
      </WithGuard>
    </div>
  );
  ```

- e7fa8ec: Add file-based routing support via new Vite plugin

  File-based routing allows defining pages by placing components in a directory structure, eliminating the need for explicit `defineModule()` and `defineResource()` calls.

  ### Why file-based routing?

  **URL-First Design is Already the Norm** - Most projects naturally align their module/resource hierarchy with URL paths. A "purchasing" module at `/purchasing` with an "orders" resource at `/purchasing/orders` is the intuitive choice. The previous API required manually wiring up this structure even though the mapping was already implicit.

  **AI-Friendly Development** - By adopting file-based routing patterns pioneered by Next.js, AI tools can understand and navigate your codebase with less context. Code generation becomes more predictable and the established convention serves as shared knowledge between humans and AI.

  **Providing Rails, Not Just Flexibility** - The legacy `defineModule()`/`defineResource()` API gave flexibility but offered few conventions for directory structure, hierarchy management, or file naming. File-based routing provides an opinionated, battle-tested convention.

  Importantly, this is implemented as a Vite plugin layer on top of the existing programmatic API. Projects requiring non-standard routing can still use `defineModule()`/`defineResource()` directly.

  ### Backward Compatibility

  File-based routing is a **recommended opt-in** feature. The legacy declarative API (`defineModule()`/`defineResource()`) remains fully supported and will continue to work. You can choose either approach per project, though mixing both in the same application is not supported.

  ### Vite Plugin

  The new `@tailor-platform/app-shell-vite-plugin` package provides file-based routing support:

  ```typescript
  // vite.config.ts
  import { appShellRoutes } from "@tailor-platform/app-shell-vite-plugin";

  export default defineConfig({
    plugins: [
      react(),
      appShellRoutes(), // scans src/pages by default
    ],
  });
  ```

  Under the hood, the plugin:

  1. **Scans pages** - Finds `page.tsx` files in `src/pages` and builds a route tree
  2. **Generates virtual module** - Creates `virtual:app-shell-pages` with all discovered pages
  3. **Auto-injects pages** - Intercepts `@tailor-platform/app-shell` imports and wraps `AppShell` with `AppShell.WithPages(pages)`
  4. **Validates at build time** - Uses ts-morph AST analysis to validate `appShellPageProps`
  5. **Supports HMR** - Watches for page changes and triggers hot reload

  No manual wiring needed—just import `AppShell` as usual and pages are automatically available.

  ### Defining Pages

  ```tsx
  // src/pages/dashboard/page.tsx
  import type { AppShellPageProps } from "@tailor-platform/app-shell";

  const DashboardPage = () => <div>Dashboard</div>;

  DashboardPage.appShellPageProps = {
    meta: { title: "Dashboard" },
    guards: [authGuard],
  } satisfies AppShellPageProps;

  export default DashboardPage;
  ```

  ### Type-safe Routes (Optional)

  ```typescript
  // vite.config.ts
  appShellRoutes({ generateTypedRoutes: true });
  ```

  When enabled, the plugin generates `src/routes.generated.ts` containing:

  - `GeneratedRouteParams` type mapping all routes to their parameter types
  - `paths` helper with a type-safe `for()` method for building URLs
  - Module augmentation to register route types with app-shell

  ```tsx
  // Auto-generated: src/routes.generated.ts
  export type GeneratedRouteParams = {
    "/": {};
    "/dashboard": {};
    "/dashboard/orders/:id": { id: string };
  };
  export const paths = createTypedPaths<GeneratedRouteParams>();

  // Usage - TypeScript enforces correct params
  import { paths } from "./routes.generated";

  paths.for("/dashboard"); // ✓ OK
  paths.for("/dashboard/orders/:id", { id: "123" }); // ✓ OK → "/dashboard/orders/123"
  paths.for("/dashboard/orders/:id"); // ✗ Error: missing 'id'
  paths.for("/invalid-route"); // ✗ Error: route doesn't exist
  ```

  ### Breaking Change: Guard/Loader Cascade Behavior

  In the legacy `defineModule()`/`defineResource()` API, guards and loaders defined at the module level were automatically cascaded to all child resources. This automatic cascade behavior has been removed in both the legacy API and file-based routing—**guards and loaders are no longer automatically inherited**. Each resource or page must explicitly define its own guards and loaders.

  **Before (legacy API):**

  ```tsx
  defineModule({
    path: "/dashboard",
    guards: [authGuard], // Applied to all child resources automatically
    resources: [
      defineResource({ path: "/orders", element: <Orders /> }), // authGuard applied
      defineResource({ path: "/reports", element: <Reports /> }), // authGuard applied
    ],
  });
  ```

  **After (legacy API):**

  ```tsx
  defineModule({
    path: "/dashboard",
    guards: [authGuard],
    resources: [
      defineResource({
        path: "/orders",
        guards: [authGuard],
        element: <Orders />,
      }), // Must be explicitly defined
      defineResource({
        path: "/reports",
        guards: [authGuard],
        element: <Reports />,
      }), // Must be explicitly defined
    ],
  });
  ```

  Note: File-based routing, introduced in this release, also does not support guard/loader cascading. Each page must define its own guards and loaders explicitly:

  ```tsx
  // src/pages/dashboard/orders/page.tsx
  OrdersPage.appShellPageProps = {
    guards: [authGuard], // Must be explicitly defined
  } satisfies AppShellPageProps;

  // src/pages/dashboard/reports/page.tsx
  ReportsPage.appShellPageProps = {
    guards: [authGuard], // Must be explicitly defined
  } satisfies AppShellPageProps;
  ```

  **Rationale:** Explicit guard/loader definitions per resource/page improve code clarity and make it easier to understand the security requirements of each route at a glance.

  **Migration tip:** If you need the previous cascading behavior, compose your guards array explicitly:

  ```tsx
  // src/guards.ts
  export const requireAuth = [authGuard];
  export const requireAdmin = [authGuard, adminRoleGuard];

  // src/pages/dashboard/orders/page.tsx
  import { requireAuth } from "@/guards";

  OrdersPage.appShellPageProps = {
    guards: [...requireAuth, canViewOrders],
  } satisfies AppShellPageProps;

  // src/pages/admin/users/page.tsx
  import { requireAdmin } from "@/guards";

  UsersPage.appShellPageProps = {
    guards: [...requireAdmin],
  } satisfies AppShellPageProps;
  ```

  ## Breaking Change: Module without component requires guards

  As part of the ongoing effort to decouple navigation and routing (aligned with file-based routing), the automatic redirect behavior for modules without a `component` has been removed.

  Previously, a module without a `component` would automatically redirect to the first visible resource. However, in file-based routing, the resource hierarchy is determined ad-hoc by the vite-plugin based on directory structure, making this implicit redirect behavior inconsistent and unpredictable. To maintain consistency across both explicit and file-based routing, this behavior has been removed.

  If a module is defined without both `component` and `guards`, an error will be thrown at runtime. You must provide at least one of them.

  ```tsx
  // Before: automatic redirect to first visible resource
  defineModule({
    path: "reports",
    resources: [salesResource, usersResource],
  });

  // After: explicit redirect via guards
  defineModule({
    path: "reports",
    guards: [() => redirectTo("sales")],
    resources: [salesResource, usersResource],
  });

  // Error: defining a module without both component and guards will throw
  defineModule({
    path: "reports",
    resources: [salesResource, usersResource],
  }); // => throws an error
  ```

### Patch Changes

- 8c19779: Updated [react-hook-form](https://www.npmjs.com/package/react-hook-form) (^7.71.1 -> ^7.71.2)
- 50ddd5f: Updated [tailwind-merge](https://www.npmjs.com/package/tailwind-merge) (^3.4.0 -> ^3.5.0)
- 1338776: Updated [es-toolkit](https://www.npmjs.com/package/es-toolkit) (^1.41.0 -> ^1.44.0)
- Updated dependencies [e7fa8ec]
  - @tailor-platform/app-shell-vite-plugin@0.27.0

## 0.26.3

### Patch Changes

- 2170b9e: Updated [oauth4webapi](https://www.npmjs.com/package/oauth4webapi) (^3.8.3 -> ^3.8.5)
- 5aef4ad: Update auth-public-client to 0.4.1
- 18f9b66: Updated [react-hook-form](https://www.npmjs.com/package/react-hook-form) (^7.54.2 -> ^7.71.1)

## 0.26.2

### Patch Changes

- 7fee07a: Updated [@tanstack/react-table](https://www.npmjs.com/package/@tanstack/react-table) (^8.21.2 -> ^8.21.3)

## 0.26.1

### Patch Changes

- 3fe975b: Fix content area layout to properly fill remaining space

  Added `flex-1` and `min-h-0` to the content wrapper in SidebarLayout, allowing child pages to use `h-full` or `flex-1` to fill the remaining space after the header/breadcrumb. This eliminates the need for hacky `calc(100dvh - Xrem)` workarounds.

  Also added `overflow-hidden` to the sidebar-wrapper to enable proper scrolling within nested containers (e.g., kanban board lanes).

## 0.26.0

### Minor Changes

- 72bbcb6: Replace `@tailor-platform/auth-browser-client` with `@tailor-platform/auth-public-client` and add Suspense support

  ## Motivation

  The previous authentication implementation using `@tailor-platform/auth-browser-client` relied on HTTPOnly cookie-based session management. This caused authentication failures on browsers with strict privacy protections, particularly Safari with its Intelligent Tracking Prevention (ITP) feature, and Brave with its similar tracking prevention mechanisms. These browsers block or restrict cross-site cookies, which prevented the HTTPOnly cookies from being stored and sent properly, causing authentication to fail silently or users to be logged out unexpectedly.

  To address this cross-browser compatibility issue, we have migrated to `@tailor-platform/auth-public-client`, which uses DPoP (Demonstrating Proof of Possession) token binding with IndexedDB storage instead of cookies. This approach works reliably across all major browsers (including Safari 14+ and Brave) regardless of their privacy settings.

  ## Key Changes

  - **Cross-browser Compatibility**: Works reliably on Safari, Brave, and other browsers with strict privacy settings
  - **Suspense Support**: Added `useAuthSuspense` hook for React Suspense integration
  - **Module-level Client**: Auth client can now be created at module level and shared across the app

  ## Breaking Changes

  The underlying authentication package has been replaced with `@tailor-platform/auth-public-client` v0.3.1, which uses DPoP (Demonstrating Proof of Possession) token binding.

  ### AuthProvider API Changes

  - `AuthProvider` now requires a `client` prop created with `createAuthClient` from `@tailor-platform/app-shell`
  - The `apiEndpoint` prop has been removed - the client automatically uses the `appUri` provided during creation
  - You must use the wrapped `createAuthClient` from `@tailor-platform/app-shell` (not the original from `@tailor-platform/auth-public-client`)

  ### Hook Return Value Changes

  - **`useAuth`**: Now returns `{ isAuthenticated, error, isReady, login, logout, checkAuthStatus }` directly instead of `{ authState, ... }`
  - **`useAuthSuspense`**: Returns `{ isAuthenticated, error, login, logout, checkAuthStatus }` (no `isReady` since Suspense handles loading)

  ### Removed Exports

  - `DefaultUser` and `AuthRegister` types are no longer exported
  - `user` property removed from `AuthState` (see "Removed: Built-in User Fetching" below)

  ### Removed: Built-in User Fetching (meQuery)

  The previous implementation fetched user information internally using a simple `fetch` call to the `/query` endpoint. This design had several issues:

  1. **Caching conflicts**: When applications use GraphQL client libraries (urql, Apollo, etc.) with sophisticated caching mechanisms, having a separate internal fetch for user data creates inconsistencies and bypasses the cache.
  2. **Inflexibility**: Applications couldn't customize the user query or integrate it with their existing data fetching patterns.
  3. **Mixed responsibilities**: The auth provider was handling both authentication AND user data fetching, which are separate concerns.

  **The new design focuses solely on authentication responsibilities:**

  - Token management (access tokens, refresh tokens)
  - Login/logout flows
  - OAuth callback handling
  - Authentication state (`isAuthenticated`, `error`, `isReady`)

  **User information should now be fetched by your application** using your preferred GraphQL client library, which gives you:

  - Full control over caching behavior
  - Ability to customize the user query
  - Consistent data fetching patterns across your app
  - Better integration with your existing data layer

  ## Migration Guide

  ### Before (v0.22.0 and earlier)

  ```tsx
  import { AuthProvider, useAuth } from "@tailor-platform/app-shell";

  function App() {
    return (
      <AuthProvider
        apiEndpoint="https://xyz.erp.dev"
        clientId="your-client-id"
        redirectUri="https://your-app.com"
      >
        <MyComponent />
      </AuthProvider>
    );
  }

  function MyComponent() {
    const { authState, login, logout } = useAuth();

    if (authState.isLoading) return <div>Loading...</div>;
    if (!authState.isAuthenticated)
      return <button onClick={login}>Log In</button>;

    // User was available from authState
    return <div>Welcome, {authState.user?.email}!</div>;
  }
  ```

  ### After (v0.23.0+)

  ```tsx
  import {
    createAuthClient,
    AuthProvider,
    useAuth,
  } from "@tailor-platform/app-shell";

  // Create auth client outside component (module level)
  const authClient = createAuthClient({
    clientId: "your-client-id",
    appUri: "https://xyz.erp.dev",
    redirectUri: "https://your-app.com", // optional, defaults to window.location.origin
  });

  function App() {
    return (
      <AuthProvider client={authClient}>
        <MyComponent />
      </AuthProvider>
    );
  }

  function MyComponent() {
    // New: properties returned directly (not nested in authState)
    const { isAuthenticated, isReady, login, logout } = useAuth();

    if (!isReady) return <div>Loading...</div>;
    if (!isAuthenticated) return <button onClick={login}>Log In</button>;

    // User info should now be fetched separately using your GraphQL client
    return <UserProfile />;
  }

  // Fetch user info with your GraphQL client (e.g., urql)
  function UserProfile() {
    const [{ data }] = useQuery({ query: ME_QUERY });
    return <div>Welcome, {data?.me?.email}!</div>;
  }
  ```

  ## Usage Examples

  ### Basic Authentication

  ```tsx
  import {
    createAuthClient,
    AuthProvider,
    useAuth,
  } from "@tailor-platform/app-shell";

  const authClient = createAuthClient({
    clientId: "your-client-id",
    appUri: "https://xyz.erp.dev",
  });

  function App() {
    return (
      <AuthProvider client={authClient}>
        <MyComponent />
      </AuthProvider>
    );
  }

  function MyComponent() {
    const { isAuthenticated, isReady, login, logout } = useAuth();

    if (!isReady) return <div>Loading...</div>;
    if (!isAuthenticated) return <button onClick={login}>Log In</button>;

    return (
      <div>
        <p>Authenticated!</p>
        <button onClick={logout}>Log Out</button>
      </div>
    );
  }
  ```

  ### With Suspense

  ```tsx
  import { Suspense } from "react";
  import {
    createAuthClient,
    AuthProvider,
    useAuthSuspense,
  } from "@tailor-platform/app-shell";

  const authClient = createAuthClient({
    clientId: "your-client-id",
    appUri: "https://xyz.erp.dev",
  });

  function App() {
    return (
      <AuthProvider client={authClient}>
        <Suspense fallback={<div>Loading authentication...</div>}>
          <ProtectedContent />
        </Suspense>
      </AuthProvider>
    );
  }

  function ProtectedContent() {
    // isReady is guaranteed to be true here (Suspense handles loading)
    const { isAuthenticated, login, logout } = useAuthSuspense();

    if (!isAuthenticated) {
      return <button onClick={login}>Log In</button>;
    }

    return (
      <div>
        <p>Authenticated!</p>
        <button onClick={logout}>Log Out</button>
      </div>
    );
  }
  ```

  ### Initializing GraphQL Client with Auth Headers

  The new API makes it easy to share the auth client between `AuthProvider` and your GraphQL client, with less duplication:

  ```tsx
  import { createAuthClient, AuthProvider } from "@tailor-platform/app-shell";
  import { createClient, Provider } from "urql";

  // Create auth client at module level
  const authClient = createAuthClient({
    clientId: "your-client-id",
    appUri: "https://api.example.com",
  });

  // Create urql client - no need to repeat the URL!
  const urqlClient = createClient({
    url: `${authClient.getAppUri()}/query`,
    fetchOptions: async () => {
      // Simplified: no need to pass URL again
      const headers = await authClient.getAuthHeadersForQuery();
      return { headers };
    },
  });

  function App() {
    return (
      <AuthProvider client={authClient}>
        <Provider value={urqlClient}>
          <YourAppComponents />
        </Provider>
      </AuthProvider>
    );
  }
  ```

  ### Fetching User Information

  Since user fetching is no longer built-in, here's a recommended pattern:

  ```tsx
  import { useQuery, gql } from "urql";
  import { useAuth } from "@tailor-platform/app-shell";

  const ME_QUERY = gql`
    query Me {
      me {
        id
        email
        name
      }
    }
  `;

  function UserProfile() {
    const { isAuthenticated } = useAuth();
    const [{ data, fetching }] = useQuery({
      query: ME_QUERY,
      pause: !isAuthenticated, // Don't fetch if not authenticated
    });

    if (fetching) return <div>Loading user...</div>;
    if (!data?.me) return <div>Not logged in</div>;

    return <div>Welcome, {data.me.name}!</div>;
  }
  ```

## 0.25.0

### Minor Changes

- 6ff1478: Export `useToast` hook

  `useToast` is just a hook that returns [sonner](https://sonner.emilkowal.ski/).

### Patch Changes

- 10b521d: Fix module redirect to skip hidden resources

  When a module has no `component` and redirects to its first resource, the redirect now correctly skips resources that are hidden by guards. If all resources are hidden, the module itself returns a 404.

  - Redirects to the first visible (non-hidden) resource instead of always redirecting to the first resource
  - Returns 404 when all resources in the module are hidden by guards

## 0.24.0

### Minor Changes

- ae8f732: Add `t.dynamic()` method for resolving i18n labels with dynamic keys

  The `useT` hook now returns a function with a `dynamic` method that allows resolving labels with runtime-constructed keys:

  ```tsx
  const t = labels.useT();

  const employeeType = "STAFF";
  t.dynamic(`employees.${employeeType}`, "Unknown"); // Returns the label or "Unknown" if not found
  ```

- 193afe9: Make `component` optional in `defineModule`

  - `defineModule` now accepts an optional `component` prop
  - When `component` is omitted, the module acts as a container for resources and automatically redirects to the first resource
  - `menuItemClickable` is set to `false` for modules without a component

  ```tsx
  // With component - renders the component at /dashboard
  defineModule({
    path: "dashboard",
    component: () => <DashboardPage />,
    resources: [...]
  });

  // Without component - redirects /reports to /reports/sales
  defineModule({
    path: "reports",
    resources: [
      defineResource({ path: "sales", ... }),
      defineResource({ path: "users", ... }),
    ]
  });
  ```

- 617c1ac: ## Route Guards and Context Data

  This release introduces a new route guards system and custom context data support, replacing the previous `accessControl` API.

  ### Motivation

  #### Route Guards

  Inspired by Angular Route Guards, this feature introduces a middleware-like pattern for route access control.

  - **Composable**: Guards can be combined in an array, promoting separation of concerns and reusability
  - **Semantic Constraints**: Guard results are limited to `pass`, `hidden`, or `redirect`, making behavior predictable and explicit
  - **Reusable**: Define guards once and share them across multiple routes

  #### Context Data

  Provides a type-safe dependency injection mechanism for passing data from the application root to guards and components.

  - **Type-Safe**: Module augmentation ensures `contextData` is fully typed throughout the application
  - **Centralized**: Manage API clients, user state, and feature flags in one place
  - **Testable**: Easy to mock and inject different contexts for testing

  ### Breaking Changes

  - **`accessControl` is replaced by `guards`**: The `accessControl` option in `defineModule` and `defineResource` has been replaced with a more flexible `guards` array.
  - **`RedirectConfig` and `redirectToResource` are removed**: Use `guards` with `redirectTo()` instead.

  ### New Features

  #### 1. Route Guards

  Guards are functions that control access to routes. They are executed in order, and the first non-`pass` result stops the chain.

  ```tsx
  import {
    defineResource,
    pass,
    hidden,
    redirectTo,
    type Guard,
  } from "@tailor-platform/app-shell";

  // Reusable guards
  const requireAuth: Guard = ({ context }) => {
    if (!context.currentUser) {
      return redirectTo("/login");
    }
    return pass();
  };

  const requireAdmin: Guard = ({ context }) => {
    if (context.currentUser.role !== "admin") {
      return hidden(); // Shows 404
    }
    return pass();
  };

  // Use guards in resource definition
  export const adminResource = defineResource({
    path: "admin/users/:id",
    component: AdminUserPage,
    guards: [
      requireAuth,
      requireAdmin,
      async ({ params, context }) => {
        // Check organization access
        const user = await context.apiClient.getUser(params.id);
        if (user.orgId !== context.currentUser.orgId) {
          return hidden();
        }
        return pass();
      },
    ],
  });
  ```

  #### 2. Custom Context Data

  Pass arbitrary data through `AppShellProps` and access it from guards and components.

  **Step 1: Define your context data type using module augmentation**

  ```typescript
  // types.d.ts
  declare module "@tailor-platform/app-shell" {
    interface AppShellRegister {
      contextData: {
        apiClient: ApiClient;
        currentUser: User | null;
        featureFlags: {
          enableNewUI: boolean;
        };
      };
    }
  }
  ```

  **Step 2: Pass context data to AppShell**

  ```tsx
  // App.tsx
  import { AppShell } from "@tailor-platform/app-shell";

  function App() {
    const apiClient = useApiClient();
    const currentUser = useCurrentUser();
    const featureFlags = useFeatureFlags();

    return (
      <AppShell
        modules={modules}
        contextData={{
          apiClient,
          currentUser,
          featureFlags,
        }}
      />
    );
  }
  ```

  **Step 3: Access context data in guards**

  ```tsx
  const myGuard: Guard = ({ context }) => {
    // `context` is fully typed based on your AppShellRegister
    if (context.featureFlags.enableNewUI) {
      return redirectTo("/new-dashboard");
    }
    return pass();
  };
  ```

  **Step 4: Access context data in components**

  ```tsx
  import { useAppShell } from "@tailor-platform/app-shell";

  function MyComponent() {
    const { contextData } = useAppShell();

    return <div>Welcome, {contextData.currentUser?.name}</div>;
  }
  ```

  ### Migration Guide

  **Before (accessControl):**

  ```tsx
  defineResource({
    path: "admin",
    component: AdminPage,
    accessControl: async ({ params }) => {
      const hasAccess = await checkAccess(params.id);
      return hasAccess ? { state: "visible" } : { state: "hidden" };
    },
  });
  ```

  **After (guards):**

  ```tsx
  defineResource({
    path: "admin",
    component: AdminPage,
    guards: [
      async ({ params }) => {
        const hasAccess = await checkAccess(params.id);
        return hasAccess ? pass() : hidden();
      },
    ],
  });
  ```

  **Before (redirectToResource):**

  ```tsx
  defineModule({
    path: "dashboard",
    component: redirectToResource("dashboard/overview"),
    resources: [...],
  });
  ```

  **After (guards with redirectTo):**

  ```tsx
  defineModule({
    path: "dashboard",
    component: () => null,
    guards: [() => redirectTo("dashboard/overview")],
    resources: [...],
  });
  ```

  ### New Exports

  - `Guard` - Guard function type
  - `GuardContext` - Context passed to guards (`params`, `searchParams`, `signal`, `context`)
  - `GuardResult` - Result type (`pass`, `hidden`, or `redirect`)
  - `pass()` - Helper to allow access
  - `hidden()` - Helper to deny access (404)
  - `redirectTo(path)` - Helper to redirect
  - `AppShellRegister` - Interface for module augmentation
  - `ContextData` - Inferred context data type

### Patch Changes

- 42daf85: Updated [react-dom](https://www.npmjs.com/package/react-dom) (^19.2.1 -> ^19.2.4)

## 0.23.0

### Minor Changes

- 3f42257: Add Layout component for responsive column layouts

  - `Layout` - Responsive column layout component with automatic responsive behavior
  - `Layout.Column` - Sub-component for wrapping individual column content
  - Support for 1, 2, and 3 column layouts with automatic responsive stacking
  - Optional `title` and `actions` props for built-in header with action buttons

  ```tsx
  import { Layout } from "@tailor-platform/app-shell";

  // Basic 2 Column Layout
  <Layout columns={2}>
    <Layout.Column>Main content</Layout.Column>
    <Layout.Column>Side panel</Layout.Column>
  </Layout>

  // With header title and action buttons
  <Layout
    columns={2}
    title="Page Title"
    actions={[
      <Button key="cancel" variant="secondary">Cancel</Button>,
      <Button key="save">Save</Button>,
    ]}
  >
    <Layout.Column>...</Layout.Column>
    <Layout.Column>...</Layout.Column>
  </Layout>
  ```

## 0.22.0

### Minor Changes

- b09e30d: Add DescriptionCard component for ERP document display

  - `DescriptionCard` - Card component for structured key-value information
  - `Badge` - Status badge component with semantic variants (success, warning, error, etc.)
  - 7 field types: text, badge, money, date, link, address, reference
  - Text truncation with tooltip: `meta: { truncateLines: 2 }`
  - Badge values auto-converted to sentence case (e.g., "CONFIRMED" → "Confirmed")
  - Responsive grid layout (4 → 3 → 2 → 1 columns)

  ```tsx
  import { DescriptionCard } from "@tailor-platform/app-shell";

  <DescriptionCard
    data={order}
    title="Order Summary"
    fields={[
      {
        key: "status",
        label: "Status",
        type: "badge",
        meta: { badgeVariantMap: { CONFIRMED: "outline-success" } },
      },
      { type: "divider" },
      { key: "note", label: "Notes", meta: { truncateLines: 2 } },
    ]}
  />;
  ```

## 0.21.1

### Patch Changes

- bc08996: Updated [@radix-ui/react-navigation-menu](https://www.npmjs.com/package/@radix-ui/react-navigation-menu) (^1.2.5 -> ^1.2.14)

## 0.21.0

### Minor Changes

- 32f0c81: `accessControl` is introduced as the unified way to hide modules or resources when a feature flag or permission is missing.

  ```tsx
  // Example: permission-gated reports module
  export const reportsModule = defineModule({
    // ...
    accessControl: async ({ signal }) => {
      const ok = await fetch("/api/me/permissions?scope=reports", {
        signal,
      }).then((r) => r.ok);
      return { state: ok ? "visible" : "hidden" };
    },
  });

  // Example: resource-level access control
  const reportsListResource = defineResource({
    // ...
    accessControl: () => ({ state: "hidden" }),
  });

  // Example: rollout by tenant tier.
  const billingModule = defineModule({
    // ...
    accessControl: async () => {
      const plan = await getCurrentTenantPlan();
      return { state: plan === "enterprise" ? "visible" : "hidden" };
    },
  });
  ```

## 0.20.1

### Patch Changes

- 2418378: Improve CommandPalette UI with hierarchical path display

  - Display module/resource hierarchy as breadcrumb format (e.g., "Dashboard > Analytics")
  - Widen the dialog width for better readability
  - Show URL path below the breadcrumb in smaller text

- fb7e114: Updated [@radix-ui/react-collapsible](https://www.npmjs.com/package/@radix-ui/react-collapsible) (^1.1.3 -> ^1.1.12)

## 0.20.0

### Minor Changes

- 1a2ee08: Add `CommandPalette` component for quick page navigation.

  The CommandPalette provides a keyboard-driven interface (Cmd+K / Ctrl+K) for searching and navigating between pages in your application. It automatically collects navigable routes from your module definitions and supports both English and Japanese locales.

  ## Features

  - Global keyboard shortcut: `Cmd+K` (Mac) / `Ctrl+K` (Windows)
  - Fuzzy search by page title or path
  - Keyboard navigation with arrow keys and Enter

  ## Usage

  The `CommandPalette` component is designed to be used within an `AppShell` context. It automatically reads module configurations and provides navigation capabilities.

  ```tsx
  import {
    AppShell,
    CommandPalette,
    SidebarLayout,
  } from "@tailor-platform/app-shell";

  const App = () => (
    <AppShell modules={modules} locale="en">
      <>
        <SidebarLayout />
        <CommandPalette />
      </>
    </AppShell>
  );
  ```

### Patch Changes

- d680b83: Updated [oauth4webapi](https://www.npmjs.com/package/oauth4webapi) (^3.8.1 -> ^3.8.3)
- e6020ae: Updated [lucide-react](https://www.npmjs.com/package/lucide-react) (^0.487.0 -> ^0.562.0)
- cda3d85: Updated [@radix-ui/react-popover](https://www.npmjs.com/package/@radix-ui/react-popover) (^1.1.6 -> ^1.1.15)
- 7fcc21c: Updated [@radix-ui/react-tooltip](https://www.npmjs.com/package/@radix-ui/react-tooltip) (^1.1.8 -> ^1.2.8)

## 0.19.0

### Minor Changes

- 1833c9c: Replace `BuiltinIdPAuthProvider` with new `AuthProvider` using `@tailor-platform/auth-browser-client`.

  The previous `BuiltinIdPAuthProvider` only supported authentication with Tailor Platform's built-in IdP system. With the new `AuthProvider` powered by `@tailor-platform/auth-browser-client`, you can now authenticate with any IdP configured in Tailor Platform's Auth service (e.g., Google, Okta, Auth0, etc.).

  # New APIs

  ## Component

  **`AuthProvider`** - New props:

  - `meQuery`: Custom GraphQL query to fetch the current authenticated user. If you override `AuthRegister["user"]`, make sure to have the fields match your custom user type.
  - `autoLogin`: Enable automatic login on initialization
  - `guardComponent`: Component to render while loading or unauthenticated

  ## Hook

  **`useAuth`** - New returns:

  - `authState`: Current auth state (`isLoading`, `isAuthenticated`, `user`)
  - `checkAuthStatus()`: Manually verify authentication status
  - `handleCallback()`: Handle OAuth callback

  ## Extending User Type with type safety

  By default, `authState.user` returned from `useAuth()` has the `DefaultUser` type, which includes the following fields:

  ```ts
  type DefaultUser = {
    id: string;
    email: string;
    name: string;
  };
  ```

  If your application needs additional user fields (e.g., roles, organization info, custom attributes), you can extend the user type using TypeScript's **module augmentation** feature. This ensures full type safety when accessing user properties throughout your application.

  ### Step 1: Define your custom user type

  Use the `AuthRegister` interface to declare your extended user type. This interface uses declaration merging to override the default user type globally.

  ```tsx
  // types/auth.d.ts (or any .ts/.tsx file in your project)
  declare module "@tailor-platform/app-shell" {
    interface AuthRegister {
      user: DefaultUser & {
        roles: Array<string>;
        organizationId: string;
        // Add any other custom fields your API returns
      };
    }
  }
  ```

  ### Step 2: Provide a matching `meQuery`

  The `meQuery` prop defines the GraphQL query used to fetch the authenticated user. **The fields in your query must match the fields defined in your custom user type.**

  ```tsx
  import {
    AppShell,
    AuthProvider,
    SidebarLayout,
  } from "@tailor-platform/app-shell";

  const App = () => (
    <AppShell>
      <AuthProvider
        apiEndpoint="..."
        clientId="..."
        meQuery={`
          query {
            me {
              id
              email
              name
              roles
              organizationId
            }
          }
        `}
      >
        <SidebarLayout />
      </AuthProvider>
    </AppShell>
  );
  ```

  ### Step 3: Access typed user data

  After the above setup, `authState.user` will be fully typed with your custom user type:

  ```tsx
  import { useAuth } from "@tailor-platform/app-shell";

  const MyComponent = () => {
    const { authState } = useAuth();

    // TypeScript knows these properties exist
    console.log(authState.user.roles); // Array<string>
    console.log(authState.user.organizationId); // string
    console.log(authState.user.email); // string (from DefaultUser)

    // ...
  };
  ```

  > **Note:** If you don't need custom user fields, you can skip this setup entirely. The default `meQuery` fetches `id`, `email`, and `name` automatically.

  # Migration

  Key changes:

  - `BuiltinIdPAuthProvider` is removed. Use `AuthProvider` instead.
  - `useBuiltinIdpAuth` is removed. Use `useAuth` instead.
  - Utility functions (`buildAuthorizationUrl`, `exchangeCodeForToken`, `prepareLogin`, `handleOAuthCallback`) are no longer exported.

  ```tsx
  // Before
  import {
    BuiltinIdPAuthProvider,
    useBuiltinIdpAuth,
  } from "@tailor-platform/app-shell";

  <BuiltinIdPAuthProvider apiEndpoint="..." clientId="...">
    {children}
  </BuiltinIdPAuthProvider>;

  const { login, logout } = useBuiltinIdpAuth();

  // After
  import { AuthProvider, useAuth } from "@tailor-platform/app-shell";

  <AuthProvider
    apiEndpoint="..."
    clientId="..."
    guardComponent={() => <Loading />}
  >
    {children}
  </AuthProvider>;

  const { login, logout, authState } = useAuth();
  ```

## 0.18.0

### Minor Changes

- 91bfc1f: Add `defineI18nLabels` function for internationalization support.

  `defineI18nLabels` defines internationalization labels for multiple locales with `en` as the required default locale, and returns an object with:

  - `useT`: A hook to get the translated label resolver function for use in React components
  - `t`: A function to get a `LocalizedString` for a specific label key, useful for `meta.title` in module/resource definitions

  Labels can be either static strings or dynamic functions that take props.

  ### Usage

  Define your i18n labels and export the returned `useT` hook:

  ```tsx
  // i18n-labels.ts
  import { defineI18nLabels } from "@tailor-platform/app-shell";

  export const labels = defineI18nLabels({
    en: {
      welcome: "Welcome to our app",
      greeting: (args: { name: string }) => `Hello, ${args.name}!`,
    },
    ja: {
      welcome: "アプリへようこそ",
      greeting: (args: { name: string }) => `こんにちは、${args.name}さん！`,
    },
  });

  // Export useT hook from the returned object
  export const useT = labels.useT;
  ```

  Use `useT` in components:

  ```tsx
  import { useT } from "./i18n-labels";

  const MyComponent = () => {
    const t = useT();

    return (
      <div>
        {/* Static label */}
        {t("welcome")}

        {/* Dynamic label with props (type-safe) */}
        {t("greeting", { name: "John" })}
      </div>
    );
  };
  ```

  Use `labels.t()` in resource definitions:

  ```tsx
  import { defineResource } from "@tailor-platform/app-shell";
  import { labels } from "./i18n-labels";

  const resource = defineResource({
    path: "example",
    meta: {
      // Static label
      title: labels.t("welcome"),
      // Dynamic label with props bound at definition time
      // title: labels.t("greeting", { name: "User" }),
    },
    component: ExampleComponent,
  });
  ```

- 096eb28: Add browser language detection to decide AppShell locale configuration

### Patch Changes

- d9e4e7c: Use vite as bundler

## 0.17.1

### Patch Changes

- 0cdda8f: Fix breadcrumb segment parsing

## 0.17.0

### Minor Changes

- 8092240: Deprecate `contentBorder` style prop
- 8092240: Flatten `configurations` key in AppShell component for simplicity
- 8092240: Rename `SidebarLayoutContainer` to `SidebarLayout`

## 0.16.0

### Minor Changes

- 9e0c17c: `Link` and `useNavigate` destinations should now be provided without the app's base-path prefix; the router applies the scope for you.

  ```tsx
  // basePath === "admin"

  // Before
  <Link to="/admin/dashboard" />;
  navigate("/admin/settings");

  // After
  <Link to="/dashboard" />;
  navigate("/settings");
  ```

### Patch Changes

- 9e0c17c: Remove next.js from peerDependecies

## 0.15.0

### Minor Changes

- 5b02e8a: Remove the implicit `/resources` prefix from generated module and resource routes.

  Consumers should update any hardcoded URLs and expectations to match the new base path structure.

### Patch Changes

- f34af20: Correct `AppShellProps` to accept `configurations.settingsResources` with the proper typing and remove the obsolete `configurations.settingsModules` prop.

  ```tsx
  <AppShell
    configurations={{
      modules,
      settingsResources: [settingsResource],
    }}
  >
    <SidebarLayoutContainer />
  </AppShell>
  ```

- f34af20: Accessing "/settings" path without settings resources will now go 404

  Previously, it gets runtime error caused by out-of-index array access

## 0.14.1

### Patch Changes

- 1cdd5e1: Update depepdencies for security vulnerabilities

## 0.14.0

### Minor Changes

- ca82334: Add configurable error boundaries
  - Add default error boundary that auto-applies to all routes
  - Support custom error boundaries at global, module, and resource levels
  - Add catch-all route for 404 handling

### Patch Changes

- 0a24505: Make `redirectUri` in `BuiltinIdPAuthProvider` optional

  It internally has been fallen back into `window.location.origin`, so should not be required for user experience

- 0a24505: Rename `idpEndpoint` prop in `BuiltinIdPAuthProvider` to `apiEndpoint` to properly tell what it expects to get from users.

## 0.13.0

### Minor Changes

- ec61cab: Add `redirectToResource` helper for declarative module redirection. Modules can now redirect to resources using `component: redirectToResource("path/to/resource")` instead of rendering a component. Redirection is handled efficiently via React Router loaders, avoiding unnecessary component rendering.

  **Example:**

  ```tsx
  import { defineModule, redirectToResource } from "@tailor-platform/app-shell";

  // Redirect to a resource instead of rendering a component
  export const dashboardModule = defineModule({
    path: "dashboard",
    component: redirectToResource("dashboard/overview"),
    resources: [overviewResource, analyticsResource],
  });

  // Also works for AppShell root component
  const appShellConfig: AppShellProps = {
    configurations: {
      rootComponent: redirectToResource("dashboard/overview"),
      modules: [dashboardModule],
    },
  };
  ```

  **Breaking Change**: `defaultResourceRedirectPath` prop in `defineModule` function is removed to keep API consistent. Use `redirectToResource` helper function instead.

### Patch Changes

- 35ae2eb: Promote Omakase-IMS Auth Patterns to AppShell

## 0.12.0

### Minor Changes

- 34715de: Add `rootComponent` prop in AppShell configuration

  The prop is expected to be used for overriding the root page in AppShell to show user-defined page like personalized dashboard, customized onboarding instruction, or something.

  ## Example

  ```tsx
  import {
    AppShell,
    AppShellProps,
    SidebarLayoutContainer,
  } from "@tailor-platform/app-shell";
  import { exampleModule } from "./resource/example";

  const App = () => {
    const appShellConfig: AppShellProps = {
      title: "AppShell",
      configurations: {
        modules: [exampleModule],

        /*
         * NEW: a prop to give a component to override the root page
         *
         * If nothing given, the default empty page would still be shown.
         * Use `useEffect` + `useNavigate` when initial page redirection is needed.
         */
        rootComponent: () => <div>Custom Root Component</div>,
      },
    };

    return (
      <AppShell {...appShellConfig}>
        <SidebarLayoutContainer />
      </AppShell>
    );
  };
  ```

### Patch Changes

- 58ed4a1: Add astw prefix to sr-only

## 0.11.1

### Patch Changes

- 5315366: Settings Modules

## 0.11.0

### Minor Changes

- 0c6312c: Module component can access module resources

### Patch Changes

- 225b4fd: Module component should be able to access the module's subResources

## 0.10.0

### Minor Changes

- af40df7: Add isLoading

### Patch Changes

- 675413d: Add isLoading to `BuiltinIdPAuthProvider`

## 0.9.4

### Patch Changes

- 93add79: Add logout function for BuiltinIdpAuthProvider

## 0.9.3

### Patch Changes

- f7a6fc6: Make redirect URI configurable in BuiltinIdPAuthProvider

## 0.9.2

### Patch Changes

- a33a031: Update packages

## 0.9.1

### Patch Changes

- 7fb8e40: - Force render on clientside to remove SSR console and node errors
  - Remove console error for nested buttons in DOM
  - Return `resolvedTheme` from `useTheme` hook to get the true theme to use when `system` theme is used

## 0.9.0

### Minor Changes

- 1ad6b3b: - Support module definition without a module-level component

  This can be done by providing a `defaultResourceRedirectPath` prop instead of a `component` in the `defineModule` call

## 0.8.2

### Patch Changes

- bbb2740: Support dynamic breadcrumb segment titles

## 0.8.1

### Patch Changes

- cbd605f: - Add `astw` prefix to tailwind classes to avoid global namespace clashes with consumer applications
  - Update padding around main content area

## 0.8.0

### Minor Changes

- b3c8e76: - Updates to Tailwind styles including classnames. `theme.css` is now exported for inclusion in consumer application tailwind `globals.css`
  - `defineResource`'s `meta.contentBorder` property now defaults to `false` if not provided
  - Removed the inset shadow for the sidebar-layout, and added a visual separator border to the sidebar
  - Move the sidebar icon inside the sidebar as per latest designs
  - Sidebar and Breadcrumb trail links now use react-router Link to ensure clientside navigation, if react-router context exists. (⚠️ Note this is untested in a non-react-router setting)

## 0.7.0

### Minor Changes

- 00ca998: Updates the style definition to bring over the class name and colours/other styles from frontend-platform-services: Console

  This file was used as a reference
  https://github.com/tailor-inc/platform-frontend-services/blob/main/apps/console/src/app/globals.css

  Todo in future: have these defined in just one place so we can use a centralised definition as base styles for multiple platforms

## 0.6.0

### Minor Changes

- c857b7e: Adds support for consumer applications to customize the UI

  - Customize icon for module:

    Optionally include an `icon` property within the defineModule meta property to render a custom icon, rather than using the default Table one.

    ```tsx
    defineModule({
    path: modulePath,
    component: ModulePageComponent,
    meta: {
        title: "Module Title",
        icon: <IconComponent />,
    },
    resources: [...],
    });
    ```

  - Make the content area border optional

    Removes the border around the content area if contentBorder is specified as `false`. (It defaults to true if unspecified)

    ```tsx
    defineResource({
      path: resourcePath,
      component: resourceComponent,
      meta: { contentBorder: false },
    });
    ```

  - Exports useTheme for consumers to get access to the theme being tracked by AppShell

    `import { useTheme } from "@tailor-platform/app-shell";`

## 0.5.0

### Minor Changes

- e9c56ae: Dark mode toggle
- 22fa03f: Design tweak: use built-in sidebar inset
- 54d8418: Fix breadcrumb labels

## 0.4.0

### Minor Changes

- 81cfb8c: Resource components can access title through props

  The value given to `meta.title` in a resource was rendered as the page title automatically, but this behaviour is removed by this change.

  Instead of that, the page title can be accessible through props given to the resoure component for more layout flexibility.

  ```tsx
  import {
    defineResource,
    ResourceComponentProps,
  } from "@tailor-platform/app-shell";

  const Page = (pageProps: ResourceComponentProps) => (
    <div>
      <h2 className="font-bold">{pageProps.title}</h2>
      <p className="pt-4">This is a page content</p>
    </div>
  );

  export const customPageResource = defineResource({
    path: "custom-page",
    component: Page,
    meta: {
      title: "Custom Page",
      category: "Examples",
    },
  });
  ```

- 2ce10bc: Module is a concept that groups multiple resources as a root.

  AppShell configuration accepts modules instead of resources with this change.

  ```diff
  <AppShell
    configurations={{
  -   resources: [someModule]
  +   modules: [someModule]
    }}
    {...otherProps}
  />
  ```

  Modules are defined with `defineModule` function, and it has `resources` property to give the child resources.

  ```tsx
  import { defineModule, defineResource } from "@tailor-platform/app-shell";

  const customPageModuleResource = defineResource({
    path: "sub",
    component: () => <p>This is a resource page</p>,
  });

  export const customPageModule = defineModule({
    path: "custom-page",
    component: () => <p>This is a module page</p>,
    resources: [customPageModuleResource],
  });
  ```

  A resource can also have multiple nested resources as deeply as needed recursively. `defineSubResource` function is oboleted.

  As of UI behaviour, the navigation shows only the first level of resources as sub items for the group that is a module.

## 0.3.0

### Minor Changes

- e724cd1: Upgrade tailwindcss to v4

## 0.2.0

### Minor Changes

- 22dc68c: Up until this release, AppShell did not support nested routes due to its limited routing implementation, but now it internally integrates react-router to support nested routes.

  It allows AppShell to be working as a standalone React application as well. A new app example that uses Vite instead of Next.js is added under `examples/vite-app`.

  AppShell is still usable as embedded Next.js route by levereging optional catch-all routes, but that's just an auxiliary interface.

  ### New functions

  To support nested routes, the following changes on functions to define resrouces are applied:

  #### `defineResource`

  A function to use the root-level resource that expects `title` and `category` as navigation metadata.

  ```tsx
  defineResource({
    path: "custom-page",
    component: () => <p>This is a custom page</p>,

    // Meta information
    meta: {
      title: "Custom Page",
      category: "Example",
    },
  });
  ```

  Behaviour on navigation UI: only the pages defined with `defineResource` function are the shown in navigation UI like sidebar items.

  #### `defineSubResource`

  A function to use the sub-level resource that expects only `title` as navigation metadata

  ```tsx
  defineResource({
    path: "custom-page",

    /*
     * (omitted...)
     */

    /*
     * Subresources works as the nested routes to the parent resource
     * Here defines the following two routes:
     * - /custom-page/sub-page
     * - /custom-page/sub-page/:id
     */
    subResources: [
      // Static route
      defineSubResource({
        path: "sub-page",
        component: () => (
          <p>This is a sub page</p>
        ),
        meta: {
          title: "Sub Page"
        }
      }),

      // Dynamic route
      defineSubResource({
        path: "sub-page/:id"
        component: () => (
          <p>This is is a sub page with dynamic parameter</p>
        )
      })
    ]
  })
  ```

  `defineSubResource` also accepts `subResources` as well to have nested children routes as many as you want.

## 0.1.0

### Minor Changes

- a9043b1: Initial release
