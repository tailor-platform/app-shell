---
"@tailor-platform/app-shell": minor
---

Add `LineItems` and `useLineItems` for editing a document's rows in place, adding or removing rows, and reordering with drag handles or the keyboard.
Inspect net changes with `getChanges()` or use `commitChanges()` to confirm cell drafts before saving through your own backend.

```tsx
import { LineItems, useLineItems } from "@tailor-platform/app-shell";

type OrderLine = { id?: string; quantity: number | null };

function OrderLines({ rows }: { rows: OrderLine[] }) {
  const items = useLineItems<OrderLine>({
    defaultLines: rows,
    columns: [
      {
        accessorKey: "quantity",
        label: "Quantity",
        type: "number",
        edit: { editorType: "number" },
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
