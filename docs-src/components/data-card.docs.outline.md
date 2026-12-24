---
kind: code-backed
slug: data-card
title: DataCard
description: One record's fields, shown and optionally edited in place — fields keep their exact position between view and edit, saved per card or with the whole page
sources:
  - packages/core/src/components/data-card/**
---

# DataCard

`DataCard` shows the fields of one record. Pick a built-in `type` and its `typeOptions`, or pass a custom `render`. Editing is opt-in: add an `edit` config to the fields that can change, and the card's buttons. Both modes use the same grid, so editing swaps values for editors without moving any field.

`DataTable` presents many records; `DataCard` presents one. Its state lives in `useDataCard`, passed in as `value` — the same split as `useDataTable`.

## Import

```tsx
import { DataCard, useDataCard } from "@tailor-platform/app-shell";
```

## Basic Usage

<!-- example: basic-usage -->

The card shows the record and has no buttons.

## Data

<!-- example: live-data -->

Pass the record as `data`, usually straight from a query. The card follows it:

- **Viewing** — it shows the latest record, like `DescriptionCard`, so a refetch appears by itself.
- **Editing** — it keeps the record that editing started from, so a refetch doesn't change fields under the user. Cancel shows the latest record.
- **After a save** — it shows the saved values until you pass a new record.

Pass the same object until the record changes, as a query does. An object built on every render counts as a new record each time and replaces what was just saved.

## Actions

`actions` puts buttons at the end of the header: a link, a menu, the standard editing buttons below, or several together in a fragment. They stay while the card is edited, and a button of your own never submits the card.

## Editing

<!-- example: editing -->

Three things make a card editable:

- an `edit` config on each field that can change;
- `onSave` on `useDataCard`, which saves the changes;
- `<DataCard.Actions />` in `actions`, which shows Edit, then Cancel and Save while editing. It shows no Edit button when no field can be edited, and no Save button without `onSave`.

Save validates the fields, then calls `onSave` with the changed properties. An async `onSave` keeps the card in edit mode until it settles; a rejection keeps the user's changes so they can retry. Return the record as the server saved it (trimmed, recalculated) to make it the card's saved record.

### When several people edit

Send only `changes` to the server, not the whole record in the second argument, which would write back other people's fields as they were when editing started. Two people who change different fields then both keep their changes.

When they change the same field, the last save wins unless the server checks for it. Send a version along: the second argument has the version that editing started from, even after a refetch, so the server can reject the save when the record has moved on.

```tsx
const toast = useToast();
const details = useDataCard({
  data: order,
  fields,
  onSave: async (changes, { id, version }) => {
    const result = await updateOrder({ id, version, changes });
    if (result.conflict) {
      toast.error("Someone else changed this order. Cancel to see the latest version.");
      throw new Error("Order version conflict");
    }
    return result.order;
  },
});
```

A rejected save keeps the card in edit mode with the user's changes.

### Your own buttons

For buttons of your own, call the hook: `setEditing(true)` to start, `save()` to save, and `revert()` then `setEditing(false)` to cancel.

## Several cards that save themselves

<!-- example: several-cards -->

Each card saves only its own fields. Set `editable` to `false` while the other card is being edited, so one card is edited at a time. Pick "Tokyo Central" to see `validate` stop the save and show its message under the field.

## Saving the whole document

<!-- example: document-save -->

Leave out `onSave` and `DataCard.Actions` when the page saves several cards — and its line items — together. The page calls `setEditing` on each hook, and on Save calls `commitChanges()` on each one: it validates, locks the card and returns the changed properties (or `null` when a field is invalid, releasing the lock). After persisting, update the page's record, call `replaceData` with it on each card to drop the unsaved changes, and call `finishSave()` to release the lock.

Each card holds the whole record, but only its own fields change, so build the confirmed record from the page's record plus every card's changes — not by spreading the cards' `data`, which would put other cards' old values back.

<!-- api -->

## Fields

Use `DataCardFieldDefinition<TData>` for a field or `{ type: "divider" }` to start a new group. Built-in displays show a dash when a value is empty. The card keeps empty fields in the grid so fields don't move when editing starts.

| Setting       | Type                                                                           | Description                                                                                           |
| ------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `key`         | `string`                                                                       | The property shown. Display-only fields may use a dot path; editable fields name a top-level property |
| `label`       | `string`                                                                       | The label                                                                                             |
| `type`        | `"text" \| "badge" \| "money" \| "date" \| "link" \| "address" \| "reference"` | How the value is shown, as in `DescriptionCard`. Default: `"text"`                                    |
| `typeOptions` | Depends on `type`                                                              | Options for the built-in display. Omit `type` to use text options                                     |
| `tooltip`     | `string`                                                                       | Hint from an info icon next to the label, in both modes                                               |
| `render`      | `(data) => ReactNode`                                                          | Draws the value when the field isn't showing its editor. Use instead of `type` and `typeOptions`      |
| `colSpan`     | `number \| "full"`                                                             | Grid columns the field covers, as on `Grid.Item`                                                      |
| `edit`        | see below                                                                      | Makes the field editable. Leave it out for a display-only field                                       |

### `typeOptions`

| `type`           | Options                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------- |
| `text` (default) | `copyable`, `truncateLines`                                                                             |
| `badge`          | `badgeVariantMap`, `badgeLabelMap`, `defaultBadgeVariant`, `sentenceCaseBadges`, `maxVisible`           |
| `money`          | `currency` (ISO code or `(data) => code`, defaults to `"USD"`), `currencySign`, `maxDecimals`, `locale` |
| `date`           | `dateFormat`: `"short"`, `"medium"`, `"long"`, or `"relative"`                                          |
| `link`           | Required `href: (data) => string \| null \| undefined`; `external` opens the link in a new tab          |
| `address`        | `copyable`                                                                                              |
| `reference`      | `referenceIdKey`, `referenceUrlPattern` (use `{id}` as a placeholder)                                   |

The `money` and `link` options follow [`DataTable`](./data-table.md). If `href` returns no destination, the field shows plain text.

### `edit`

The editor kinds a field accepts follow its value type: `string` takes `text`, `textarea`, `date` (`"YYYY-MM-DD"`) or `combobox`; a union of string literals takes `combobox`, whose options must use those values; `number` takes `number`. Emptied, `text` and `textarea` give `""`, and `number`, `date` and `combobox` give `null` — so on a property that can't hold `null` those three need `editorOptions.required: true`.

| Setting         | Type                                                         | Description                                                                                                                                                                                          |
| --------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `editorType`    | `"text" \| "textarea" \| "number" \| "date" \| "combobox"`   | The editor                                                                                                                                                                                           |
| `editorOptions` | depends on `editorType`                                      | `required` for all; `placeholder`; `rows` (textarea); `min` / `max` / `step` (number); `options` (combobox, required)                                                                                |
| `canEdit`       | `(data) => boolean`                                          | Whether the field can be edited, checked against the saved record so an unsaved edit never adds or removes editors. When `false` it keeps its value and is left out of validation and of the changes |
| `validate`      | `(value, data) => string \| null \| Promise<string \| null>` | Checks a changed value on save. Return a message to show it under the field and stop the save, or `null` when it's valid. For a server check, catch a failed request and return a message too        |

## Keyboard and focus

- Edit moves focus to the first editor.
- With `onSave`, Escape cancels; an Escape that closes a popup only closes the popup. Without it the page decides when editing ends.
- Cancel and a successful save return focus to Edit, or to the card's title when there's no Edit button; a failed validation moves it to the first invalid field.

## Layout

The fields sit in a [`Grid`](./grid.md) with `columns={{ max }}` set from the card's `maxColumns` (default 3): it shows as many columns as fit, from one on a narrow card up to that number, and `colSpan` never exceeds the columns shown.

The label row and the value slot have a fixed height in both modes, and the title stays on one line, so fields don't move. A textarea grows its own cell; put it last, in a group of its own.

## Related

- [`DescriptionCard`](./description-card.md) — a read-only card with its own field definition API
- [`Grid`](./grid.md) — `columns={{ max }}` and `colSpan`
- The [`forms`](../patterns/forms.md) pattern — for a whole record or a form with its own URL
