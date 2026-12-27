---
kind: code-backed
slug: data-table
title: DataTable
description: Compound data table component with sortable columns, filter chips, cursor-based pagination, row actions, and multi-row selection
sources:
  - packages/core/src/components/data-table/**
  - packages/core/src/components/internals/table-core/column-types.ts
  - packages/core/src/components/internals/table-core/cell-edit-error.ts
  - packages/core/src/components/internals/table-core/editing/date.tsx
  - packages/core/src/hooks/use-collection-variables.ts
  - packages/core/src/lib/collection-url-state.ts
  - packages/core/src/contexts/collection-control-context.tsx
  - packages/core/src/types/collection.ts
---

# DataTable

`DataTable` is a compound component for displaying collections of records. It integrates with the collection variable hooks (`useCollectionVariables`) to drive sorting, filtering, and cursor-based pagination through a GraphQL API.

## Import

```tsx
import {
  CellEditError,
  DataTable,
  useDataTable,
  useDataTableContext,
  useCollectionVariables,
  createColumnHelper,
  type Column,
  type DataTableData,
  type DataTableRootProps,
  type DataTablePaginationProps,
  type DataTableAction,
  type RowAction,
  type RowInteraction,
  type RowSelectionOptions,
  type SelectionAction,
  type UseDataTableOptions,
  type UseDataTableReturn,
  type MetadataFieldOptions,
  type DataTableContextValue,
  type TextCellEditOptions,
  type NumberCellEditOptions,
  type BadgeCellEditOptions,
  type DateCellEditOptions,
  type DateTimeDraft,
  type CellEditState,
  type FooterRenderContext,
} from "@tailor-platform/app-shell";
```

The runnable examples also import `useRef` and `useState` from `react`, and `aggregations`, `Button`, `Checkbox`, `Dialog`, `Select`, `Text`, `Toolbar`, and `withURLCollectionState` from `@tailor-platform/app-shell`.

## Basic Usage

Start with a row array and a few typed columns. This example needs no query client, collection control, or backend.

<!-- example: basic-usage -->

### Connecting to GraphQL

For a remote collection, pass the collection variables to your query and map its connection response into `data`. This integration snippet requires your application's GraphQL schema and client.

```tsx
import { gql, useQuery } from "urql";
import {
  DataTable,
  Toolbar,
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

type Journal = { id: string; contents: string; authorID: string };

const { column } = createColumnHelper<Journal>();

const columns = [
  column({
    label: "ID",
    render: (row) => row.id,
    filter: { field: "id", type: "uuid" },
  }),
  column({
    label: "Author",
    render: (row) => row.authorID,
    sort: { field: "authorID", type: "string" },
    filter: { field: "authorID", type: "string" },
  }),
  column({
    label: "Contents",
    render: (row) => row.contents,
    filter: { field: "contents", type: "string" },
  }),
];

function JournalsPage() {
  const { variables, control } = useCollectionVariables({
    params: { pageSize: 20 },
  });

  const [result] = useQuery({
    query: LIST_JOURNALS,
    variables: {
      ...variables.pagination,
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

  return (
    <DataTable.Root value={table}>
      <Toolbar.Root>
        <Toolbar.Row justify="between" aria-label="Journal table controls">
          <Toolbar.Group>
            <DataTable.Filters />
          </Toolbar.Group>
          <Toolbar.Group>
            <DataTable.SortSettings />
            <DataTable.ColumnSettings />
          </Toolbar.Group>
        </Toolbar.Row>
      </Toolbar.Root>
      <DataTable.Table />
      <DataTable.Footer>
        <DataTable.Pagination pageSizeOptions={[10, 20, 50]} />
      </DataTable.Footer>
    </DataTable.Root>
  );
}
```

## Sub-components

`DataTable` is a namespace object. All sub-components read state from `DataTable.Root` via context.

| Sub-component              | Description                                                                                                                                                                                           |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DataTable.Root`           | Context provider. Wraps all other sub-components. Required.                                                                                                                                           |
| `DataTable.Table`          | Renders the `<table>` with headers, body, and an optional [column footer](#column-footers). Required.                                                                                                 |
| `DataTable.Toolbar`        | DataTable-specific toolbar container. Optional; pass `columnSettings` for the built-in Columns control.                                                                                               |
| `DataTable.ColumnSettings` | The placeable Columns control (show/hide + reorder + pin). Use it in a generic [`Toolbar`](./toolbar.md) for custom layouts.                                                                          |
| `DataTable.SortSettings`   | The placeable Sort control: add, reorder, change direction, and remove sort keys. Renders nothing when sorting is disabled. See [Sorting](#sorting).                                                  |
| `DataTable.Filters`        | Add-filter panel + active filter chips, auto-generated from column filter configs. Requires `control` from `useCollectionVariables`.                                                                  |
| `DataTable.Footer`         | Container outside the `<table>` for pagination and other content, not the column footer. Optional. Becomes the bulk-action bar while rows are selected — see [Selection actions](#selection-actions). |
| `DataTable.Pagination`     | Pre-built pagination controls with optional row count and selection info. Requires `control` from `useCollectionVariables`. Place inside `DataTable.Footer`.                                          |

### `DataTable.Root` Props

| Prop        | Type                       | Description                                  |
| ----------- | -------------------------- | -------------------------------------------- |
| `value`     | `UseDataTableReturn<TRow>` | Return value of `useDataTable()`. Required.  |
| `children`  | `ReactNode`                | Sub-components to render inside the root.    |
| `className` | `string`                   | Additional CSS class for the root container. |

Pass the `useDataTable()` result directly to `DataTable.Root`. If you inspect or construct the `UseDataTableReturn` value yourself, row activation lives in `value.rowActivation`: use `{ type: "legacy", onClick }` for a legacy callback, a `RowInteraction` object for `"link"` or `"click"` mode, or `undefined` when neither is configured. The legacy `onClickRow` option and `useDataTableContext().onClickRow` still work.

### `DataTable.Table` Props

| Prop           | Type        | Description                                                                                 |
| -------------- | ----------- | ------------------------------------------------------------------------------------------- |
| `className`    | `string`    | Additional CSS class for the inner `<table>` element.                                       |
| `emptyContent` | `ReactNode` | Content shown for an empty result. Defaults to the localized "No data" message.             |
| `errorContent` | `ReactNode` | Content shown on error. Defaults to the localized error prefix followed by `error.message`. |

`emptyContent` and `errorContent` belong on `DataTable.Table`, not `DataTable.Root` or `useDataTable`. Strings use the default muted styling for empty results and error-color styling for errors. Other React nodes render inside a viewport-sized status container, so custom markup can include descriptions and actions without an extra inline text wrapper. Retry behavior and error classification remain consumer-owned; use the error from your query or `table.error` to build content specific to the failure.

Loading takes precedence over errors; errors take precedence over empty results and data rows. `errorContent` is only shown when loading has finished and an error is present, even if stale rows remain. `emptyContent` is only shown when loading has finished, no error is present, and there are no rows. Neither override is displayed during loading or a successful non-empty result.

Omitting either prop or passing `undefined` preserves its default message. Pass `null`, `false`, or an empty string to hide the content without removing the status row; `0` is rendered as content. Both status cells span all visible columns, including selection, expansion, and row-action columns.

Without a height constraint, empty and error regions keep their existing three-row minimum height. When `DataTable.Root` has an explicit height, or fills a bounded flex parent with `className="flex-1"`, the status region fills the available table-body height and centers its content above the table footer. Empty results can also have a column footer; errors continue to hide it. Set the height on the root or its parent, not on `DataTable.Table`: its `className` targets the inner `<table>`. Tall custom content can increase the row height and scroll inside the table region. Headers and footers keep their natural heights, and data and loading rows are not stretched. In height-constrained layouts, the table footer stays at the bottom of the root in every state; unused space remains above the footer, below the data or loading rows.

When columns overflow horizontally, empty and error content stays centered within the visible scrollport rather than the full table width. Messages remain visible at the initial scroll position, while scrolling sideways, and after resizing. The status cell still spans all visible columns; headers and data rows retain their normal horizontal scrolling. Custom markup wider than the viewport has its own horizontal scroll area, independent of the columns, so off-screen content and actions remain reachable.

Switch between loaded rows, loading skeletons, an empty result, and an error without a network request. Compare natural height, fixed height, and a bounded flex parent. Enable **Many columns**, scroll sideways, and hide columns in **Columns** to check that the status message stays visible above the footer.

<!-- example: loading-state -->

For custom status content:

<!-- example: empty-content | An empty approval table with custom markup centered in a fixed-height root. -->

<!-- example: error-content | A failed approval table with custom error markup centered in a fixed-height root. -->

### `DataTable.Toolbar` Props

| Prop             | Type        | Default | Description                                                                                                                                 |
| ---------------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`       | `ReactNode` | —       | Toolbar content, stacked on the left.                                                                                                       |
| `columnSettings` | `boolean`   | `false` | Render the built-in Columns control at the top-right. Use [`Toolbar`](./toolbar.md) with `DataTable.ColumnSettings` for new custom layouts. |
| `className`      | `string`    | —       | Additional CSS class for the toolbar container.                                                                                             |

For new layouts, use the generic [`Toolbar`](./toolbar.md).

### `DataTable.Filters` Props

| Prop          | Type                        | Default | Description                                                                                    |
| ------------- | --------------------------- | ------- | ---------------------------------------------------------------------------------------------- |
| `slot`        | `"all" \| "chips" \| "add"` | `"all"` | Which part to render (see below).                                                              |
| `addIconOnly` | `boolean`                   | `true`  | Render the **Add filter** trigger as an icon-only button (the label becomes its `aria-label`). |
| `className`   | `string`                    | —       | Additional CSS class for the filters container.                                                |

By default `DataTable.Filters` renders the active filter chips plus the **Add filter** trigger together. The `slot` prop lets you split them across a custom toolbar layout:

- `"all"` — chips + the **Add filter** trigger (default).
- `"chips"` — only the active chips (renders nothing when there are none).
- `"add"` — only the **Add filter** trigger.

Add a name, minimum-quantity, or status filter, then edit or remove its chip. The add button and active chips occupy separate toolbar rows. This example applies the configured operators to local fixture rows and displays the generated query; in an application, send that query to your data source.

<!-- example: filtering -->

#### Preset status filters

Pick a status tab and edit or remove its chip to see both controls update from the same filter. **All** removes the status filter; no tab is selected when the chip contains multiple statuses. The demo applies the generated query, sort order, and cursor to fixture invoices after a short delay, including the Boolean, UUID, date, datetime, and time filters. For a page layout using this pattern, see [Document collection](../pages/document-collection.md#preset-filters).

<!-- example: preset-filters -->

### `DataTable.Pagination` Props

| Prop              | Type       | Default | Description                                                                                                                                                                                                                  |
| ----------------- | ---------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pageSizeOptions` | `number[]` | —       | Available page-size options. When provided, a page-size switcher is rendered. The First button is always shown, even when the backend omits `total`; the Last button is shown only when the backend returns a `total` count. |

`DataTable.Pagination` automatically displays a row count and selection info text on the left side of the pagination bar based on context state:

| Condition                                 | Displayed text                                      |
| ----------------------------------------- | --------------------------------------------------- |
| `total` is provided                       | `X rows` (`1 row`)                                  |
| Rows selected and `total` is provided     | `Y of X rows selected` (`Y/X selected` when narrow) |
| Rows selected and `total` is not provided | `Y rows selected` (`1 row selected`)                |
| No selection enabled and no `total`       | _(nothing displayed)_                               |

Row selection is enabled by providing `rowSelection` or `onSelectionChange` to `useDataTable`. The `total` value comes from `DataTableData.total`. While the footer shows the bulk-action bar (see [Selection actions](#selection-actions)), the bar owns the selection count and this text is omitted.

In a narrow footer (under 480px wide, such as on a phone), the footer is compacted so the row count and the page buttons fit on one line:

- The page-size switcher is hidden.
- The page text is shortened from `Page 1 / 5` to `1/5`, and the selection text from `Y of X rows selected` to `Y/X selected`. Screen readers still get the full text.
- The page buttons shrink from 36px to 28px, which stays above the 24px minimum target size.

Controls that still do not fit wrap onto another line instead of being clipped. This only works inside `DataTable.Footer`, because the footer's own width is measured, not the viewport's.

When pagination changes page or page size, `DataTable.Table` resets its own scroll container to the top automatically. That applies whether navigation comes from the built-in `DataTable.Pagination` or from custom controls using the same table context.

Try First, Previous, Next, Last, and the page-size selector. This example supplies a small local cursor-based data source, including backward requests; `DataTable` itself does not slice the rows.

<!-- example: pagination -->

## Column pinning, visibility & ordering

- **Pin** a column with `pin: "left" | "right"`. Pinned columns stay visible during horizontal scroll; the selection and expand columns auto-pin left and the row-actions column auto-pins right. A subtle shadow appears at the frozen edge once the table is scrolled under it. Sticky offsets are measured from the rendered layout, so a `width` isn't required — but setting `width` on pinned columns is recommended so their size stays stable as content changes.
- **Column settings.** `DataTable.ColumnSettings` renders a popover to show/hide columns, reorder them (drag), and change pinning by dragging a column between the **Fixed left**, **Scrollable**, and **Fixed right** zones. Place it in a generic [`Toolbar`](./toolbar.md), or pass `columnSettings` to `DataTable.Toolbar` for its fixed top-right placement.
- **Persistence.** Pass a stable, **unique** `tableId` to persist each user's column layout (visibility, order, pinning) to `localStorage` (key `as:data-table:v1:<tableId>`). This is a per-user preference — it is deliberately **not** stored in the URL like filters/sort/pagination, so it survives reloads and isn't reset by shared/filtered links. Omit `tableId` for in-memory-only layout (state simply isn't persisted). Two tables mounted with the same `tableId` share one storage key and overwrite each other — use a unique id per table (e.g. `<route>:<entity>`); a dev-mode warning fires on duplicates.

Scroll horizontally to keep the pinned columns in view, then open **Columns** to hide, reorder, or repin columns. This preview deliberately omits `tableId`, so its changes stay in memory instead of writing preferences to localStorage.

<!-- example: column-layout -->

## Sorting

A column is sortable when it has `sort: { field, type }` and `useDataTable` receives `control`. Clicking a sortable header cycles ascending → descending → off; the header context menu offers the same choices. Every sortable header shows stacked up/down carets, so sortable columns can be told apart from non-sortable ones before clicking. Unsorted, the carets are faint and strengthen on hover and keyboard focus. Sorted columns highlight their active direction; in forced-colors mode, only the active caret is visible. In a multi-sort, secondary keys draw their direction dimmed so the primary key stands out, and their order is shown in `DataTable.SortSettings`. Applying a sort doesn't change the header's width.

`DataTable.SortSettings` is a "Sort" toolbar button whose popover lists the active sort keys in priority order. Each key has an Ascending / Descending select and a remove button; **Add sort** opens a searchable list of the sortable columns that aren't sorted yet (the first match is highlighted; Arrow Up / Arrow Down move the highlight and Enter adds it), and **Clear** removes every key. The trigger shows how many keys are active.

- **Multi-column sort.** With `sort: { multiple: true }`, keys stack. Each row shows its priority; drag the handle, or focus it and press Arrow Up / Arrow Down, to change priority.
- **Single-column sort** (the default) replaces existing keys when adding a new field. Once a key is set, the add menu hides; change its direction in place or remove it to pick another column. Editing or removing an existing key preserves other keys and their priority, including multiple keys restored from persisted state. The header and Sort control follow the same rules.
- Sort keys whose column is hidden or missing stay listed, so they can still be seen and removed.

```tsx
<Toolbar.Group>
  <DataTable.SortSettings />
  <DataTable.ColumnSettings />
</Toolbar.Group>
```

`onSortStatesChange(nextStates)` is the only DataTable sorting update callback. Every header and Sort control action submits the complete ordered list; it is an update request, not a notification of external state changes. `useDataTable` delegates it to the required `control.setSortStates` method supplied by `useCollectionVariables`, which replaces the keys and resets pagination. When table metadata is provided, `control.sortStates` and `control.setSortStates` use the same field names, so you can reorder the current list and pass it back without a cast.

Custom collection controls must implement `setSortStates`. A hand-built `DataTable.Root` value can instead provide `sortStates` and `onSortStatesChange` directly, plus `sortMultiple: true` for multi-sort. Without `onSortStatesChange`, headers are non-sortable and `DataTable.SortSettings` renders nothing. The former `onSort(field, direction)` callback has been removed; see the [migration guide](../migrations.md#1220-datatable-sorting-uses-one-ordered-state-callback).

## Reading sort state

The primary sorted column exposes `aria-sort="ascending"` or `"descending"` on its actual `<th>`, including when `header(ctx)` renders custom content. Following WAI-ARIA guidance, at most one header has the attribute. Unsorted and secondary sort columns omit it, as do all columns when no `control` is supplied or `sort: false` disables sorting. If the primary sort column is hidden or not represented by a column, no visible header receives `aria-sort`; a secondary key is not promoted just for accessibility. Tests can assert this attribute instead of relying on the internal sort-indicator markup.

For programmatic access, `useDataTable()` returns `sortStates`: an array of `{ field, direction: "Asc" | "Desc" }` entries, in sort-priority order. It updates with the collection `control` without requiring URL synchronization, and is empty when there is no control or sorting is disabled. Read the full array for multi-column sorting; `aria-sort` does not convey secondary keys or sort priority. Sorting still runs through the consumer's query/data layer, not locally inside `DataTable`.

Sortable `header(ctx)` and `headerProps(ctx)` callbacks also receive:

| Property    | Type                  | Description                                                                                                                                  |
| ----------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `sortIndex` | `number \| undefined` | This column's 1-based position in the active sort keys; `undefined` when unsorted.                                                           |
| `sortCount` | `number`              | Total number of active sort keys, including hidden or unrepresented columns. `0` when no sort is active; not the number of sortable columns. |

These properties are available after narrowing with `ctx.sortable`, alongside `sortDirection` and `activateSort()`. They let custom headers read priority without depending on the table context. The built-in header shows direction only (see [Sorting](#sorting)); priority appears in `DataTable.SortSettings`, not as header badges.

Click the headers or open **Sort** to change direction, add keys, and remove them. Enable multi-column sorting to combine keys, then reorder their priority in **Sort**. Hide the sorted **Quantity** column in **Columns**: its key stays visible and removable in **Sort**, and the left and right columns remain pinned. The demo sorts fixture rows; a remote collection would send `variables.order` to its backend instead.

<!-- example: sorting -->

## Per-cell styling

Use `cellProps(row)` to set `className`, `style`, and `title` on the actual data-cell `<td>`, including its padding. Return `undefined` to keep the defaults. This works with built-in renderers, custom `render`, truncation tooltips, and editable cells. It does not customize headers, footers, loading placeholders, empty/error states, or the built-in selection, expansion, and action cells. Content stays owned by `render`; events, refs, and cell spanning are not supported through `cellProps`.

An explicit `style.backgroundColor` stays visible during row hover and selection, for both scrollable and pinned columns. Cells returning `undefined` retain the default hover/selection backgrounds; checkboxes and row selection semantics are unchanged. Classes are merged after built-in classes, but CSS specificity still applies: pinned cells have their own group-hover and group-aria-selected backgrounds, which a plain background class does not override. Use `style.backgroundColor` when an informational background must remain visible in every state. Keep the value or another non-color cue visible so color is not the only way to understand the cell.

Column `width` and the pinned cell's sticky position/edge offset take precedence over `cellProps.style`. Use this hook for presentation rather than layout overrides. Pinned backgrounds must be opaque to hide scrolling content; the example uses existing solid/contrast token pairs rather than translucent surface tokens.

### Header styling

Use `headerProps(ctx)` to return `className`, `style`, and/or `title` to customize the actual `<th>`, including its padding. Like `cellProps(row)`, return `undefined` to keep the defaults. It receives the same `HeaderRenderContext` as `header(ctx)`: `label` and `sortable`, plus `sortDirection`, `sortIndex`, `sortCount`, and `activateSort()` when sortable. It works with the default header or a custom `header(ctx)` renderer; styling alone does not replace the built-in sort button or context menu.

Classes are merged after built-in classes, and column `width` and sticky position/edge offset take precedence over the returned `style`, just as for body cells. Use opaque backgrounds for pinned headers. Events, refs, content, and cell spanning are not supported through `headerProps`; built-in selection, expansion, and action headers are unaffected.

<!-- example: per-cell-styling | Show row-dependent overtime backgrounds on scrollable and pinned cells, a pinned header styled via a callback, and selection enabled. -->

## Column footers

Set `column.footer` to a static string such as `footer: "Total"` or a renderer to show content beneath that column without adding synthetic rows to `data.rows`. The [`aggregations`](../api/aggregations.md) helpers create ordinary footer renderers from typed selectors. `DataTable.Table` automatically renders one `<tfoot>` row when at least one visible column defines a footer, including an empty string. Fixed header text still uses `column.label`; `column.header` remains a custom renderer that replaces the built-in header UI.

<!-- example: column-footers | Editable quantities with an automatically recalculated and styled column total; only real records belong in data.rows. -->

Select a row to edit **Received**. Scroll the table to see that the aggregate stays above the separate **Save changes** footer. **Warehouse** and **Supplier** use searchable choices; **Expected** rejects dates before September 2026. **Save changes** marks the confirmed edits as saved locally, without a backend.

<!-- example: editing-with-footers -->

- **Current rows, not all records.** `ctx.rows` is the current `data.rows` array exposed as read-only, so a paginated table computes a page total. Selection does not narrow it. For a server-calculated total across all pages, use a closure such as `footer: () => totalQuantity` instead.
- **Current adopted values.** Updating `data.rows`, including adopting a confirmed cell edit, updates the footer. Unconfirmed editor drafts are not included, and footer callbacks must not mutate rows.
- **Consumer-owned content and formatting.** A string is displayed as-is; renderers can return text, numbers, or JSX. `type` and `typeOptions` do not format footer results. A column without `footer`, or a renderer returning `null`, leaves an empty cell.
- **Do not sum mixed currencies.** A `money` column can resolve its currency per row, so check that all amounts being summed use the same currency before displaying a monetary total. If multiple currencies are present, return a placeholder such as `"N/A"` or `"–"` instead of adding the amounts together. Currency checks remain the consumer's responsibility; see [Composing with business validation](#composing-with-business-validation) for how to guard an aggregation. The table does not convert currencies or validate footer totals.
- **Shared column layout.** Footer cells follow column width, alignment, ordering, visibility, and left/right pinning. Hidden columns' footer callbacks are not called. The row sticks to the bottom of the table's scroll container during vertical scrolling, paired with the sticky header at the top.
- **Not data rows.** The footer has no generated editors, selection checkboxes, expansion triggers, or row-action menus; their utility columns have empty footer cells to preserve alignment. Footer cells do not trigger `onClickRow`.
- **Loading and empty states.** Loading keeps the footer row mounted and replaces defined footer content with skeletons without calling footer renderers, including during page changes. This preserves the footer region without showing stale totals or calculating from incomplete data. Errors hide the footer. Loaded empty data still calls visible footer renderers with `rows: []`; the consumer chooses whether to return zero, a dash, or `null` for a blank cell. The table does not substitute these values. Check `rows.length` to distinguish no records from records whose total is zero. If no visible column defines `footer`, no `<tfoot>` is rendered.

### Footer styling

Use `footerProps(ctx)` to return `className`, `style`, and/or `title` for the actual footer `<td>`, including its padding. It receives the same `FooterRenderContext<TRow>` as `footer(ctx)`, with the current page's read-only `rows`. Return `undefined` to keep the defaults. It works with static strings, custom footer renderers, and blank footer cells when another visible column defines `footer`; `footerProps` alone does not create a footer row.

Classes are merged after built-in classes; column `width` and sticky position/edge offset take precedence over the returned `style`. Use opaque backgrounds for pinned footer cells. Content stays owned by `footer`; events, refs, and cell spanning are not supported. Built-in selection, expansion, and action footer cells and the separate `DataTable.Footer` container are unaffected.

Footer styling callbacks are not called while loading, on errors, or for hidden columns. Loaded empty data calls them with `rows: []`, and styles are recomputed when `data.rows` changes.

### Aggregation helpers

Import [`aggregations`](../api/aggregations.md) and pass a required row selector to `.sum()`, `.avg()`, `.min()`, `.max()`, or `.count()`. For example, `footer: aggregations.sum((row) => row.quantity)` returns an ordinary footer renderer that selects and sums quantities from the current `ctx.rows`. Inline selectors infer the row type from the surrounding column definition. The same callback can be invoked outside DataTable with `{ rows }`.

The selector determines the source independently of the column's `id`, `accessor`, and `render`. To aggregate a computed cell value, explicitly use the same calculation in the selector; the table does not derive or apply it automatically.

<!-- example: column-aggregations | Demonstrate all five selector-based aggregations on the current rows, with result-only transformers for a bold formatted average and note-count text. -->

| Helper            | Values                                                                      | No non-null values |
| ----------------- | --------------------------------------------------------------------------- | ------------------ |
| `sum(selector)`   | Sum of finite numbers                                                       | `0`                |
| `avg(selector)`   | Average of finite numbers; nullish values are excluded from the denominator | `null`             |
| `min(selector)`   | Minimum finite number; no date or string comparison                         | `null`             |
| `max(selector)`   | Maximum finite number; no date or string comparison                         | `null`             |
| `count(selector)` | Number of non-nullish values of any type                                    | `0`                |

- **Missing and invalid values.** All helpers skip selected `null` and `undefined` values. Numeric helpers return `null` for the entire aggregate if any non-nullish selected value is not a finite JavaScript number, including numeric strings, `NaN`, and infinities. They do not coerce values or display a partial total. A non-finite calculated result also returns `null`. `count(selector)` counts selected values such as `0`, `false`, and the empty string; it is not a truthiness check or a count of all rows.
- **Plain output by default.** Without a transformer, the result is displayed as a number, or a blank cell for `null`. Column `type` and `typeOptions` do not format it. Pass an optional second argument such as `aggregations.sum((row) => row.quantity, (value) => value === null ? "–" : value + " units")` to customize the output. Numeric transformers receive `number | null`; count transformers receive `number`. Transformers receive only the result and run once per invocation, including empty and invalid input. For more involved logic, use a custom `footer: (ctx) => ...` callback.
- **Typed selectors with runtime validation.** Numeric selectors must return `number | null | undefined`; selecting a string, mixed, or unknown value is a type error regardless of the column's presentation `type`. Runtime validation remains in place for untrusted values, `NaN`, and infinities. `count(selector)` accepts values of any type. Keep selectors and transformers pure; exceptions from them propagate to the caller.
- **Same footer lifecycle.** The callback receives the current page's adopted `data.rows`, not only selected rows or records on other pages. Loading displays skeletons without evaluating selectors or transformers. Aggregations do not add synthetic records, row interactions, or a new formatting system. Only callbacks with renderable output can be assigned to `footer`; object-producing transformers remain valid outside DataTable.

#### Composing with business validation

Use a normal footer callback to check relationships between rows before invoking an aggregation. In this example, the outer footer rejects mixed currencies with a descriptive message, `sumAmount` performs the numeric calculation, and its transformer handles formatting or an invalid numeric result. The transformer is not an error handler and does not receive row context.

Only rows with non-nullish amounts participate in the currency check, matching the aggregation's nullish-value handling. Toggle **Mix currencies** to switch between a valid total and a mixed-currency message. No currency conversion or new aggregation API is involved.

<!-- example: composed-aggregations | Compose consumer-owned currency validation with a reusable sum callback; ignore null amounts when checking currencies, and toggle mixed currencies to demonstrate the guard. -->

### Column footer vs. table footer

These APIs use “footer” at different scopes:

- **Column footer — `column.footer`.** Content for a column-aligned cell inside the table's `<tfoot>`, such as a label, total, or note. It shares the column's layout, including width, alignment, and pinning.
- **Table footer — `DataTable.Footer`.** A container outside the `<table>` for pagination and other table-level content. It becomes the bulk-action bar while rows are selected.

`DataTable.Table` renders column footers automatically; no additional JSX component is needed. `DataTable.Footer` does not render or configure column footers, and either region can be used without the other.

## Context menus

`DataTable.Table` adds right-click context menus to both headers and cells:

- **Headers** can copy the label, pin/unpin, sort, reset sort, and hide the column.
- **Cells** can copy the value, copy `"[header] [value]"`, and add a filter from that cell's value. On enabled [link rows](#row-interaction), they can also open the row's destination in a new tab.

Try the header and cell menus in the runnable [sorting](#reading-sort-state) and [filtering](#datatablefilters-props) examples. The [custom-renderer example](#overriding-a-built-in-renderer) also retains a raw accessor, so its custom JSX does not disable value-copy actions.

### Behavior contract

`DataTable` treats column configuration as two layers:

- **Presentation** — `column.header`, `column.render`, and `column.footer` control rendered content; `column.headerProps`, `column.cellProps`, and `column.footerProps` customize the surrounding header, data-cell, and footer elements.
- **Behavior/data** — `column.label`, `column.id`, `column.accessor`, `column.sort`, `column.filter`, and collection `control` drive built-in behavior such as sorting, truncation tooltips, persistence, and context-menu actions.

This means built-in interactions do **not** infer meaning from rendered DOM content. If a custom-rendered column should still participate in built-in copy/filter/tooltip behavior, give it an `id` or `accessor` that exposes the raw value.

### Custom headers

Header context menus still work when `column.header` is custom, because the menu wraps the rendered header content from the outside.

When a column is sortable (`column.sort` is set and collection `control` is available), the **Sort column** submenu still appears in the context menu. However, left-click sorting remains the custom header's responsibility: call `ctx.activateSort()` from your custom header if you want click-to-sort behavior in the header itself.

### Custom cell renderers

Cell context menus need a raw value for copy and filter actions. They resolve it in this order:

1. `column.accessor(row)`
2. `row[column.id]`
3. the return value of `column.render(row)`, **only when it is a primitive** (`string`, `number`, `boolean`, or `bigint`)

If a custom cell renderer only returns JSX and does not provide `id` or `accessor`, the table cannot recover the underlying value. In that case:

- **Copy value** is disabled
- **Copy header and value** is disabled
- **Add filter** is omitted

For custom-rendered columns that should participate in copy/filter actions, set `id` or `accessor` explicitly.

### Filter behavior

The cell **Add filter** submenu reuses the same collection `control` as `DataTable.Filters`, so new filters flow through the existing chips, query variables, URL sync, and persistence you already have.

The submenu is intentionally narrower than the full filter editor:

- it only appears when the column has `filter` config and `useDataTable` received a `control`
- it only offers **single-value** operators from that column's configured operator list
- multi-value operators such as `between` are excluded
- enum filters use the **raw enum value**, not the rendered label

## Row interaction

Pass `rowInteraction` to define the row's primary action. DataTable generates a **native link or button with a right chevron** in the right-pinned actions column. When both options are present, the primary control sits to the right of the secondary `rowActions` menu in the same column. No data column is wrapped or repurposed, and there is no `primaryColumnId`: the primary action stays available when data columns are hidden, reordered, custom-rendered, or edited. The generated actions column is outside column settings and persisted column layout.

### Navigate with a link

Use `type: "link"` for navigation. The primary link has the same ghost-button appearance as a click-type action, but remains a native anchor with browser link behavior. `href(row)` supplies the destination for the real link, the row shortcuts, and the data-cell context menu. It must return a string; use `canApply` rather than a null destination to disable a row. This example keeps the destination in the current page's query string so it can also be opened in another tab or reloaded.

<!-- example: row-link-interaction | Generate native primary links independently of data columns, identify each order with getLabel, and disable an archived order with canApply. -->

### Open a drawer with a button

Use `type: "click"` for a non-navigation action, such as opening a detail drawer. DataTable generates a native button and invokes `onClick(row)`. `href` and `onClick` are mutually exclusive in the type; do not model navigation as a click callback calling `navigate`.

<!-- example: row-click-interaction | Generate a primary button that opens a controlled Sheet for the selected order, without changing ordinary column definitions. -->

### Labels, eligibility, and interaction rules

- **`label` is required.** Supply localized action text, such as `"Open"` or `"Edit"`. The chevron shows this text in a tooltip on hover or keyboard focus (when enabled). Optional `getLabel(row)` returns a bare record identity, such as `"ORD-1001"`; the accessible name becomes `"Open: ORD-1001"`. Without an identity, the accessible name is `label` alone.
- **`canApply(row)` defaults to `true`.** Returning `false` disables both the primary control and the row shortcut. Link mode then renders a non-navigable element with `role="link"`, `aria-disabled="true"`, and the same accessible name, without an `href` or Tab stop; click mode renders a disabled button. Independent row controls and secondary actions remain available.
- **One definition provides row clicks and the explicit control.** An unmodified primary-button click in the same DOM row activates its generated primary link/button. Ordinary built-in and custom display content use normal React event bubbling; no column opt-in or DOM-role classification is required. Selecting row text does not activate the shortcut. Nested rows and portaled content do not activate their parent row.
- **Open link rows in a new tab.** Cmd/Ctrl-click, Shift-click, or middle-click ordinary row content to open the same destination in a new tab. The browser controls whether the new tab takes focus. The data-cell context menu also offers **Open row in new tab** for enabled link rows, alongside the copy and filter actions. The generated link keeps native behavior, including URL preview and the browser's link context menu. Click-type rows ignore modified clicks and middle-clicks.
- **Keep table semantics.** Rows do not become links, buttons, or extra Tab stops. The generated control is keyboard-reachable and has a visible focus indication. A plain click on the row focuses the generated control before activating it. The primary button also takes focus before its callback runs on direct click, giving a drawer or dialog a target to return focus to. Consumer-owned drawers and dialogs still own their overlay focus behavior.
- **Native Tab order with row interactions.** Tab / Shift+Tab follow the browser's normal order through the row's controls. In the actions column, Tab reaches the secondary menu before the primary action. Editors still confirm and validate drafts before leaving; invalid drafts can prevent movement. Tables without `rowInteraction` retain their existing editor-to-editor navigation.

### Cell controls and event propagation

`rowInteraction` adds an explicit, keyboard-accessible primary control to the familiar row-click model. Plain row clicks use normal event propagation rather than inferring which custom content is interactive.

- DataTable's selection, expansion, hierarchy controls, primary action, and secondary menu stop click propagation. With `rowInteraction`, DataTable also stops propagation from built-in cell links and badge overflow controls; their surrounding ordinary cell content can still activate the row. These additional boundaries do not apply to deprecated `onClickRow` or badge rendering outside row-interaction tables.
- **Every column with `edit` stops propagation**, including read-only rows where `edit.canEdit` returns `false`. A cell's click never changes from editing to the row's primary action as eligibility changes.
- **`skipRowClick: true` excludes the entire cell**, including its padding, from plain, modified, and middle-click activation of `rowInteraction`. The cell's controls still work and events still bubble. This does not affect the cell context menu (including **Open row in new tab**) or legacy `onClickRow`.
- **To exclude only a custom control**, call `event.stopPropagation()` in the control's `onClick` and leave `skipRowClick` unset. The rest of the cell still activates the row. On link rows, do the same in `onAuxClick` for custom widgets whose middle-clicks should stay local; native links and form controls already keep their own middle-click behavior.

Use `skipRowClick` when no part of the cell should open the row:

```tsx
column({
  id: "inspect",
  skipRowClick: true,
  render: (row) => <Button onClick={() => inspect(row)}>Inspect</Button>,
});
```

To keep the cell clickable outside its custom control, stop propagation on the control instead:

```tsx
column({
  id: "customer",
  render: (row) => (
    <Button
      onClick={(event) => {
        event.stopPropagation();
        openCustomer(row.customerId);
      }}
    >
      Open customer
    </Button>
  ),
});
```

Display-only custom renderers need no additional configuration. The generated Open/Edit control remains available independently of cell rendering and editing.

`stopPropagation()` also prevents bubbling to React parents outside the table. Independent-control clicks are not guaranteed to reach a parent's `onClick`; the table does not introduce a separate event-identification mechanism to preserve that bubbling.

### Migrating from `onClickRow`

`onClickRow` remains supported with its legacy behavior, but is deprecated. Configure either `onClickRow` or `rowInteraction`; supplying both is a type error, including when options are spread from a variable.

For navigation, move the destination from `onClickRow: (row) => navigate(...)` into `rowInteraction.href`, and provide `type: "link"` and a localized `label` for the tooltip and accessible name. Remove any custom identifier-cell `RowLink` wrapper that only duplicated this same primary action; keep its display formatting as ordinary cell content. Related-record links remain independent and should not be removed. For drawer-style actions, move the callback into `type: "click"` with `onClick`. Existing `rowActions` definitions do not change. Preserve the existing `stopPropagation()` boundaries on custom interactive renderers; ordinary custom display renderers need no opt-in.

## Expandable rows

Pass `rowExpansion` to `useDataTable` and each row gets a chevron that reveals a detail panel beneath it. Providing the option is what enables the feature — a dedicated chevron column is added at the left edge (auto-pinned left, after the selection column) and the detail row renders automatically. There is nothing new to compose in JSX.

The parts are grouped rather than flat so the type system rejects incoherent setups: a `getLabel` or `canExpand` with no `render`, or `expandedIds` without `onChange`, are compile errors rather than silently inert configurations.

Open ORD-1001 to see its delivery note. ORD-1002 has no note, so `canExpand` omits its chevron. Scroll sideways to check that the details stay in view when the selection, pinned order, and row-action columns are present.

<!-- example: expandable-rows -->

- **Rows must have an `id`.** Expansion is keyed by `row.id`, the same constraint as row selection. Rows without one render **no chevron** (not a disabled one) — a row must never be un-toggleable.
- **`canExpand`** suppresses the chevron per row (e.g. an order with no line items). The cell is still rendered, empty, so the column count stays consistent. The predicate gates the panel in **both** directions: a row whose result flips to `false` while open closes immediately, and an id sitting in `expandedIds` never opens a panel for a row the predicate rejects. That matters when restoring `expandedIds` from a URL or storage — the excluded row may have no detail data to render at all. Its id stays in `expandedIds` but is inert; `collapseAllRows()` clears it.
- **`getLabel`** returns a **bare identifier** — `"INV-1001"`, not `"Expand row INV-1001"`. The built-in i18n labels compose it into the trigger's accessible name (`"Expand row INV-1001"`) and the panel's (`"INV-1001 details"`), so English and Japanese word order both stay correct. Without it, the generic "Expand row" / "Row details" strings are used — set it on any table with more than a couple of rows.
- **Primary row actions and legacy `onClickRow` are unaffected.** The chevron lives in its own column and stops click propagation, so expanding a row does not run its primary action.
- **Expansion survives page changes.** Ids of rows that are no longer on the page simply don't render. Call `collapseAllRows()` to reset.
- **Multiple rows can be open at once.** There is no accordion / single-open mode.

### Controlled mode

Pass `expandedIds` to own the state yourself; internal state is then never written and you update the array from `onChange`. The two must be passed together — the type rejects either alone.

Expand either order and inspect the consumer-owned IDs, then use **Collapse all** to reset them.

<!-- example: controlled-expansion -->

`useDataTable` also returns `expandedIds`, `isRowExpanded(row)`, `toggleRowExpansion(row)`, and `collapseAllRows()`. The last two are `undefined` when `rowExpansion` is not provided, and both keep a stable identity across renders, so they are safe to list in an effect's dependency array:

```tsx
// Collapse everything when the page changes.
useEffect(() => {
  collapseAllRows?.();
}, [collapseAllRows, currentPage]);
```

`collapseAllRows()` is a no-op when nothing is open — it neither writes state nor fires `onExpandedChange`.

**Batching caveat.** Each toggle derives the next array from the current value of `expandedIds`, not from a functional update. Two toggles dispatched before your state commits both read the same base, so the first is lost. This matters when `expandedIds` lives behind an async store (Redux/Zustand middleware, a debounced URL sync, a `startTransition`), or when looping `toggleRowExpansion` over many rows to build an "expand all". Compute such updates yourself and set `expandedIds` directly rather than driving them through repeated toggles.

In uncontrolled mode `onChange` is still allowed on its own, as a notification.

### Accessibility

The trigger is a native `<button>`, so Enter/Space activation and the focus ring come for free, and it carries `aria-expanded` — that is what announces the state change on activation. The panel is a `role="region"` with an accessible name, and it sits immediately after its trigger in DOM order, so forward-tabbing reaches it next. Collapsing while focus is inside the panel hands focus back to the trigger rather than dropping it to `<body>`. The chevron's rotation and the panel's reveal both respect `prefers-reduced-motion`. Panel content wider than the viewport scrolls horizontally within the panel, and on a horizontally scrolled table the panel stays pinned to the left edge of the scrollport.

**Expand/collapse is animated** — the panel reveals by transitioning `grid-template-rows` from `0fr` to `1fr`, so it animates to its exact natural height whatever you render, with no height cap to clip tall content. One consequence worth knowing when writing tests against a table: `aria-expanded` flips immediately, but the detail row stays mounted for the ~300ms collapse (marked `data-state="closed"` meanwhile) before it is removed. Assert its removal with `waitFor` rather than synchronously. Under `prefers-reduced-motion` the transition is skipped, but the unmount is still deferred by the same interval.

**Known limitation — row count.** Detail rows are real `<tr>` elements, so a screen reader counts them: ten records with two expanded announces as twelve rows. Fixing this needs `aria-rowcount` plus explicit `aria-rowindex` on every row (with detail rows sharing their parent's index) and correct interaction with pagination; `role="presentation"` on the detail row would fix the count but remove the panel from screen-reader table navigation. Neither is implemented.

## Sub-rows

Pass `subRows` to show nested rows under each row, like a chart of accounts or a bill of materials. The page's rows are the top level: pagination counts them, and each parent's sub-rows stay on its page, so a family is never split across pages.

Collapse and expand **Assets**, then select its checkbox. With the default `"leaves"` strategy, the selected IDs belong to Cash and Receivables, not the parent account. Change the selection strategy and select **Assets** again; **Record export IDs** shows precisely which IDs a bulk action receives. In **Columns**, the pinned **Code** column is configurable but the built-in hierarchy column is not.

<!-- example: sub-rows -->

- **`subRows` brings its own column.** `hierarchyColumn` defines the column that carries the indent, the open / close caret, the checkbox (except under `"independent"`) and the row's label. Like the row-actions column, the feature owns its place: it's always first and pinned left, it isn't in column settings or saved layout, and it leaves your other columns exactly as you defined them.
- **It's a column for display.** It takes `label` and `accessor` (both required), `render`, `type` and `typeOptions`, `width` and `truncate`, `header` and `footer`, and `headerProps`, `footerProps` and `cellProps`, typed as on any column. `truncate` cuts the label only, never the indent or caret. Its `footer` gets the page's top-level rows. It has no `id`, `pin`, `align`, `edit`, `sort` or `filter`.
- **Rows need an `id`, unique across the tree.** Expansion and selection are keyed by it. A row without one can't open or be selected.
- **Sub-rows come with the data.** `getSubRows` reads them synchronously from each row. Loading children on demand isn't supported yet.
- **Not combined with `rowExpansion`.** A row shows either its sub-rows or a detail panel, so passing both is a type error. Untyped callers that pass both get `subRows` and a console warning.
- **Open rows** can be controlled with `expandedIds` + `onExpandedChange`, or started with `defaultExpandedIds`. `useDataTable` returns `expandedSubRowIds` and `toggleSubRows(row)`.

The caret is a native `<button>` with `aria-expanded`, named from the hierarchy column's `accessor` ("Expand row Assets"), so it's reached with Tab and worked with Enter / Space. Full tree-grid arrow-key navigation isn't implemented yet.

### Selecting sub-rows

`rowSelection` takes the same `selectionStrategy` as [`Tree`](./tree.md), and works the same way, so a tree and a tree-shaped table behave alike. Take a parent row P with two rows beneath it, A and B:

| `selectionStrategy`  | Tick P      | Tick A and B | P ticked on its own? | Checkboxes sit                                 |
| -------------------- | ----------- | ------------ | -------------------- | ---------------------------------------------- |
| `"leaves"` (default) | `[A, B]`    | `[A, B]`     | No                   | In the hierarchy column, indented with the row |
| `"topmost"`          | `[P]`       | `[P]`        | No                   | In the hierarchy column, indented with the row |
| `"all"`              | `[P, A, B]` | `[P, A, B]`  | No                   | In the hierarchy column, indented with the row |
| `"cascade"`          | `[P, A, B]` | `[A, B]`     | Yes                  | In the hierarchy column, indented with the row |
| `"independent"`      | `[P]`       | `[A, B]`     | Yes                  | In the usual left-hand selection column        |

With `"leaves"`, `"topmost"` and `"all"`, a parent is a container: its checkbox comes from the rows beneath it. With `"cascade"`, ticking a parent ticks its rows too, but unticking one leaves the parent ticked. Ids from other pages pass through untouched, and the header checkbox ticks the current page's rows, sitting in the hierarchy column's header when the checkboxes do. Selection actions receive the ids `selectedIds` lists.

## Inline editing

Give a typed column an `edit` config to use its built-in editor. This standardizes the editing UI — draft input, IME, keyboard movement, confirmation, and callback-error presentation. Validation rules and persistence remain consumer-owned; by default, the editor retains a draft until its callbacks complete successfully. Columns without `edit` keep their existing behavior.

| Column type                          | Editor                                    | `onValueChange` draft                                             | `onValueCommitted` output              |
| ------------------------------------ | ----------------------------------------- | ----------------------------------------------------------------- | -------------------------------------- |
| `text` / `link`                      | Direct text input                         | Raw `string`, including `""`                                      | `string \| null`                       |
| `number` / `money`                   | Direct numeric input                      | Raw `string`, including incomplete input such as `"-"`            | JavaScript `number \| null`            |
| `text` / `link` with `edit.options`  | Searchable dropdown                       | Selected string `value`, or `null`; not search text or highlights | Selected string `value`, or `null`     |
| `badge`                              | Searchable dropdown using the same badges | Selected string `value`, or `null`; not search text or highlights | Selected string `value`, or `null`     |
| `date`                               | Calendar                                  | `"YYYY-MM-DD" \| null`                                            | `"YYYY-MM-DD" \| null`                 |
| `date` with `dateFormat: "datetime"` | Calendar and time field                   | Complete `DateTimeDraft` snapshot                                 | UTC ISO timestamp, or `null` for Clear |

Callback types describe the **editor's output**, not the original row field's runtime type. For example, text/link/badge editors confirm strings or `null` even when their display accepts numbers or booleans. The editing option types, `CellEditState`, and `DateTimeDraft` are exported from the package root; parsing and navigation helpers remain internal.

Click an item or quantity to edit it. Enter confirms and Escape cancels. Quantities must be non-negative whole numbers or empty; an invalid quantity throws `CellEditError`, retaining the draft and showing its message in the cell's error popover. Functional updates adopt only the changed field. The JSON below the table shows confirmed row data, not unfinished drafts.

<!-- example: inline-editing -->

Badge choices and date editors use the same confirmation contract. Try a status choice, a calendar date, or an appointment with both a day and time; appointments use the containing AppShell timezone.

<!-- example: choice-and-date-editing -->

### Editing options

| Option             | Column types            | Contract                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------ | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onValueChange`    | all typed columns       | Optional: `(row, draft) => void`. Observes changed drafts, including restored drafts on cancellation. See the draft types above. Updating `data` here is outside the supported coordination contract. Successful return values are ignored. A failure retains the draft and prevents confirmation; a pending returned Promise must succeed before `onValueCommitted` runs.                                                                                                                                     |
| `onValueCommitted` | all typed columns       | Required: `(row, value) => void`. Attempts confirmation of a changed editor output, compared with current consumer-provided `data`, not an edit-start snapshot. Empty or explicitly cleared cells output `null`; equal values do not notify. Successful completion ends the edit; a returned Promise delays edit completion until it settles. Throwing or rejecting retains the draft and error for correction or retry. Adoption and persistence remain consumer-owned; successful return values are ignored. |
| `error`            | all typed columns       | Optional: `false \| { render: (ctx: { row: TRow; error: unknown }) => ReactNode }`. Omit for the standard callback-error popover, pass `false` to disable interception, or provide `render` to customize the popover's body. See [Callback error popovers](#callback-error-popovers).                                                                                                                                                                                                                          |
| `canEdit`          | all typed columns       | `(row, { selected }) => boolean`. Decides which rows can be edited, like `rowExpansion.canExpand` and an action's `canApply`. Default: rows with an `id`. `selected` is `false` when selection is off; provide `rowSelection: {}` to enable it.                                                                                                                                                                                                                                                                |
| `options`          | `text`, `link`, `badge` | `readonly { value, label }[]`. Text/link columns become searchable dropdowns; values are strings and their labels are displayed, including in read-only cells. Badge choices default to `typeOptions.badgeLabelMap`, then the column's enum filter options. Without choices, a badge column stays read-only. The "None" choice confirms `null`.                                                                                                                                                                |

Rows need a string or number `id`; rows without one remain read-only and produce a one-time warning. Multi-value badge cells also remain read-only. Editable cells carry a subtle tint at rest, layered over the row's hover and selected states, and drop it while being edited. Dropdown and date cells also show their editor icon on hover or focus; typed-into cells show none. The whole cell is the click target. Editing a cell does not fire `onClickRow`.

### Confirmation and keyboard behavior

- **Enter / Shift+Enter:** attempt confirmation in the same logical cell. Success ends editing and restores normal cell display; a pending callback keeps the draft visible, and failure keeps it editable with its error. Enter can retry a failed commit. A failed change check or numeric parse must be corrected before confirmation can proceed. Enter or clicking a focused display cell starts editing again.
- **Tab / Shift+Tab:** attempt confirmation and move to the next / previous editable cell, skipping read-only cells. Callback failures and pending callbacks do not trap focus: their drafts remain in the original cell. Direct inputs with an already failed commit only move focus, retaining their draft and error; press Enter to retry, or change the input before confirming again. At the ends, focus leaves the table normally. Malformed numeric input retains its existing Tab-blocking behavior.
- **Esc:** cancel the edit and atomically discard its draft and error, returning to the latest `data`. Notify `onValueChange` only if the restored draft differs, without `onValueCommitted`; restoration failures cannot recreate an error after cancellation. Pending callback results are invalidated, not cancelled. If the error popover is open, the first Esc only closes those details; a subsequent Esc in the editor or error trigger cancels the edit.
- **Dropdowns:** type to filter choices. Exact labels rank first, then prefix matches, then substring matches, with original order retained within each rank. "None" is excluded while a search query is present and available with an empty query. Tab focuses a closed dropdown without opening it; one Enter opens it without confirming. While open, Enter attempts confirmation of the candidate in the same cell; Tab attempts confirmation of a selected or searched candidate and moves on. Tab without selecting or searching only moves focus. A keyboard-highlighted candidate takes precedence over ranked search matches; hovering does not count as an explicit selection. Clicking a choice also attempts confirmation. Outside click, blur, and Esc discard an ordinary unconfirmed search and restore the latest `data`, even for an exactly typed label or keyboard-highlighted candidate, without either callback. A selected candidate whose confirmation is pending or failed remains displayed even if the dropdown closes; Esc cancels it. Search/highlight changes emit neither callback; a different selection emits `onValueChange`, then invokes `onValueCommitted` only after the change check succeeds.
- **Dates:** selecting a day emits its draft and attempts confirmation immediately. Clear explicitly attempts confirmation of `null`.
- **Date-times:** day and time are independent. Both must be valid to enable Done; an empty time does not become midnight. Done attempts confirmation of the timestamp in the AppShell timezone. Outside closing cancels an ordinary unfinished edit, but retains a pending or failed draft; Esc cancels either. Clear explicitly attempts confirmation of `null`. While a date editor has an active, pending, or failed draft, its trigger shows that raw draft date/time rather than the adopted value's formatter or custom `column.render`.
- **Blur:** attempts confirmation of a changed direct-input value. It does not retry an already failed commit or duplicate an in-flight confirmation; failed and pending drafts survive leaving and re-entering the cell. Enter during IME composition confirms the conversion, not the cell. Composition changes may notify raw drafts; normalization waits until cell confirmation.

A date-time draft preserves missing parts rather than inventing a timestamp:

```ts
type DateTimeDraft = {
  day: string | null; // "YYYY-MM-DD", or an unselected day.
  time: string | null; // "HH:mm", or an empty time field.
};
```

`onValueChange` receives the complete snapshot whenever either part changes, not just the changed part.

Numeric confirmation uses JavaScript `number`, **not arbitrary-precision Decimal**. Values outside the supported safe range are rejected, and high-precision decimal strings can lose precision when converted to numbers. Editing uses `.` as the decimal separator independently of display locale; `typeOptions.locale` does not select a locale-aware input parser. Full-width digits, valid comma thousands grouping, and currency symbols are normalized on confirmation; a decimal comma such as `1,5` is not accepted. The existing numeric renderer's `Number` conversion is unchanged.

Malformed numeric input is allowed while typing and can notify raw drafts. Enter/Tab cannot confirm it: they show basic parsing feedback and hold focus. Blur shows parsing feedback without trapping focus or discarding the draft. Until you correct and confirm it or press Esc, the draft remains visible even if `data` updates for that cell. Esc restores the latest `data`. Cosmetic changes such as `10` to `10.00` can notify draft changes but do not emit `onValueCommitted`. This is basic parsing, not a business-rule API; `typeOptions` controls display only and never limits the entered value.

### Callback error popovers

Type `!` in **Draft note** to trigger a change error. Confirm `13` in **Async quantity** and watch the rejected save retain the draft: press Enter to retry, or enter `14` to succeed. Confirm `bad` in **Item code** and press **Alt+ArrowDown** to focus the popover and try its **Show a valid code** button.

<!-- example: editing-errors -->

By default, DataTable catches synchronous throws and rejections of Promises returned by `onValueChange` or `onValueCommitted`. The affected cell receives an error outline and an error icon, and each new failure automatically opens its popover without moving focus — even if an asynchronous failure arrives after you have moved to another cell. The close button dismisses only the details, retaining the draft and error; the same failure does not reopen merely on rerender or refocus. Tab/Shift+Tab to another editor or out of the table also dismisses the cell's details, including a synchronous failure from that confirmation, without clearing the draft or error. Tab within interactive error content does not dismiss it. Click the icon, or press **Alt+ArrowDown** while focused in the cell, to reopen the details. Alt+ArrowDown also moves focus into details that are already open. The error state is exposed through `aria-invalid` and an associated description. Opening or using the error popover is not an ordinary editor blur: it does not confirm or discard the draft merely to inspect the error.

No extra configuration is needed for the standard UI. It displays a non-empty message only for `CellEditError`, a native `Error` subclass exported from the package root. Ordinary errors, other thrown values, and empty `CellEditError` messages display the localized message “Could not confirm this change” in both the popover and its accessible description. It never serializes arbitrary thrown values or displays a stack trace. Use `CellEditError` only for messages that are safe to show to users. Translate in consumer code, for example `throw new CellEditError(t("quantityRequired"))`; DataTable displays that message as provided and never treats it as a translation key. The standard popover adds no reset or rollback action. Consumer-owned actions can be included in `error.render` when appropriate.

```tsx
edit: {
  onValueCommitted: async (row, value) => {
    if (value === null) throw new CellEditError("Enter a quantity");
    await saveReceived(row.id, value);
    setLines((current) =>
      current.map((line) => (line.id === row.id ? { ...line, received: value } : line)),
    );
  },
}
```

`saveReceived` is the screen's persistence function. DataTable keeps the raw draft while the returned Promise is pending. Successful completion clears that draft and displays the latest consumer-provided `data`; rejection retains the same draft with its error for correction, an explicit Enter retry, or cancellation. Only successful confirmation ends the edit. Repeated Enter or a subsequent blur does not invoke an in-flight confirmation again. This delays **edit completion**, not focus navigation, and does not add a save mode, automatic retry, optimistic row state, or automatic persistence.

To customize the body, provide `error.render`. Its `error` is the original thrown value, unchanged and typed as `unknown`, because JavaScript can throw any value; `row` is the cell's current row. Custom content owns its message-safety policy; narrow to `CellEditError` before displaying its message to follow the standard UI's policy. Popover placement, open/close behavior, and the error indicator remain owned by DataTable. The body may include consumer-owned links or buttons; DataTable adds only the close button alongside it.

```tsx
error: {
  render: ({ row, error }) => (
    <div>
      <Text.p>Could not update row {row.id}</Text.p>
      <Text.p>{error instanceof CellEditError ? error.message : "Please try again later"}</Text.p>
    </div>
  ),
}
```

The renderer is called only when a callback failure exists. Returning `null` hides its content, not the captured error state. This API has no presentation `type`, inline rendering, or `cellContent` context.

Pass `error: false` when the screen owns error handling entirely:

```tsx
edit: {
  onValueCommitted: handleCommitWithOwnFeedback,
  error: false,
}
```

With `false`, DataTable preserves eager edit completion: it clears the draft before invoking the confirmation callback, does not intercept synchronous exceptions, and does not observe returned Promises. Handle failures in the callback rather than relying on a hidden error state. Neither `error: true` nor `error: {}` is needed or accepted. Switching between `error: false` and handled mode remounts the editor, discarding its local session and invalidating old results.

The cell's editing session is either idle, editing a draft, confirming that draft, or retaining a failed draft with its error. **An error never exists without its target draft.** New input clears the previous failure and invalidates older asynchronous results. A failed `onValueChange` prevents `onValueCommitted` from running; a pending change check must succeed first. A failed commit can be retried without losing its draft. Esc atomically discards the draft and error, restores the latest data, and invalidates pending results. Unmount discards the whole session; it is not persisted across page changes. Malformed numeric input retains its parse error on blur, with no committed value.

Only the returned Promise is observable. A detached operation such as `void saveReceived(...)` is outside this lifecycle; return or await the operation from the callback. The callback types remain `=> void` for compatibility with existing handlers, including async functions; successful return values are ignored. A stale completion cannot clear a newer draft, replace its error, or finish its editor. This protection does not cancel requests, undo callback side effects, roll back optimistic writes, or prevent the consumer from writing stale data, so keep the screen's own request revision or conflict handling when needed.

**Callback completion and adoption are distinct.** `onValueCommitted` is the confirmation attempt, not a notification that persistence has already succeeded. A normal return or fulfilled Promise completes that attempt; DataTable never adopts the returned value. Returning without adopting a value remains a valid consumer-owned rejection strategy: it completes the edit and returns to current data without a callback error. Throw or reject if the draft should remain available with an error.

### Data ownership and limits

The consumer's `data` is the source of truth for adopted values. Observe drafts in `onValueChange` and adopt values in `onValueCommitted`, optionally after your own validation or normalization. A normal callback completion clears the draft and returns to current data, even when you deliberately leave `data` unchanged. Throwing or returning a rejected Promise instead retains the original draft and its error until correction, successful retry, or cancellation. Tab navigation remains available in either case.

External data updates do not overwrite an active draft or emit draft callbacks themselves. Confirmation and cancellation use the latest data. With no active draft, the display follows data normally. Unmount silently discards internal drafts and callback errors without either callback; if an ordinary blur occurs before unmount, its normal behavior still applies.

There are no `edit.min`, `max`, `maxDecimals`, `required`, `validate`, or `schema` options. Required-field handling, validation rules, saving, optimistic updates, rollback, and save indicators belong to the screen. DataTable coordinates the local editing lifecycle around callback success or failure; it does not implement business rules or coordinate persistence. There is no built-in unsaved-changes or leave-page guard.

Editing does not re-run sorting or filtering: rows stay in place until the consumer supplies changed query data. Update only the changed field when persisting, and keep local rows current so later edits, row actions, and bulk actions see the intended data. Conflict resolution, consumer-state rollback, draft persistence across unmounts, and navigation guards remain outside DataTable's responsibility.

For a different editor or validation experience, leave `edit` unset and use the existing cell `render` escape hatch. A `render` supplied alongside `edit` customizes the adopted value's display, not the active draft or built-in editor. Multi-value badge editing, a custom-editor option within `edit`, multi-cell paste, fill-down, and undo history are not provided.

### Consumer-owned saving patterns

DataTable has no save modes, shared saving hook, built-in Save controls, or validation framework. The following are page-level patterns. Both examples use `onValueCommitted`; neither treats observing `onValueChange` as adopting or saving a value.

Both examples use these imports:

```tsx
import { useRef, useState } from "react";
import { Button, DataTable, createColumnHelper, useDataTable } from "@tailor-platform/app-shell";
```

Their simulated persistence rejects quantity `13` so error handling can be tried without a backend. Replace it with your application's API.

#### Immediate saving

Validate the confirmed value, adopt it with a functional field update, then persist only that field. This example permits later edits while saves are pending. A per-row request revision prevents a stale failure from rolling back a newer edit; rollback also patches only this field, preserving changes to other fields. This pattern handles its own feedback rather than throwing to the cell popover. Saved-value tracking and in-flight status remain consumer-owned.

Revision checks protect local UI updates, not server write ordering or external conflicts. For a real API, serialize writes to the same field or use server-side version checks, and reconcile/refetch after uncertain outcomes. The **Editing with Footers** example under Column footers demonstrates the same ownership boundary across editor types.

<!-- example: immediate-saving | A minimal consumer-owned field save with validation, optimistic adoption, feedback, and stale-failure-safe rollback. -->

#### Collect then submit

Confirmed values update local draft rows. Save validates those rows and persists the batch; Cancel restores the last saved rows. The page disables editing while its batch is saving to avoid replacing a later local edit with an older save result.

This batch collects **confirmed/adopted row values**, not unfinished, pending, or failed input inside editors. Save does not automatically gather drafts, wait for pending cell callbacks, or validate the table. An ordinary blur may confirm a valid direct input before a button click; malformed numeric input remains visible with parsing feedback and is not part of the batch. Clicking outside a dropdown or date-time picker cancels an ordinary unfinished search/edit, but a pending or failed candidate remains in its cell and is not part of the batch. Tell users to resolve and successfully confirm edits first. For rows that belong to a single document, use [LineItems](./line-items.md) to confirm pending cell drafts before saving. For other workflows that need to submit unfinished inputs together, use the `render` escape hatch or a dedicated form.

<!-- example: collect-then-submit | Local confirmed rows with consumer-owned Save validation, batch persistence, error feedback, and Cancel restoring saved rows. -->

## Row selection

Pass `rowSelection` to `useDataTable` to enable the checkbox column. Rows must have a string or number `id`; selected ids are their string-normalized values, and rows without an id are excluded. An empty configuration (`rowSelection: {}`) enables uncontrolled selection without a notification callback. Bulk actions belong in `rowSelection.actions`; `rowSelection: { actions: [] }` still enables checkboxes, but does not show the bulk-action bar.

### `RowSelectionOptions`

| Property             | Type                                                           | Description                                                                                                                          |
| -------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `selectedIds`        | `string[]`                                                     | Controlled selected ids. Requires `onChange` and cannot be combined with `defaultSelectedIds`.                                       |
| `defaultSelectedIds` | `string[]`                                                     | Initial selected ids in uncontrolled mode. Later changes are ignored.                                                                |
| `onChange`           | `(ids: string[]) => void`                                      | Notifies user-driven selection changes; required in controlled mode and optional in uncontrolled mode.                               |
| `actions`            | `SelectionAction[]`                                            | Optional bulk actions shown in `DataTable.Footer` while ids are selected. Omitted or empty arrays show no bar.                       |
| `selectionStrategy`  | `"leaves" \| "topmost" \| "all" \| "cascade" \| "independent"` | With `subRows`: how ticking spreads and what `selectedIds` lists. Default `"leaves"`. See [Selecting sub-rows](#selecting-sub-rows). |

### Controlled selection

Provide `selectedIds` and `onChange` together to own the selection. The `RowSelectionOptions` type requires `onChange` in controlled mode and rejects combining `selectedIds` with `defaultSelectedIds`.

Select rows to update the visible IDs, then clear them from the external button.

<!-- example: controlled-selection -->

Commands such as `toggleRowSelection(row)` request a new array through `onChange`; the rendered selection changes only when the owner updates `selectedIds`. Each command derives from the current committed value, so multiple commands before the owner commits share the same base. Compute batched changes yourself and set `selectedIds` directly instead of issuing repeated commands.

### Uncontrolled selection

Omit `selectedIds` to let the table own selection state. `defaultSelectedIds` initializes it only when the hook mounts; later changes to that default do not reset selection. `onChange` is optional.

INV-1001 starts selected. The example reads `table.selectedIds` directly; no consumer selection state is needed.

<!-- example: uncontrolled-selection -->

Keep the controlled/uncontrolled mode stable while mounted. Callbacks notify user-driven selection changes, not mounting or external `selectedIds` updates. `onSelectionChange` is deprecated but remains supported for compatibility. Replace `onSelectionChange: handleSelectionChange` with `rowSelection: { onChange: handleSelectionChange }` to keep uncontrolled notification behavior. `rowSelection.onChange` takes precedence when both callbacks are supplied, and `onSelectionChange` is used when the new configuration has no callback.

Selection spans pages. The header checkbox adds or removes only the current page's rows, preserving ids selected on other pages; `clearSelection()` clears every page. Selection stores IDs only, not row objects. Both `selectedIds` and bulk-action payloads include all selected ids, including ids whose rows have not been loaded. Fetch any records required for eligibility checks or execution in the consumer's ID-based workflow.

## Selection actions

Pass `rowSelection.actions` to `useDataTable` and, while at least one id is selected, `DataTable.Footer` becomes a bulk-action bar: the selection count, your actions, and a **Clear** button, with the footer's own children (usually `DataTable.Pagination`) kept alongside. `rowSelection: { actions }` enables uncontrolled selection without an `onChange` callback. Omitted or empty `actions` show no bar, while the `rowSelection` object still enables checkboxes. There is nothing new to compose in JSX — just keep `DataTable.Footer` in the tree.

Select rows to reveal **Record selected IDs**. The action records its click-time ID snapshot without deleting data or clearing selection.

<!-- example: selection-actions -->

Select active and inactive vendors across pages, then use **Activate inactive vendors**. The simulated operation checks eligibility against all vendors and removes only successfully activated IDs, leaving the ineligible selection in place. Toggle **Scroll inside the table** to compare a bounded table with one that scrolls with the surrounding page or example pane.

<!-- example: bulk-actions-with-pagination -->

For a destructive action, capture that snapshot and ask for confirmation. This example removes only local fixture rows; **Cancel** leaves rows and selection unchanged.

<!-- example: bulk-delete-confirmation -->

Confirmation, eligibility checks, and execution remain consumer-owned. A real application can fetch the target records, explain eligibility (for example, “Three of five selected records can be deleted; two are in use”), and report only successfully deleted IDs. Backend validation remains authoritative. Remove successful IDs from the **current** selection to preserve ineligible records and records selected after the dialog opened. Cancellation or failure must leave selection unchanged.

- **`onClick` receives a click-time snapshot of all selected ids.** The array is a copy, in selection order, including ids whose rows have not been loaded. Page visits and loaded-row availability do not change the target. Selection actions have no row-based `canApply`, automatic eligible count, or eligibility-based disabled state; the consumer owns eligibility checks, required fetching, confirmation UI, and execution. Row actions can still use `canApply` for their concrete row.
- **Return the promise from `onClick`.** While it is pending, the bar disables every action and shows a spinner on the running one, so a slow request can't be fired twice. Neither success nor rejection changes selection; there is no `keepSelection` option. A rejection is logged as `[DataTable] Selection action "…" failed`; showing it to the user is up to your handler.
- **Confirm dialogs can hand a later request back with `run`.** An `onClick` that only opens a dialog returns nothing. Keep the `run` helper and call it from the dialog's confirm button — `await run(deleteVendors(ids))` — to track that request in the bar. This only tracks pending state; it does not clear selection. Clear is disabled while a request is pending, and pending state survives the bar closing and reopening. Use controlled `rowSelection` to remove only successful ids, or call the explicit `clearSelection` helper if clearing every page is intentional.
- **Selection spans pages.** The header checkbox adds or removes only the current page; **Clear** empties everything.
- **Three actions stay inline.** The fourth onward collapse into a **More actions** menu, in array order. Put the most frequent first; a destructive action placed last sits safely in the menu. When the footer is narrower than 480px (for example, on a phone), every action moves into the menu, so the bar keeps to one line and the table rows stay visible. The menu button then gets an outline, like the inline actions, and the count is shortened to `3/240 selected` (screen readers still get `3 of 240 selected`).
- **Confirm destructive actions.** `variant: "danger"` only styles the action. Open a confirm dialog from `onClick` before deleting — see the [confirm pattern](../patterns/interaction/confirm.md).
- **The bar stays reachable.** In `<Layout fill>` the footer is already pinned. On a page that scrolls, the bar sticks to the bottom of the viewport while rows are selected and settles back into place at the end of the table. It sticks to the nearest scrolling container: inside a scrolling drawer or panel it rides that container instead, and inside a wrapper that clips its overflow (such as a card with `overflow: hidden`) it simply stays in the footer.
- **Share presentation with `rowActions`.** Both action types extend the non-generic [`DataTableAction`](#datatableaction) (`id`, `label`, `icon`, `variant`). Keep row predicates on `RowAction<TRow>` and bulk business rules in the consumer's ID-based handler.

### Accessibility

The bar is a `role="toolbar"` named "Bulk actions", so Arrow, Home, and End move between its controls (see [`Toolbar`](./toolbar.md)) while Tab still reaches each one. The selection count is announced through a polite live region from the first selection on. When the bar closes while focus is inside it — after **Clear**, or an action that clears — focus returns to the header checkbox instead of dropping to `<body>`.

## `useDataTable`

Creates the table state object to pass to `DataTable.Root`. The hook return value and `useDataTableContext()` both expose the original selection configuration as `rowSelection`, including `rowSelection.actions`. Read the current selection from `selectedIds` and update it through the selection commands.

```tsx
const table = useDataTable({
  columns,
  data,
  loading,
  control,
});
```

### Options

| Option              | Type                               | Description                                                                                                                                                                                                                                                                           |
| ------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`           | `Column<TRow>[]`                   | Column definitions. Required.                                                                                                                                                                                                                                                         |
| `data`              | `DataTableData<TRow> \| undefined` | Fetched data. Pass `undefined` while loading.                                                                                                                                                                                                                                         |
| `loading`           | `boolean`                          | When `true`, renders a loading skeleton.                                                                                                                                                                                                                                              |
| `error`             | `Error \| null`                    | When set, renders an error message in the table body.                                                                                                                                                                                                                                 |
| `control`           | `CollectionControl`                | Collection control from `useCollectionVariables()`. Required for `DataTable.Pagination` and `DataTable.Filters`.                                                                                                                                                                      |
| `rowInteraction`    | `RowInteraction<TRow>`             | One primary action definition for ordinary row clicks and a chevron link/button in the right-pinned actions column. Requires `label` and either `type: "link"` + `href`, or `type: "click"` + `onClick`; optional `getLabel` and `canApply`. See [Row interaction](#row-interaction). |
| `onClickRow`        | `(row: TRow) => void`              | **Deprecated:** use `rowInteraction` for an explicit, keyboard-accessible primary control. Legacy callback behavior remains supported; cannot be combined with `rowInteraction`.                                                                                                      |
| `tableId`           | `string`                           | Stable id used to persist per-user column layout (visibility, order, pinning) to `localStorage`. When omitted, column layout is in-memory only and resets on reload.                                                                                                                  |
| `rowActions`        | `RowAction<TRow>[]`                | Secondary actions rendered in a kebab menu, sharing the actions column with `rowInteraction` when present. The column is omitted only when neither a primary interaction nor secondary actions are configured.                                                                        |
| `rowSelection`      | `RowSelectionOptions`              | Controlled `selectedIds` + `onChange`, or uncontrolled `defaultSelectedIds` + optional `onChange`, with optional `actions`. Providing even `{}` enables checkboxes. See [Row selection](#row-selection).                                                                              |
| `onSelectionChange` | `(ids: string[]) => void`          | **Deprecated:** use `rowSelection.onChange`. Still supported for compatibility; enables checkboxes and is used when the new callback is absent.                                                                                                                                       |
| `rowExpansion`      | `RowExpansionOptions<TRow>`        | Expandable detail rows: `render`, plus optional `canExpand` / `getLabel`, and `expandedIds` + `onChange` together for controlled mode. See [Expandable rows](#expandable-rows).                                                                                                       |
| `subRows`           | `SubRowsOptions<TRow>`             | Nested rows: `getSubRows`, `hierarchyColumn` (a `HierarchyColumn<TRow>`), and `expandedIds` + `onExpandedChange` or `defaultExpandedIds`. Can't be combined with `rowExpansion`. See [Sub-rows](#sub-rows).                                                                           |
| `sort`              | `false \| { multiple?: boolean }`  | Sort behaviour. `false` disables sorting entirely. `{ multiple: true }` enables multi-column sorting. Omit or pass `{}` for single-column sort (default).                                                                                                                             |

### `DataTableData`

| Property   | Type             | Description                                                          |
| ---------- | ---------------- | -------------------------------------------------------------------- |
| `rows`     | `TRow[]`         | Row data to display.                                                 |
| `pageInfo` | `PageInfo`       | Cursor pagination info from the API.                                 |
| `total`    | `number \| null` | Total record count. Used for First/Last navigation and page counter. |

## `Column`

A column definition passed to `useDataTable`. `Column<TRow>` is a discriminated union on `type` — the shapes of `typeOptions`, `accessor`, and optional `edit` are narrowed per branch, so mismatches are compile errors rather than silent runtime no-ops. See [Inline editing](#inline-editing) for typed editors and their change-notification contract.

### Shared fields

| Property       | Type                                                                                                             | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`        | `string`                                                                                                         | Column header text. Omit for icon-only columns.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `header`       | `(ctx: HeaderRenderContext) => ReactNode`                                                                        | Custom header renderer. Presentation only. When omitted, the built-in header renders `label` and owns the sort button/indicator. When provided, the return value replaces the built-in header entirely; sortable custom headers receive `sortDirection`, `sortIndex`, `sortCount`, and `activateSort()` via `ctx` and must render their own click surface for left-click sorting. The header context menu still uses the column metadata (`label`, `sort`, etc.).                                                 |
| `footer`       | `string \| ((ctx: FooterRenderContext<TRow>) => ReactNode)`                                                      | Optional static string or column footer renderer, including callbacks created by `aggregations`. Renderers receive current `data.rows` (the current page, not selected rows or all records). Enables the automatic sticky `<tfoot>` row; no default content or typed formatting is applied. See [Column footers](#column-footers).                                                                                                                                                                                |
| `render`       | `(row: TRow) => ReactNode`                                                                                       | Renders the cell content. Presentation only. Optional — overrides the built-in `type` display renderer when set, not an editor configured through `edit`. Leave `edit` unset to draw your own editor with `render`. Built-in behaviors that need the raw value (truncate tooltip, cell copy/filter context-menu actions) still resolve it from `accessor` first, then `row[col.id]`, and only fall back to the return value of `render(row)` when it is a primitive (`string`, `number`, `boolean`, or `bigint`). |
| `skipRowClick` | `boolean`                                                                                                        | Excludes the whole cell from `rowInteraction` click activation without stopping event propagation. Defaults to `false`. See [Cell controls and event propagation](#cell-controls-and-event-propagation).                                                                                                                                                                                                                                                                                                          |
| `id`           | `string`                                                                                                         | Stable identifier for column visibility, persisted layout state, raw-value fallback (`row[col.id]`), and the React key. Falls back to `label` when omitted. Set this explicitly when `label` is absent, not unique, or when a custom-rendered column should still participate in built-in cell behaviors that need a raw value.                                                                                                                                                                                   |
| `headerProps`  | `(ctx: HeaderRenderContext) => Pick<ComponentProps<"th">, "className" \| "style" \| "title"> \| undefined`       | Sets classes, inline styles, and a native title on this column's `<th>` based on the header context. Return `undefined` to keep the defaults. Does not replace header content or sorting. Column width and sticky positioning take precedence over inline styles. See [Header styling](#header-styling).                                                                                                                                                                                                          |
| `cellProps`    | `(row: TRow) => Pick<ComponentProps<"td">, "className" \| "style" \| "title"> \| undefined`                      | Sets classes, inline styles, and a native title on the data-cell `<td>`. Column width and sticky positioning take precedence over inline styles. See [Per-cell styling](#per-cell-styling).                                                                                                                                                                                                                                                                                                                       |
| `footerProps`  | `(ctx: FooterRenderContext<TRow>) => Pick<ComponentProps<"td">, "className" \| "style" \| "title"> \| undefined` | Sets classes, inline styles, and a native title on this column's footer `<td>` based on current rows. Return `undefined` to keep the defaults. Does not create a footer row or replace its content. Column width and sticky positioning take precedence. See [Footer styling](#footer-styling).                                                                                                                                                                                                                   |
| `width`        | `number`                                                                                                         | Fixed column width in pixels. Optional.                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `pin`          | `"left" \| "right"`                                                                                              | Freezes the column to that edge so it stays visible during horizontal scroll (the default; the user can override it via the toolbar's column-settings control). Sticky offsets are measured from the rendered layout, so `width` isn't required — but setting `width` on pinned columns is recommended for stable sizing. The selection and expand columns auto-pin left and the row-actions column auto-pin right.                                                                                               |
| `align`        | `"left" \| "right"`                                                                                              | Horizontal alignment. Defaults to `"right"` for `type: "number"` and `type: "money"`; `"left"` otherwise. Pass `"left"` to opt a numeric column out.                                                                                                                                                                                                                                                                                                                                                              |
| `truncate`     | `boolean`                                                                                                        | Truncate overflowing text with an ellipsis. Wires up an app-shell `<Tooltip>` automatically when the resolved raw cell value is a string or number (`accessor` first, then `row[col.id]`). With `inferColumns`, no explicit `accessor` is needed because `id` is pinned to the field name. Requires another column to anchor the row width (`width` on a neighbor, or a fixed-size column like selection / row actions).                                                                                          |
| `accessor`     | _(narrowed per `type`)_                                                                                          | Extracts the raw value. This is the primary source of truth for built-in behaviors that need a value independent of presentation (typed rendering, truncate tooltip, cell copy/filter context-menu actions). The return type is narrowed per `type` branch — returning an array is a compile error on all typed columns except `badge`, and returning a plain object is a compile error on all typed columns. Untyped columns (`type` omitted) retain `unknown`. `null` and `undefined` are always allowed.       |
| `sort`         | `SortConfig`                                                                                                     | Sort configuration. When set, the column participates in the built-in sort behaviors: the default clickable header and the header context-menu sort submenu. Custom headers still need to call `ctx.activateSort()` to opt into left-click sorting.                                                                                                                                                                                                                                                               |
| `filter`       | `FilterConfig`                                                                                                   | Filter configuration. When set, the column appears as an option in `DataTable.Filters` and can also drive the cell **Add filter** context-menu submenu when collection `control` is available. The cell menu narrows this to single-value operators only.                                                                                                                                                                                                                                                         |

### `type`-specific fields

| `type`      | `typeOptions`                                                | Optional `edit`               |
| ----------- | ------------------------------------------------------------ | ----------------------------- |
| _(omitted)_ | _(not allowed; provide `render` to draw the cell)_           | _(not allowed)_               |
| `"text"`    | _(not allowed)_                                              | `TextCellEditOptions<TRow>`   |
| `"number"`  | `NumberCellOptions`                                          | `NumberCellEditOptions<TRow>` |
| `"money"`   | `MoneyCellOptions<TRow>`                                     | `NumberCellEditOptions<TRow>` |
| `"date"`    | `DateCellOptions`                                            | `DateCellEditOptions<TRow>`   |
| `"badge"`   | `BadgeCellOptions`                                           | `BadgeCellEditOptions<TRow>`  |
| `"link"`    | **Required** — `LinkCellOptions<TRow>` (must include `href`) | `TextCellEditOptions<TRow>`   |

## Cell types

When `type` is set, the cell is rendered from `accessor(row)` (or `row[id]` when `accessor` is omitted) using a built-in renderer. Pass `render` to override on a per-column basis.

```tsx
column({
  label: "Total",
  accessor: (row) => row.total,
  type: "money",
  typeOptions: { currency: "USD", maxDecimals: 4 },
});
```

| `type`   | Accessor return type                                                                     | Value handling                                                            | Options interface                                                                                                             |
| -------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `text`   | `string \| number \| boolean \| bigint \| null \| undefined`                             | `String(value)` — falls back to `—` when nullish.                         | _(no options)_                                                                                                                |
| `number` | `number \| null \| undefined`                                                            | `Intl.NumberFormat`. `—` for nullish / NaN.                               | `NumberCellOptions`: `minDecimals`, `maxDecimals`, `locale`                                                                   |
| `money`  | `number \| null \| undefined`                                                            | `Intl.NumberFormat` currency. `—` for nullish.                            | `MoneyCellOptions<TRow>`: `currency` (string or `(row) => string`), `currencySign`, `maxDecimals`, `locale`                   |
| `date`   | `Date \| string \| number \| null \| undefined`                                          | `Intl.DateTimeFormat`. Accepts `Date`/ISO/epoch.                          | `DateCellOptions`: `dateFormat` (`"short"` \| `"long"` \| `"datetime"`), `locale`                                             |
| `badge`  | `string \| number \| boolean \| null \| undefined \| Array<string \| number \| boolean>` | `<Badge>` keyed off the stringified value. Arrays render multiple badges. | `BadgeCellOptions`: `badgeVariantMap`, `badgeLabelMap`, `defaultBadgeVariant` (defaults to `"outline-neutral"`), `maxVisible` |
| `link`   | `string \| number \| boolean \| null \| undefined`                                       | app-shell `<Link>` to `typeOptions.href(row)`.                            | `LinkCellOptions<TRow>`: `href: (row) => string \| null \| undefined` (returning nullish renders plain text; **required**)    |

Empty values (`null`, `undefined`, `""`) render a muted `—` placeholder for every type. Use `render` for custom empty-state handling.

The discriminated-union shape means:

```tsx
// ❌ Compile error — badgeVariantMap is not a money option
column({ type: "money", accessor: (r) => r.total, typeOptions: { badgeVariantMap: {} } });

// ❌ Compile error — link columns must provide typeOptions.href
column({ type: "link", accessor: (r) => r.title });

// ❌ Compile error — text columns reject typeOptions entirely
column({ type: "text", accessor: (r) => r.title, typeOptions: { locale: "en-US" } });

// ❌ Compile error — text/number/money/link accessor cannot return an array or object
column({ type: "text", accessor: (row) => row.tags }); // row.tags is string[]
column({ type: "number", accessor: (row) => row.meta }); // row.meta is an object
```

## Adding a typed column

Each column type follows the same three-step shape: pick a `type`, point `accessor` at the value, and pass `typeOptions` for the type-specific bits. `label`, `sort`, `filter`, `align`, `width`, and `id` work the same regardless of `type`.

### `text` — plain string

Compare a normal string with empty and null values.

<!-- example: text-cells -->

- `null` / `undefined` / `""` render a muted `—`.
- No `typeOptions` are accepted on `text` columns.
- Omit `type` entirely if you want to keep `render` required for that column.

### `number` — locale-formatted number

The same quantity is shown as whole units and with decimal precision. Zero remains a number; null becomes the placeholder.

<!-- example: number-cells -->

- `minDecimals` / `maxDecimals` default to `0`.
- `maxDecimals` defaults to `minDecimals` when only `minDecimals` is set — pass both for ranges (e.g. `min: 2, max: 4`).
- `NaN` and `null` render the `—` placeholder.

### `money` — currency

Use a fixed currency or read it from each row. This example formats the same amount in both ways; formatting does not perform currency conversion.

<!-- example: money-cells -->

- Default `currency` is `"USD"` when omitted or when the accessor returns falsy.
- `currencySign` accepts `"standard"` (the default) or `"accounting"`. Accounting notation follows the locale; for example, a negative USD amount in `en-US` displays as `($12.35)`. Invalid currency codes retain this setting when falling back to USD.
- Invalid ISO codes fall back to USD (rather than throwing).
- The minimum decimals always stays at the currency default (2 for USD, 0 for JPY); `maxDecimals` raises the cap without padding with trailing zeros.

### `date` — formatted date

Compare short, long, and date-time formats for the same instant. Timestamp output follows the containing AppShell timezone.

<!-- example: date-cells -->

| `dateFormat`        | Example output         |
| ------------------- | ---------------------- |
| `"short"` (default) | `Apr 9, 2026`          |
| `"long"`            | `April 9, 2026`        |
| `"datetime"`        | `Apr 9, 2026, 3:45 PM` |

- Accepts a `Date`, an ISO 8601 string, or epoch milliseconds.
- Invalid dates render the `—` placeholder.

### `badge` — status pill

Map status values to labels and variants, with a fallback for an unmapped value.

<!-- example: badge-cells -->

- The cell value is stringified before lookup, so `accessor` can return strings, numbers, or booleans.
- `accessor` may also return an **array** of values — each item is rendered as a separate badge.
- Unmapped values render with `defaultBadgeVariant` (or `"outline-neutral"`) and the raw stringified value as the label.

#### Array badges with overflow

Use `maxVisible` to cap the number of badges shown. Extra values are hidden behind a hover popover:

Hover the overflow count to inspect the remaining tags.

<!-- example: array-badges -->

### `link` — clickable text

The links below navigate to real documentation pages. The final row has a null destination and renders as plain text.

<!-- example: link-cells -->

- `href` is **required** on `link` columns — it's enforced by the type.
- Returning `null` / `undefined` from `href` renders the cell value as plain text (useful for "no detail page yet" rows).
- Uses the app-shell `<Link>` (react-router) so SPA navigation is preserved. For external URLs, fall back to `render` with a plain `<a>`.

### Overriding a built-in renderer

`render` always wins over the built-in renderer, so the escape hatch stays open per column:

The stock renderer adds custom markup while the accessor retains the raw numeric value for built-in behaviors such as copying from the cell menu.

<!-- example: custom-renderer -->

### Combining `type` with `inferColumns`

`inferColumns` returned by `createColumnHelper` derives `label`, `sort`, `filter`, and `id` from TailorDB metadata generated by `@tailor-platform/sdk-plugin-app-shell`. You can layer a `type` on top to get a built-in renderer without losing the inferred sort/filter config. The runnable [metadata filter playground](#filter-types-and-operators) shows this composition with local metadata; the integration snippet below uses generated application metadata:

```tsx
const infer = inferColumns(tableMetadata.order);

const columns = [
  // Inferred column — displays row[id] as plain text
  column(infer("reference")),

  // Inferred datetime column, swapped to a `date` cell with long format
  column({
    ...infer("placedAt"),
    type: "date",
    typeOptions: { dateFormat: "long" },
    accessor: (row) => row.placedAt,
  }),

  // Inferred enum column, rendered as a badge
  column({
    ...infer("status"),
    type: "badge",
    accessor: (row) => row.status,
    typeOptions: {
      badgeVariantMap: { active: "success", draft: "neutral" },
    },
  }),
];
```

When you spread `...infer("field")`, add `accessor` when you want a typed renderer to read a specific value — built-in renderers read from `accessor` (or `row[id]`).

## `FilterConfig`

The `filter` property on a column accepts the same base shape as `FilterConfig`, plus a DataTable-only `operators` allowlist. When set, the column becomes filterable in `DataTable.Filters` — available in the **Add filter** panel, and rendered as a segmented chip once active.

| Property    | Type                                             | Description                                                                                                    |
| ----------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `field`     | `string`                                         | API field name used in the generated query input.                                                              |
| `type`      | `FilterType`                                     | Filter editor type (see table below).                                                                          |
| `options`   | `SelectOption[]`                                 | Required when `type` is `"enum"`. List of selectable values.                                                   |
| `operators` | `readonly [FilterOperator, ...FilterOperator[]]` | Optional non-empty DataTable UI allowlist. Order controls menu order and, when provided, the default operator. |

`operators` only narrows what the built-in DataTable filter UI shows. Programmatic `CollectionControl.addFilter(...)`, URL state, and saved/persisted filters still use the broader backend operator set. When `operators` is omitted, the built-in UI keeps the normal default for that field type (for example, string fields still default to `contains`).

### Adding and editing filters

`DataTable.Filters` renders active filters as segmented chips followed by an **Add filter** button:

- **Add filter panel** — a single popover laid out in up to three columns: **field ▸ condition ▸ value**. The condition column appears for fields with more than one operator (number, date/time, string); single-operator fields (enum, uuid) go straight to the value. Enter a value and click **Apply**; the panel stays open so several filters can be added in a row.
- **Segmented chip** — each active filter shows `field │ operator │ value │ ✕`. The operator segment opens a searchable dropdown to change the condition; the value segment reopens the type-specific editor; `✕` removes the filter. Multi-select enum values are summarized as "N items" (e.g. "2 statuses").

### Filter Types and Operators

| Type       | Input editor                 | Supported operators                                                                                          |
| ---------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `string`   | Text                         | `eq`, `ne`, `contains`, `notContains`, `hasPrefix`, `hasSuffix`, `notHasPrefix`, `notHasSuffix`, `in`, `nin` |
| `number`   | Number                       | `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, **`between`**, `in`, `nin`                                             |
| `decimal`  | Decimal text (string value)  | `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, **`between`**, `in`, `nin`                                             |
| `datetime` | Calendar / DatePicker + Time | `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, **`between`**, `in`, `nin`                                             |
| `date`     | **Calendar / DatePicker**    | `eq` (_exact date_), `gte` (_on or after_), `lte` (_on or before_), **`between`**                            |
| `time`     | Time                         | `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, **`between`**, `in`, `nin`                                             |
| `enum`     | Dropdown                     | `eq`, `ne`, `in`, `nin`                                                                                      |
| `boolean`  | Toggle                       | `eq`, `ne`                                                                                                   |
| `uuid`     | Text                         | `eq`, `ne`, `in`, `nin`                                                                                      |

When the `between` operator is selected on a `number`, `decimal`, `datetime`, `date`, or `time` column, the value editor renders a range input with **min**/**max** (or **From**/**To** for dates) bounds.

Try the decimal, date, datetime, time, boolean, and UUID editors generated from local metadata. This playground demonstrates editor behavior and query generation only: it does not fetch records or apply filters to a result table. Decimal values remain strings, and datetime values are normalized using the containing AppShell timezone.

<!-- example: metadata-filters -->

### Decimal Filters

TailorDB `db.decimal()` fields are generated as metadata `type: "decimal"`. They support numeric sort and filter operators, but values remain **strings**, matching the GraphQL `Decimal` scalar without JavaScript number rounding. Scalar filters, `in`/`nin` arrays, and `between` bounds all use strings in `variables.query`.

The editor accepts signed decimal and scientific notation (for example, `"9007199254740993.123456789"` or `"1.23e-10"`) and checks range ordering without rounding. Sorting is delegated to the backend. As with `number`, `in`/`nin` are available programmatically, not in the built-in editor.

Regenerate metadata with the updated SDK plugin to replace older decimal fields marked as `"number"`. Decimal metadata does not select a numeric cell renderer; the default text rendering preserves the original value.

### Datetime Filters and Business Timezones

> **Important:** Set [`AppShell.timeZone`](./app-shell.md#timezone) explicitly when datetime filters must follow a shared business timezone. Without it, the filter editors use each user's local timezone. Users in different timezones can enter the same date and time but search against different instants, causing expected records to be missed. Setting `locale` alone does **not** set the timezone.

`locale` and `timeZone` are independent:

| Setting    | Controls                                                                             | Example        |
| ---------- | ------------------------------------------------------------------------------------ | -------------- |
| `locale`   | UI language and locale-specific date/time formatting                                 | `"ja-JP"`      |
| `timeZone` | The timezone used to interpret the date and time selected in datetime filter editors | `"Asia/Tokyo"` |

For example, a Japanese-language application can use a US business timezone. Choose the timezone that defines the business's date boundaries, not one inferred from the UI language or the user's location:

```tsx
import { AppShell } from "@tailor-platform/app-shell";

<AppShell modules={modules} locale="ja-JP" timeZone="America/New_York">
  {/* Existing application content */}
</AppShell>;
```

Use an IANA timezone such as `"Asia/Tokyo"` or `"America/New_York"`, rather than a fixed UTC offset, so daylight-saving changes are accounted for. If per-user local-time filtering is intentional, leave `timeZone` unset; otherwise, configure the shared business timezone even when every user has the same `locale`.

#### Local input, RFC 3339 output

The datetime editor shows the date and time in the configured timezone, but sends an **instant** — a specific point in time — as an RFC 3339 UTC string. For example, the same input `2026-10-09 00:00` produces:

| Timezone used by the editor | Serialized filter value    |
| --------------------------- | -------------------------- |
| `Asia/Tokyo`                | `2026-10-08T15:00:00.000Z` |
| `America/New_York`          | `2026-10-09T04:00:00.000Z` |

Applying or updating a datetime filter through `DataTable.Filters` passes these strings to `CollectionControl.addFilter`, so consumers reading `control.filters` receive UTC instants rather than timezone-less local datetime strings. A `between` filter serializes both `min` and `max` as instants. Existing RFC 3339 values are displayed in the editor's timezone without changing the instant they represent. `date` and `time` filters retain their `YYYY-MM-DD` and `HH:mm` formats.

A datetime `eq` filter matches one instant, not every record on a calendar day. To search a whole business day on a datetime field, use the start of that day as an inclusive lower bound and the start of the next day as an exclusive upper bound in the backend query. Calculate both boundaries in the business timezone; do not assume every day is exactly 24 hours.

When `tableMetadata` is supplied to `useCollectionVariables` or `useURLCollectionVariables`, datetime filters are normalized before the first query and before `addFilter` or `setFilters` updates the state. This also covers filters restored from URLs or saved views. Timezone-less legacy datetime strings are interpreted in the AppShell timezone; values with `Z` or an explicit offset retain their original instant. Single values, `in` / `nin` arrays, and both bounds of `between` filters are normalized. Invalid datetime values throw a `TypeError` rather than silently removing a search constraint; invalid updates leave the previous filter state unchanged. Datetime strings must use the ISO date-and-time form with `T`; date-only strings and browser-specific date formats are not accepted for datetime fields. If migrating legacy values, first establish which timezone they originally represented.

Without `tableMetadata`, the collection hook cannot distinguish datetime fields from ordinary strings and leaves filter values unchanged. Supply RFC 3339 datetime values with an explicit timezone in programmatic or persisted filters on this path. Setting a DataTable column's `filter.type` configures the UI but does not supply metadata to the collection hook.

Built-in `type: "date"` cells display timestamps in the AppShell timezone, and the cell menu uses that same timezone when adding a temporal filter. Date-only `YYYY-MM-DD` cell values retain their calendar date instead of shifting to the previous or next day. The setting does not change the browser's default timezone: when using `Intl.DateTimeFormat` in a custom cell renderer, pass the same timezone explicitly if its output must agree with the filters.

#### Calendar dates are not instants

Use the `date` field/filter type for values whose meaning is a calendar date, such as a purchase-order date or an accounting date. `2026-10-09` should remain that date regardless of where the user is located. Use `datetime` for events that occurred at a particular instant, such as a record's creation time.

If an existing backend stores document dates as datetime instants, a shared business timezone can make filter boundaries consistent, but it does not fix that data model. Changing only the column's filter type to `date` does not migrate the stored values or change the backend's query contract. Align the backend field type, data, and filters when moving to date-only semantics.

### Date Filters

`date` columns render app-shell date components as the value editor: single-value operators (`eq` / `gte` / `lte`) use an inline `Calendar`, and the `between` range uses two [`DatePicker`](./date-picker.md) **From** / **To** fields. (The range fields are a stopgap — they'll be replaced with a single range calendar once date-range support lands in the date-picker component.) `date` columns also present a friendlier, slimmer operator set:

| Operator  | Label          | Meaning                    |
| --------- | -------------- | -------------------------- |
| `eq`      | _exact date_   | matches that calendar date |
| `gte`     | _on or after_  | on or after (inclusive)    |
| `lte`     | _on or before_ | on or before (inclusive)   |
| `between` | _between_      | inclusive min–max range    |

`gt` / `lt` / `ne` are intentionally dropped — the inclusive _on or after_ / _on or before_ cover the intent. The filter chip shows the value as a locale-formatted date (e.g. `15 Jun 2026`), and the picker resolves its locale/timezone from the AppShell context. (Only `date` is remapped this way; `datetime` and `time` keep the full numeric operator set. Datetime editors pair a calendar/date picker with a time input; `time` uses a native time input.)

### String Filter Case Sensitivity

When you add a string filter through the DataTable UI, it starts **case-insensitive**: the UI sets `caseSensitive: false`. Use the **"Case sensitive"** checkbox in the filter chip to match case.

When adding a filter programmatically with `CollectionControl.addFilter`, pass `caseSensitive: false` to match case-insensitively:

```tsx
control.addFilter("title", "contains", "acme", { caseSensitive: false });
```

You can also set `caseSensitive` directly on a `Filter` object when using `params.initialFilters` in `useCollectionVariables`:

```tsx
const { variables, control } = useCollectionVariables({
  params: {
    initialFilters: [{ field: "title", operator: "contains", value: "acme", caseSensitive: true }],
  },
});
```

Only an explicit `caseSensitive: false` uses the Tailor Platform `regex` operator with an `(?i)` prefix. When `caseSensitive` is `true` or omitted, the filter uses its original operator and matches case.

## `RowAction`

A row action in the kebab-menu column. `RowAction<TRow>` extends the non-generic [`DataTableAction`](#datatableaction) (`id`, `label`, `icon`, `variant`) and adds row-based behavior.

| Property     | Type                     | Description                                                                                                                     |
| ------------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `canApply`   | `(row: TRow) => boolean` | Return `false` to disable the action for a given row.                                                                           |
| `isDisabled` | `(row: TRow) => boolean` | **Deprecated** — use `canApply`, which reads the other way round. Still honoured: the action is disabled if either one says so. |
| `onClick`    | `(row: TRow) => void`    | Called when the action is clicked.                                                                                              |

Use a row's menu to **Approve** a draft. The action is disabled for an already-approved row. Clicking the row itself displays its reference without navigating away.

<!-- example: row-actions -->

## `SelectionAction`

A non-generic bulk action for selected ids. Extends [`DataTableAction`](#datatableaction). See [Selection actions](#selection-actions).

| Property  | Type                                                                           | Description                                                                                                                                                                                                       |
| --------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onClick` | `(ids: string[], helpers: SelectionActionHelpers) => void \| Promise<unknown>` | Receives a copy of all selected ids at click time, including unloaded ids. Return a promise, or pass a later request to `helpers.run`, for pending-state tracking only. Selection is never cleared automatically. |

`SelectionActionHelpers` provides `clearSelection(): void` to explicitly clear every page and `run<T>(request: PromiseLike<T>): PromiseLike<T>` to track a later request without changing selection. Eligibility, fetching, confirmation, execution, and result-based selection updates belong to the consumer.

## `DataTableAction`

Non-generic presentation shared by `RowAction<TRow>` and `SelectionAction`. Share these fields, not eligibility rules: row actions can evaluate a concrete row, while selection actions operate on ids.

| Property  | Type                    | Description                                                                                                               |
| --------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `id`      | `string`                | Stable identifier for the action.                                                                                         |
| `label`   | `string`                | Display label — the menu item for a row action, the button (or **More actions** item) for a selection action.             |
| `icon`    | `ReactNode`             | Optional icon shown beside the label.                                                                                     |
| `variant` | `"default" \| "danger"` | Visual style. A danger action still needs its own confirmation step. `"destructive"` is a deprecated name for `"danger"`. |

```tsx
const archive: DataTableAction = {
  id: "archive",
  label: "Archive",
};

useDataTable<Order>({
  columns,
  data,
  rowActions: [
    {
      ...archive,
      canApply: (order) => order.status !== "Archived",
      onClick: (order) => archiveOrders([order.id]),
    },
  ],
  rowSelection: {
    actions: [{ ...archive, onClick: (ids) => archiveOrders(ids) }],
  },
});
```

## `createColumnHelper`

Factory that captures the row type once and returns `column` and `inferColumns` with `TRow` already bound. Prefer this over the standalone `column()` function to avoid repeating the generic parameter. Selector-based `aggregations` are imported separately; inline footer selectors infer their row type from the column definition.

```tsx
const { column, inferColumns } = createColumnHelper<Order>();
```

### `column(options)`

Defines a column with an explicit render function.

```tsx
column({ label: "Name", render: (row) => row.name });
column({ label: "Actions", render: (row) => <button>Edit {row.name}</button> });
```

### `inferColumns(tableMetadata)`

Binds table metadata and returns a per-field column factory. The factory derives `label`, `sort`, `filter` config, and `id` automatically from the field's metadata. `id` is always pinned to the metadata field name — this stabilizes the React key / column-visibility identifier and enables the `truncate` tooltip without an explicit `accessor`. Applications normally use metadata generated by `@tailor-platform/sdk-plugin-app-shell`; the runnable [metadata filter playground](#filter-types-and-operators) uses a small local metadata fixture.

```tsx
const infer = inferColumns(tableMetadata.order);

const columns = [
  column(infer("title")),
  column(infer("status")),
  column({ ...infer("createdAt"), render: (row) => formatDate(row.createdAt) }),
];
```

The factory accepts an optional second argument to override per-column defaults:

| Option   | Type                                                                        | Default                                     | Description                                                                                                                              |
| -------- | --------------------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `label`  | `string`                                                                    | Field `description` or `name` from metadata | Override the column header text.                                                                                                         |
| `width`  | `number`                                                                    | —                                           | Fixed column width in pixels.                                                                                                            |
| `sort`   | `boolean`                                                                   | `true`                                      | Set to `false` to suppress the auto-generated sort config.                                                                               |
| `filter` | `boolean \| { operators?: readonly [FilterOperator, ...FilterOperator[]] }` | `true`                                      | Set to `false` to suppress the auto-generated filter config, or pass a non-empty `operators` allowlist to narrow the built-in filter UI. |

Like `column.filter`, `operators` only affects the built-in DataTable UI. Order controls menu order and, when provided, the default operator. Programmatic `CollectionControl.addFilter(...)`, URL state, and saved/persisted filters still accept the broader backend operator set.

## `useCollectionVariables`

Manages collection query state (filters, sort, pagination) and derives `variables` for GraphQL queries.

```tsx
const { variables, control } = useCollectionVariables({
  params: { pageSize: 20 },
});

// variables.pagination → { first, after? } or { last, before? }
// variables.query      → filter input object (undefined when no filters are active)
// variables.order      → sort input array or undefined
```

When you need an object for `Object.keys` or destructuring, use `variables.query ?? {}`. The runnable [filtering](#datatablefilters-props), [sorting](#reading-sort-state), and [pagination](#datatablepagination-props) examples show how control state changes the displayed fixture rows; the [metadata playground](#filter-types-and-operators) exposes generated queries for the other filter editors.

### Options

| Option                  | Type                                 | Description                                                                                                                                      |
| ----------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `params.pageSize`       | `number`                             | Initial page size. Default: `20`.                                                                                                                |
| `params.initialFilters` | `Filter[]`                           | Filters applied on first render.                                                                                                                 |
| `params.initialSort`    | `SortState[]`                        | Sort applied on first render.                                                                                                                    |
| `tableMetadata`         | `TableMetadata`                      | Generated table metadata. Enables typed variables and datetime normalization (see [Datetime filters](#datetime-filters-and-business-timezones)). |
| `onParamsChange`        | `(params: CollectionParams) => void` | Called after each filter, sort, or page-size change with the current params.                                                                     |

### Return Value

| Property    | Type                  | Description                                                    |
| ----------- | --------------------- | -------------------------------------------------------------- |
| `variables` | `CollectionVariables` | Derived `query`, `order`, and `pagination` sub-properties.     |
| `control`   | `CollectionControl`   | State and methods for filter, sort, and pagination management. |

`useCollectionVariables` is decoupled from `DataTable` by design — the hook owns only query state and exposes plain variables. Any collection-based view (Kanban, Gantt, custom components) can use the same hook without modification.

### Typed query variables

When using typed GraphQL documents (`TypedDocumentNode`), pass `tableMetadata` to `useCollectionVariables`. This narrows `variables.query` and `variables.order` from `unknown` to the precise types expected by the generated document.

```tsx
import { tableMetadata } from "@/generated/app-shell-datatable.generated";

const { variables, control } = useCollectionVariables({
  tableMetadata: tableMetadata.order,
  params: { pageSize: 20 },
});

// variables.query is now BuildQueryVariables<typeof tableMetadata.order> | undefined
// variables.order is now { field: OrderableFieldName; direction: "Asc" | "Desc" }[]
const [result] = useQuery({
  query: LIST_ORDERS, // TypedDocumentNode — variables are fully type-checked
  variables: {
    ...variables.pagination,
    query: variables.query,
    order: variables.order,
  },
});
```

### Combining an external predicate

Where a screen narrows the list outside the filter chips — a preset that a single filter can't express, or a forced scope such as "only my records" — combine that predicate with `variables.query` using `and` rather than spreading the two objects together:

```tsx
const query = presetPredicate ? { and: [presetPredicate, variables.query] } : variables.query;
```

A spread silently drops one side whenever both name the same field (a "Posted" preset plus a Status filter chip). Going through `and` also leaves `control.filters` untouched, so the external predicate does not appear as a removable filter chip.

Changing the external predicate must reset pagination in the **same event** that changes it, not from a following effect — otherwise the query dispatches first and sends the previous cursor against the new predicate.

```tsx
const selectPreset = (id: string) => {
  setPresetId(id);
  control.resetPage();
};
```

## `useURLCollectionVariables`

Wraps `useCollectionVariables` with automatic URL persistence. It seeds filter, sort, and page-size state from the current URL search params on mount and writes changes back to the URL as the user interacts with the table — using `replace` navigation so individual interactions don't push new history entries.

Use this instead of `useCollectionVariables` when you want filters, sort, and pagination to survive page refreshes and be shareable via URL.

```tsx
import { useURLCollectionVariables } from "@tailor-platform/app-shell";

const { variables, control } = useURLCollectionVariables({
  tableMetadata,
  params: { pageSize: 20 },
});
```

The return value is identical to `useCollectionVariables` — `variables` and `control`.

### Options

All options accepted by `useCollectionVariables` are accepted here too. `tableMetadata` is optional but recommended for typed variables and correct URL round-tripping of typed field values (numbers and booleans are preserved correctly, and datetime filters are normalized to RFC 3339 instants before querying).

### URL format

| State      | URL key                | Example               |
| ---------- | ---------------------- | --------------------- |
| `pageSize` | `p`                    | `?p=20`               |
| Sort       | `s`                    | `?s=createdAt:desc`   |
| Filter     | `f.<field>:<operator>` | `?f.status:eq=ACTIVE` |

When a filter explicitly sets `caseSensitive`, the value keeps its existing URL key and a separate `f.<field>:<operator>:cs` parameter stores `true` or `false`, for example `?f.title:contains=Alice&f.title:contains:cs=false`. `cs` is short for `caseSensitive`; named flags are independent of their order in the URL. Both the filter value and the setting survive a refresh or shared link. URLs without `:cs`, including older links, leave `caseSensitive` unset. String filters from these URLs use their original operators and match case.

Cursor position is deliberately not persisted — `CollectionControl` owns it internally. A refresh or a shared link restores filters, sort and page size, and returns to the first page.

### Custom search-params binding: `withURLCollectionState`

If you need URL persistence but cannot use react-router's `useSearchParams` (e.g. a different router or test environment), use the pure `withURLCollectionState` decorator to compose URL state with `useCollectionVariables` directly:

This preview supplies a local `URLSearchParams` binding and displays its serialized query string alongside the collection variables. It does **not** change the docs-browser URL or demonstrate browser-refresh persistence. In an application, replace the local binding with your router's `useSearchParams()` result.

<!-- example: collection-url-state -->

`withURLCollectionState` returns augmented `useCollectionVariables` options — it does not call the hook itself. The `[searchParams, setSearchParams]` tuple must match the `URLSearchParams` + setter shape that `useSearchParams()` returns.

## `useDataTableContext`

Accesses the full DataTable state from any component rendered inside `DataTable.Root`. Use this to build custom sub-components when the built-in ones don't fit.

A child of `DataTable.Root` can read the selected count and clear selection without receiving the table object as a prop. Select rows, then try the custom control below the table.

<!-- example: table-context -->

The selection is here too — `selectedIds`, `selectAllRows` / `deselectAllRows` for the current page, and `clearSelection` — for the rare case the built-in [selection actions](#selection-actions) bar doesn't fit. Selection exposes IDs only; consumers fetch any row objects they need.

## SDK Plugin (`@tailor-platform/sdk-plugin-app-shell`)

The SDK plugin generates `tableMetadata` from TailorDB table definitions at generate time. This metadata bridges your schema to the DataTable — it specifies how each field should be rendered and filtered (e.g. date pickers for datetime fields, dropdown for enum fields).

Register the plugin in `tailor.config.ts` and run `tailor generate`:

```ts
import { definePlugins } from "@tailor-platform/sdk";
import { appShellPlugin } from "@tailor-platform/sdk-plugin-app-shell";

export const plugins = definePlugins(
  appShellPlugin({
    dataTable: {
      metadataOutputPath: "src/generated/app-shell-datatable.generated.ts",
    },
  }),
);
```

The generated file exports `tableMetadata`, `tableNames`, and `TableName`. Pass `tableMetadata` to `inferColumns` to get type-safe column definitions with filter editors automatically configured:

```ts
import { tableMetadata } from "@/generated/app-shell-datatable.generated";
import { createColumnHelper } from "@tailor-platform/app-shell";

const { column, inferColumns } = createColumnHelper<Order>();
const infer = inferColumns(tableMetadata.order);

const columns = [
  column(infer("title")), // string → text filter
  column(infer("status")), // enum   → dropdown filter with generated values
  column(infer("createdAt")), // datetime → date picker filter
];
```

## Related

- [aggregations](../api/aggregations.md) — Selector-based aggregation helpers for column footers
- [CsvImporter](./csv-importer.md) — Guided CSV import flow
- [Table](./table.md) — Low-level table primitives used internally by DataTable
