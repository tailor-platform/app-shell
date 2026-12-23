---
"@tailor-platform/app-shell": minor
---

Add `DataCard` and `useDataCard` for showing one record's fields and, when you opt in, editing them in place. Describe fields with `DataCardFieldDefinition`: choose a built-in `type` and its `typeOptions`, or supply a custom `render`. Fields take an optional `edit: { editorType, editorOptions, canEdit, validate }` (`text`, `textarea`, `number`, `date`, `combobox`), and both modes share one grid, so nothing moves when editing starts. Fields are laid out with `Grid`: the card's `maxColumns` sets `columns={{ max }}`, and fields take `colSpan`.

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
