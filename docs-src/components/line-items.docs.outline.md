---
kind: code-backed
slug: line-items
title: LineItems
description: Edit, reorder, and save the line items of one document using a local draft and a net changeset
sources:
  - packages/core/src/components/line-items/**
---

# LineItems

Use `LineItems` for the rows of one document, such as a purchase order or invoice. `useLineItems` owns the local rows, cell drafts, and saved baseline. Your app loads the rows, provides add/remove and save controls, and persists the changes. There is no built-in pagination; use [DataTable](./data-table.md) for a collection that needs sorting, filtering, or paging.

## Import

```tsx
import { LineItems, useLineItems } from "@tailor-platform/app-shell";
```

## Basic usage

The editable example also imports `Button`, `CellEditError`, `Text`, and the `LineItemsChangeset` type from AppShell, `XIcon` from `lucide-react`, and `useRef` and `useState` from React. Pass the loaded rows as `defaultLines` and render `LineItems.Table` inside `LineItems.Root`. Try adding or removing a line, or moving a row with its drag handle (Up/Down also works on a focused handle).

**Save** calls `commitChanges()` to confirm pending drafts. Try clicking Save while still editing a quantity, or enter `0` to see how async validation blocks the save. `saveMockLines` stands in for your backend API; its `mockServerRows` ref only stores the simulated server data. A real app sends the changeset to its backend and does not need that ref. **Discard changes** restores the last saved rows and order.

<!-- example: basic-usage | Editable order lines with async cell validation and an application-owned save. -->

### Read-only

Omit `edit` on all columns, set `reordering: "none"`, and leave out row and save controls. The same table can still show formatted numbers and computed subtotals.

<!-- example: read-only | Display the saved order lines without editors, reorder handles, or save controls. -->

### Rows and identity

- `defaultLines` is read once. Use `reset(confirmedLines)` to replace the saved rows for the current document, or key the component that calls `useLineItems` by document ID to switch documents. Omit `defaultLines` to start empty.
- The persisted identity field defaults to `id`; use `idKey` for a different field. Declare the identity field optional so the same row type can represent new lines. Persisted IDs must be non-empty strings or finite numbers and unique after conversion to strings. Initial rows without IDs count as additions and are removed by `reset()`.
- `getLineKey(row)` returns a stringified persisted ID or a temporary key for an unsaved row. Get it from a row in `lines`, not from the original input object. `addLine(row)` returns the new temporary key and strips any supplied persisted ID. Do not use temporary keys as server IDs.
- `removeLine(key)` removes a current row. `reorderLine(key, afterKey)` moves it after another row; `null` moves it to the front. `reordering` controls manual reordering: `"manual"` (the default) shows drag handles with Up/Down keyboard movement, and `"none"` hides them and makes `reorderLine` throw. It does not restrict the other commands. Sorting is not part of this option.
- `lines` is in current document order. Treat its rows and nested values as immutable. `updateField(key, accessorKey, value)` writes directly to an owned field, without running the cell editor's validation. Persisted identity cannot be edited.

## Columns and cell editing

| Column source     | Use it for                                                               | Editing                                                   |
| ----------------- | ------------------------------------------------------------------------ | --------------------------------------------------------- |
| `accessorKey`     | A row property. The key doubles as the column ID unless you supply `id`. | Optional `edit` configuration; never on the persisted ID. |
| `id` + `accessor` | A derived value, such as a subtotal.                                     | Read-only.                                                |
| `id` + `render`   | Content with no value source, such as row actions.                       | Render your own controls.                                 |

Use `LineItemsColumn<TRow>` to type column definitions you declare separately. Column IDs must be unique. The set of `accessorKey` properties is fixed for the hook's lifetime; remount to change it. Use `type` and `typeOptions` for display (`text`, `number`, `money`, `date`, `badge`, or `link`), or override the output with `render(row)`. Display formatting does not constrain editing. `align`, `width` (in pixels), `headerProps`, and `cellProps` control presentation.

Choose `edit.editorType` to match the property: `text` for strings, `number` for numbers, `date` for date strings, or `combobox` for fixed string choices. A combobox needs `editorOptions.options: [{ value, label }]`; when displayed as a badge, those options supply the labels rather than `badgeLabelMap`.

- `edit.canEdit(row)` controls whether a cell can be edited in the UI. It does not restrict direct row commands or replace server-side checks.
- Clearing a nullable field commits `null` by default. For non-nullable fields, provide `clearValue: false` or a synchronous `clearValue: () => value` (for example, `() => undefined` for an optional field).
- `edit.onValueCommitted(row, value)` can throw or reject to keep an invalid draft visible without adopting it. Use `CellEditError` for a user-facing message or `edit.error.render` for custom error content. This callback validates an individual cell; it should not persist the row.

## Inspecting changes

`isDirty` and `getChanges()` reflect committed local values only, compared with the saved baseline. They do not confirm drafts, validate, or save. An empty changeset can coexist with an unfinished or invalid draft, so do not disable Save based only on `isDirty`.

| `LineItemsChangeset` field | Contents                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `added`                    | Full current rows for unsaved creations, including fields not shown in the table.                                  |
| `updated`                  | `{ lineKey, changes }` entries for saved rows still present. `changes` contains only changed `accessorKey` fields. |
| `removed`                  | Full original saved rows, even if they were edited before removal.                                                 |
| `order`                    | The full final sequence of line keys when membership or order changed; otherwise `null`.                           |

Field comparison defaults to `Object.is`. Supply a pure `equals(baseline, current)` on an `accessorKey` column to ignore equivalent values without changing what is stored. Editing back to the baseline or adding then removing the same new row leaves no net change. An own property with value `undefined` in `updated[].changes` represents an explicit clear. JSON omits that property, so encode it explicitly for your API.

## Saving and discarding

Call `commitChanges()` from Save. It confirms pending cell drafts and prepares a net changeset; your app performs the backend write. While `isSaveLocked` is true, new edits and mutation commands are blocked. Disable your Save, Add, Remove, and Discard controls during that time.

| Stage or result        | Save lock                                | What happens and what to do                                                                                                                                                  |
| ---------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Call `commitChanges()` | Acquired immediately                     | `LineItems` confirms pending drafts and waits for their validation. Do not start a backend write yet.                                                                        |
| `invalid`              | Released                                 | A cell could not be confirmed. Correct the invalid input and retry.                                                                                                          |
| `interrupted`          | Released                                 | Confirmation stopped, for example because an edited cell lost permission. Check whether editing is still allowed before retrying.                                            |
| Promise rejects        | The failed attempt releases its own lock | Handle the error without persisting. A concurrent call rejects without releasing the first attempt's lock.                                                                   |
| `ready`                | Held                                     | Persist the returned `changes` through your backend. Only `ready` returns `changes` and `finish()`.                                                                          |
| Backend write succeeds | Still held                               | Call `reset(confirmedLines)` with the full confirmed collection in saved order and a persisted ID on every row. This advances the baseline but does not unlock the document. |
| Backend write fails    | Still held                               | Show the error and leave local changes intact for retry. Do not call `reset`.                                                                                                |
| `finish()`             | Released                                 | Call in `finally` for every `ready` result, whether saving succeeds or fails.                                                                                                |

Preparation is not an all-or-nothing edit: drafts that confirmed successfully may already be committed locally even if another draft fails. The saved baseline only advances when you call `reset(confirmedLines)`.

```tsx
import type { LineItemsChangeset, UseLineItemsReturn } from "@tailor-platform/app-shell";

async function saveDocument<TRow extends Record<string, unknown>>(
  items: UseLineItemsReturn<TRow>,
  persist: (changes: LineItemsChangeset<TRow>) => Promise<readonly TRow[]>,
) {
  const prepared = await items.commitChanges();
  if (prepared.status !== "ready") return prepared.status;

  try {
    const confirmedLines = await persist(prepared.changes);
    items.reset(confirmedLines);
    return "saved";
  } finally {
    prepared.finish();
  }
}
```

Before serializing `added` rows, use `items.getLineKey(row)` to correlate each creation with its temporary key in `order`. Translate those keys to persisted IDs when applying the order. To discard local drafts and restore the saved baseline, call `reset()` without arguments while unlocked.

## Component props

| Part                                      | Props                                                                           |
| ----------------------------------------- | ------------------------------------------------------------------------------- |
| `LineItems.Root` (`LineItemsRootProps`)   | `value` (the return value of `useLineItems`), `children`, optional `className`. |
| `LineItems.Table` (`LineItemsTableProps`) | Optional `aria-label` for the table caption, `emptyContent`, and `className`.   |

`emptyContent` follows the same rule as DataTable's and ActionPanel's: omit it for the localized default, pass a string for muted text, or pass any React node, such as a message with an Add button, to render it unchanged. `null` removes the empty row.
