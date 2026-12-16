---
"@tailor-platform/app-shell": minor
---

Add `DataCard` and `useDataCard` for showing one record's fields and editing them in place. Fields are described once, with `DescriptionCard`'s display settings (`key`, `label`, `type`, `meta`, `render`, `{ type: "divider" }`) plus an optional `edit: { editorType, editorOptions, canEdit, validate, tooltip }` (`text`, `textarea`, `number`, `date`, `combobox`), and both modes share one grid, so nothing moves when editing starts. Columns follow `DescriptionCard`'s widths, so the two line up on a page.

`DescriptionCard` now shows `meta.tooltip`, from an info icon next to the label. The setting was already accepted but never shown, so fields that set it gain the icon. `DataCard` shows it too, and `edit.tooltip` replaces it while the field is being edited.

The hook owns the record and its unsaved changes: `isDirty`, `getChanges()`, `commitChanges()`, `isSaveLocked`, `savedData`, `replaceData()`, `finishSave()` and `revert()`. Pass `onSave` for a card that saves itself (Edit / Save / Cancel, Escape, focus handled), or leave it out and let the page commit several cards and line items in one Save.

```tsx
const details = useDataCard({
  defaultData: order,
  fields: [
    { key: "status", label: "Status", type: "badge" },
    {
      key: "shipTo",
      label: "Ship to",
      edit: { editorType: "combobox", editorOptions: { options: warehouses, required: true } },
    },
  ],
});

<DataCard value={details} title="Order details" onSave={saveOrder} />;
```
