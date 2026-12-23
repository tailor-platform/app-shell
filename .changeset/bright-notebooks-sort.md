---
"@tailor-platform/app-shell": minor
---

Add `LineItems` and `useLineItems` for editing a document's rows in place, adding or removing rows, and reordering with drag handles or the keyboard.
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
