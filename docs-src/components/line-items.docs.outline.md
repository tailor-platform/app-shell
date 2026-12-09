---
kind: code-backed
group: line-items
title: LineItems
description: Edit, reorder, and save the rows of one document
sources:
  - packages/core/src/components/line-items/**
---

# LineItems

Use `LineItems` for the editable rows of a document, such as an order. `useLineItems` owns one local document; your app owns persistence. Wrap `LineItems.Table` with `LineItems.Root` and pass the hook's value to the root.

```tsx
import { LineItems, useLineItems } from "@tailor-platform/app-shell";

function OrderLines() {
  const lines = useLineItems<{ id?: string; quantity: number }>({
    defaultLines: [{ id: "A", quantity: 2 }],
    columns: [{ accessorKey: "quantity", label: "Quantity", edit: { editorType: "number" } }],
  });

  return (
    <LineItems.Root value={lines}>
      <LineItems.Table aria-label="Order lines" />
    </LineItems.Root>
  );
}
```

`defaultLines` is read once. Persisted rows have IDs; rows without IDs are local additions. Use `reset()` to discard local changes and drafts, `reset(rows)` to make confirmed rows the new baseline, or remount the hook's owner to open a different document.

## Inspecting and saving changes

`getChanges()` reports net additions, field updates, removals, and row order changes without confirming inputs or saving anything. Both this report and `isDirty` exclude unconfirmed drafts. Don't use `isDirty` alone to disable a Discard button that also clears drafts.

Call `commitChanges()` before persisting. It locks immediately, confirms drafts, and waits for in-flight validation. Handle its result before calling your API:

- **`ready`** provides the changes and a `finish()` function for this save. Call `finish()` in `finally`, even if there is nothing to save or persistence fails.
- **`invalid`** means a cell needs correction. Its draft and error stay in the cell, and the lock is released.
- **`interrupted`** means confirmation was interrupted, for example because an edited cell became read-only. The lock is released; the interruption is not a validation error.

If preparation fails, successfully confirmed cells remain as unsaved local changes. Concurrent preparation calls and unexpected errors throw. The hook does not persist changes or advance the baseline on its own.

```tsx
const prepared = await lines.commitChanges();
if (prepared.status !== "ready") return; // Show feedback appropriate to the result.
try {
  const confirmedRows = await saveLines(prepared.changes);
  lines.reset(confirmedRows);
} finally {
  prepared.finish();
}
```

Pass the full confirmed rows, including persisted IDs, to `reset(rows)`. It can run after preparation succeeds while still locked, but does not release the lock. `reset()` with no rows is only available while unlocked. Use `isSaveLocked` to disable external controls, not as a column's `canEdit` predicate: the save already locks the table, and `canEdit` must still allow confirming a pending cell.
