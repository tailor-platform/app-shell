---
kind: code-backed
slug: data-card
title: DataCard
description: One record's fields, shown and edited in place — fields keep their exact position between view and edit, saved per card or with the whole page
sources:
  - packages/core/src/components/data-card/**
---

# DataCard

`DataCard` shows the fields of one record and lets the user edit them in place. Fields are described once: the same display settings as [`DescriptionCard`](./description-card.md), plus an optional `edit` config. Both modes use the same grid, so pressing Edit swaps values for editors without moving any field.

`DataTable` presents many records; `DataCard` presents one. Its state lives in `useDataCard`, passed in as `value` — the same split as `useDataTable`.

## Import

```tsx
import { DataCard, useDataCard } from "@tailor-platform/app-shell";
```

## Basic Usage

<!-- example: basic-usage -->

With `onSave`, the card shows Edit / Save / Cancel and saves only its own changes. Save validates the fields, then calls `onSave` with the changed properties. An async `onSave` keeps the card in edit mode until it settles; a rejection keeps the user's changes so they can retry. Return the record as the server saved it (trimmed, recalculated) to make it the card's saved record.

## Several cards that save themselves

<!-- example: several-cards -->

Each card saves only its own fields. Pass the other card's `isEditing` to `editDisabled` so one card is edited at a time. Pick "Tokyo Central" to see `validate` stop the save and show its message under the field.

## Saving the whole document

<!-- example: document-save -->

Leave `onSave` out when the page saves several cards — and its line items — together. The card then shows no buttons. The page calls `setEditing` on each hook, and on Save calls `commitChanges()` on each one: it validates, locks the card and returns the changed properties (or `null` when a field is invalid, releasing the lock). After persisting, call `replaceData` with the confirmed record and `finishSave()` to release the lock.

Each card holds the whole record, but only its own fields change, so build the confirmed record from `savedData` plus every card's changes — not by spreading the cards' `data`, which would put other cards' old values back.

<!-- api -->

## Fields

A field takes `DescriptionCard`'s settings — `key`, `label`, `type`, `meta`, `render` — and `{ type: "divider" }` starts a new group. One `fields` array works for both cards. `emptyBehavior: "hide"` isn't supported, as hiding a field would move the others.

| Setting   | Type                                                                           | Description                                                                                                                        |
| --------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `key`     | `string`                                                                       | The property shown. Display-only fields may use a dot path; editable fields name a top-level property                              |
| `label`   | `string`                                                                       | The label                                                                                                                          |
| `type`    | `"text" \| "badge" \| "money" \| "date" \| "link" \| "address" \| "reference"` | How the value is shown, as in `DescriptionCard`. Default: `"text"`                                                                 |
| `meta`    | `FieldMeta`                                                                    | Display settings, as in `DescriptionCard`: the options of the `type`, and `tooltip` for a hint from an info icon next to the label |
| `render`  | `(data) => ReactNode`                                                          | Draws the value yourself in view mode                                                                                              |
| `colSpan` | `number \| "full"`                                                             | Grid columns the field covers, as on `Grid.Item`                                                                                   |
| `edit`    | see below                                                                      | Makes the field editable. Leave it out for a display-only field                                                                    |

### `edit`

The editor kinds a field accepts follow its value type: `string` takes `text`, `textarea`, `date` (`"YYYY-MM-DD"`) or `combobox`; a union of string literals takes `combobox`, whose options must use those values; `number` takes `number`. Emptied, `text` and `textarea` give `""`, and `number`, `date` and `combobox` give `null` — so on a property that can't hold `null` those three need `editorOptions.required: true`.

| Setting         | Type                                                         | Description                                                                                                                                                                                          |
| --------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `editorType`    | `"text" \| "textarea" \| "number" \| "date" \| "combobox"`   | The editor                                                                                                                                                                                           |
| `editorOptions` | depends on `editorType`                                      | `required` for all; `placeholder`; `rows` (textarea); `min` / `max` / `step` (number); `options` (combobox, required)                                                                                |
| `canEdit`       | `(data) => boolean`                                          | Whether the field can be edited, checked against the saved record so an unsaved edit never adds or removes editors. When `false` it keeps its value and is left out of validation and of the changes |
| `validate`      | `(value, data) => string \| null \| Promise<string \| null>` | Checks a changed value on save. Return a message to show it under the field and stop the save, or `null` when it's valid. For a server check, catch a failed request and return a message too        |

When no field can be edited, the card has no Edit button, so a `DataCard` with only display fields shows a record that's never edited:

<!-- example: display-only -->

## Keyboard and focus

- Edit moves focus to the first editor.
- Escape cancels (with `onSave`); an Escape that closes a popup only closes the popup.
- Cancel and a successful save return focus to Edit; a failed validation moves it to the first invalid field.

## Layout

The fields sit in a [`Grid`](./grid.md) with `columns={{ max }}` set from the card's `maxColumns` (default 3): it shows as many columns as fit, from one on a narrow card up to that number, and `colSpan` never exceeds the columns shown.

The label row and the value slot have a fixed height in both modes, and the title stays on one line, so fields don't move. A textarea grows its own cell; put it last, in a group of its own.

## Related

- [`DescriptionCard`](./description-card.md) — the same display settings, for a card that's never edited
- [`Grid`](./grid.md) — `columns={{ max }}` and `colSpan`
- The [`forms`](../patterns/forms.md) pattern — for a whole record or a form with its own URL
