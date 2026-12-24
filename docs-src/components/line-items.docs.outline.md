---
kind: code-backed
slug: line-items
title: LineItems
description: Edit, reorder, and save the line items of one document using a local draft and a net changeset
sources:
  - packages/core/src/components/line-items/**
---

# LineItems

Use `LineItems` for the rows of one document, such as a purchase order or invoice. `useLineItems` owns the local rows, cell drafts, and saved baseline. Your app loads the rows, provides add/remove and save controls, and persists the changes. Every line is loaded and rendered at once; see [Limitations](#limitations).

## Import

```tsx
import { LineItems, useLineItems } from "@tailor-platform/app-shell";
```

## Basic usage

The example also imports `Button`, `Text`, and the `LineItemsChangeset` type from AppShell, `XIcon` from `lucide-react`, and `useState` from React. Pass the loaded rows as `defaultLines` and render `LineItems.Table` inside `LineItems.Root`. Try adding or removing a line, or moving a row with its drag handle (Up/Down also works on a focused handle).

**Save** calls `commitChanges()` to confirm pending drafts. Try clicking Save while still editing a quantity, or enter `0` to see how async validation blocks the save. `saveMockLines` stands in for your backend API. After a successful save, **Last saved rows** shows the JSON returned by the mock backend, including persisted IDs and row order. Unsaved edits do not change that JSON. **Discard changes** restores the last saved rows and order.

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

Use `LineItemsColumn<TRow>` to type column definitions you declare separately. Column IDs must be unique. The set of `accessorKey` properties is fixed for the hook's lifetime; remount to change it. Use `type` and `typeOptions` for display (`text`, `number`, `money`, `date`, `badge`, or `link`), or override the output with `render(row)`. Display formatting does not constrain editing.

### Presentation

`align` and `width` (in pixels) set the column layout. `headerProps()` and `cellProps(row)` return `className`, `style`, and `title` for the header and body cells; everything else about the cell, including its content and editor, stays owned by the table. `width` takes precedence over `style.width`. Return `undefined` to keep the defaults.

`headerProps` takes no arguments because a LineItems header has no sorting, filtering, or other state to style against. `cellProps` receives the row so you can style by its values, for example highlighting a backordered line.

Pass ordinary Tailwind utilities in `className`. The `astw:` prefix only exists inside AppShell's own build, so an `astw:` class written in your app generates no CSS. If a utility loses to a built-in cell style, add `!` to raise its priority:

```tsx
{
  accessorKey: "quantity",
  label: "Quantity",
  type: "number",
  cellProps: (line) => (line.backordered ? { className: "bg-amber-50!" } : undefined),
}
```

### Editors

Choose `edit.editorType` to match the property:

| `editorType` | Property type                 | `editorOptions`                                                  | Confirmed value                                                                                                |
| ------------ | ----------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `text`       | `string`                      | None                                                             | The entered string, on one line; clearing confirms `null` (see `clearValue`). See [Limitations](#limitations). |
| `number`     | `number`                      | None                                                             | A JavaScript `number`. See [Limitations](#limitations).                                                        |
| `date`       | `string`                      | Optional `withTime`, `minValue`, `maxValue`, `isDateUnavailable` | `"YYYY-MM-DD"`, or a UTC ISO 8601 timestamp with `withTime: true`.                                             |
| `combobox`   | A string, or union of strings | Required `options: readonly { value, label }[]`                  | One of the option values.                                                                                      |

A combobox shows the option labels, including in read-only cells. When its column is displayed as a badge, those options supply the labels rather than `badgeLabelMap`.

Date editors read and write values in the time zone of the containing `AppShell`. `minValue` and `maxValue` are date values such as `parseDate("2026-01-01")` (`parseDate` is exported from AppShell), and `isDateUnavailable(date)` returns `true` for days the user cannot pick. They disable those days in the calendar, and a draft outside them cannot be confirmed. A date-time editor keeps the day and time as separate parts and needs both before Done is enabled; an empty time never becomes midnight.

<!-- example: editor-types | Date, date-time, and fixed-choice editors on the same lines. -->

### Edit options

- `edit.canEdit(row)` controls whether a cell can be edited in the UI. It does not restrict direct row commands or replace server-side checks. If a cell loses permission while it has a draft, the draft is discarded and any pending check is not adopted.
- Clearing a nullable field commits `null` by default. For non-nullable fields, provide `clearValue: false` or a synchronous `clearValue: () => value` (for example, `() => undefined` for an optional field).
- `edit.validate(value, row)` is an optional check that receives the resolved candidate value and the current committed row before LineItems adopts the value. Return a non-empty error message to show it on the cell and keep the draft without adopting it, or `null` to accept the value. The check can be synchronous or asynchronous. A throw or rejected promise keeps the draft with a generic cell error instead of showing the exception message. If it happens during save preparation, `commitChanges()` rejects with the original error. Use `edit.error.render` for custom error content.

Unlike DataTable's required `edit.onValueCommitted`, LineItems' optional `edit.validate` only checks the value. LineItems adopts the value itself after validation succeeds. If you reuse a DataTable column, move only its validation into `edit.validate`. Save the whole document when the user clicks Save rather than updating rows or calling your backend from the callback.

### Editing behavior

Cells confirm and cancel edits the same way as DataTable's editable cells; see [Confirmation and keyboard behavior](./data-table.md#confirmation-and-keyboard-behavior) for the full rules. The ones most likely to matter in a document form:

- **Enter** confirms and stays in the cell. **Tab** / **Shift+Tab** confirm and move to the next or previous editable cell. **Esc** cancels and restores the committed value.
- In a combobox, Tab confirms a searched or highlighted choice. Blur, an outside click, or Esc discards an unconfirmed search.
- A malformed number blocks Enter and Tab and survives blur, so the user can correct it. `commitChanges()` returns `invalid` until it is corrected or cancelled.
- A failed or pending check keeps its draft in the cell, even after focus moves on.
- Unlike DataTable, a date-time picker that closes on an outside click or when focus moves away keeps a changed day or time as an unconfirmed draft in the cell. `commitChanges()` confirms that draft, or returns `invalid` while its day or time is missing. Press Esc on the cell to discard it. Closing a picker without changing anything leaves no draft.
- If two columns edit the same property, confirming one cancels the other's draft. `commitChanges()` rejects while both have drafts.

## Inspecting changes

`isDirty` and `getChanges()` reflect committed local values only, compared with the saved baseline. They do not confirm drafts, validate, or save. An empty changeset can coexist with an unfinished or invalid draft, so do not disable Save based only on `isDirty`.

| `LineItemsChangeset` field | Contents                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `added`                    | Full current rows for unsaved creations, including fields not shown in the table.                                  |
| `updated`                  | `{ lineKey, changes }` entries for saved rows still present. `changes` contains only changed `accessorKey` fields. |
| `removed`                  | Full original saved rows, even if they were edited before removal.                                                 |
| `order`                    | The full final sequence of line keys when membership or order changed; otherwise `null`.                           |

Field comparison defaults to `Object.is`. A column with a date-time editor (`withTime: true`) instead compares ISO timestamps that carry `Z` or an offset by instant, so `2026-10-02T01:30:00Z` and `2026-10-02T01:30:00.000Z` are the same value. Supply a pure `equals(baseline, current)` on an `accessorKey` column to replace either default and ignore equivalent values without changing what is stored. Editing back to the baseline or adding then removing the same new row leaves no net change. An own property with value `undefined` in `updated[].changes` represents an explicit clear. JSON omits that property, so encode it explicitly for your API.

## Saving and discarding

Call `commitChanges()` from Save. It confirms pending cell drafts and prepares a net changeset; your app performs the backend write. While `isSaveLocked` is true, new edits and mutation commands are blocked. Disable your Save, Add, Remove, and Discard controls during that time.

| Stage or result        | Save lock                                | What happens and what to do                                                                                                                                                                                                                                                             |
| ---------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Call `commitChanges()` | Acquired immediately                     | `LineItems` confirms pending drafts and waits for their validation. Do not start a backend write yet.                                                                                                                                                                                   |
| `invalid`              | Released                                 | A draft contains malformed input or a validator returned an error message. Correct the input and retry.                                                                                                                                                                                 |
| `interrupted`          | Released                                 | Confirmation stopped, for example because an edited cell lost permission. Check whether editing is still allowed before retrying.                                                                                                                                                       |
| Promise rejects        | The failed attempt releases its own lock | Handle the error without persisting, for example when a validator throws or rejects. A concurrent call rejects without releasing the first attempt's lock.                                                                                                                              |
| `ready`                | Held                                     | Persist the returned `changes` through your backend. Only `ready` returns `changes` and `finish()`.                                                                                                                                                                                     |
| Backend write succeeds | Still held                               | Call `reset(confirmedLines)` with the full confirmed collection in saved order and a persisted ID on every row. This advances the baseline but does not unlock the document. Skip it if the owner has unmounted; see [Leaving the page during a save](#leaving-the-page-during-a-save). |
| Backend write fails    | Still held                               | Show the error and leave local changes intact for retry. Do not call `reset`.                                                                                                                                                                                                           |
| `finish()`             | Released                                 | Call in `finally` for every `ready` result, whether saving succeeds or fails.                                                                                                                                                                                                           |

Preparation is not an all-or-nothing edit: drafts that confirmed successfully may already be committed locally even if another draft fails. The saved baseline only advances when you call `reset(confirmedLines)`.

```tsx
import type { LineItemsChangeset, UseLineItemsReturn } from "@tailor-platform/app-shell";

async function saveDocument<TRow extends Record<string, unknown>>(
  items: UseLineItemsReturn<TRow>,
  persist: (changes: LineItemsChangeset<TRow>) => Promise<readonly TRow[]>,
  isMounted: () => boolean,
) {
  const prepared = await items.commitChanges();
  if (prepared.status !== "ready") return prepared.status;

  try {
    const confirmedLines = await persist(prepared.changes);
    // The write succeeded; `reset` throws once the owner has unmounted.
    if (isMounted()) items.reset(confirmedLines);
    return "saved";
  } finally {
    prepared.finish();
  }
}
```

Before serializing `added` rows, use `items.getLineKey(row)` to correlate each creation with its temporary key in `order`. Translate those keys to persisted IDs when applying the order. To discard local drafts and restore the saved baseline, call `reset()` without arguments while unlocked.

### Leaving the page during a save

If the component that calls `useLineItems` unmounts while your backend write is in flight, its document is gone. `reset()` then throws and `commitChanges()` rejects with `The LineItems document is no longer active`, and `finish()` does nothing. The write itself may have succeeded, so do not report that error as a failed save. Track whether the owner is still mounted and skip `reset` when it is not:

```tsx
const mounted = useRef(true);
useEffect(() => {
  mounted.current = true;
  return () => {
    mounted.current = false;
  };
}, []);

// In your save handler:
saveDocument(items, persist, () => mounted.current);
```

### Saving the header and lines together

Most documents save their header fields and lines in one request. `LineItems` only owns the lines, so the page combines the two:

- Combine dirty state yourself, for example `items.isDirty || headerChanged`. Neither side knows about the other.
- Disable the header fields while `isSaveLocked` is true, so the header cannot change between preparation and `reset`.
- Call `commitChanges()` even when only the header changed. An empty changeset still returns `ready`, and `finish()` must still run.
- Reset both sides from the server response, so the header and lines advance their baselines together.

```tsx
async function handleSave() {
  const prepared = await items.commitChanges();
  if (prepared.status !== "ready") return;

  try {
    const saved = await saveOrder({ header, lines: prepared.changes });
    if (!mounted.current) return; // The page was left; the save still succeeded.
    setSavedHeader(saved.header);
    items.reset(saved.lines);
  } finally {
    prepared.finish();
  }
}

// Render the header inside <fieldset disabled={items.isSaveLocked}>.
```

## Limitations

- **No pagination or virtualization.** Every line is rendered, and the document is loaded in full before editing. For a collection that needs sorting, filtering, or paging, use [DataTable](./data-table.md).
- **Numbers are JavaScript numbers, not Decimal.** Currency and unit-of-measure precision is not enforced on input, and high-precision values can lose digits. Do not rely on `LineItems` for precision-sensitive money or quantity input yet; display formatting and `equals` do not change what is stored.
- **Text cells are single-line.** The `text` editor is a single-line input, so editing a value that contains line breaks removes them. Keep multi-line text, such as long notes, out of editable `text` columns: leave `edit` off the column and show it read-only, or `render` your own control and write through `updateField`.
- **Drag reordering needs a mouse or keyboard.** Touch dragging is not supported yet; call `reorderLine` from your own controls if touch users need to reorder.
- **Hiding the owner with `<Activity>` is not supported.** If the component that calls `useLineItems` is hidden while a check is pending, the value may not be adopted, and commands run while hidden may not discard cell drafts. Hiding or remounting `LineItems.Table` alone is safe.
- **Changing a column's `editorType` while it has a draft** does not keep the draft or focus.

## Component props

| Part                                      | Props                                                                           |
| ----------------------------------------- | ------------------------------------------------------------------------------- |
| `LineItems.Root` (`LineItemsRootProps`)   | `value` (the return value of `useLineItems`), `children`, optional `className`. |
| `LineItems.Table` (`LineItemsTableProps`) | Optional `aria-label` for the table caption, `emptyContent`, and `className`.   |

`emptyContent` follows the same rule as DataTable's and ActionPanel's: omit it for the localized default, pass a string for muted text, or pass any React node, such as a message with an Add button, to render it unchanged. `null` removes the empty row.
