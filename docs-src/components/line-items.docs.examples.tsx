import { Button, LineItems, Text, useLineItems } from "@tailor-platform/app-shell";

export function BasicUsage() {
  const items = useLineItems<{
    id?: string;
    item: string | null;
    quantity: number | null;
    unitPrice: number;
  }>({
    defaultLines: [
      { id: "1", item: "Notebook", quantity: 2, unitPrice: 5 },
      { id: "2", item: "Pen", quantity: 3, unitPrice: 1.5 },
    ],
    columns: [
      { accessorKey: "item", label: "Item", edit: { editorType: "text" } },
      {
        accessorKey: "quantity",
        label: "Quantity",
        type: "number",
        edit: { editorType: "number" },
      },
      {
        id: "subtotal",
        label: "Subtotal",
        type: "money",
        accessor: (line) => (line.quantity ?? 0) * line.unitPrice,
      },
      {
        id: "actions",
        label: "Actions",
        render: (line) => (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Remove ${line.item ?? "line"}`}
            onClick={() => items.removeLine(items.getLineKey(line))}
          >
            Remove
          </Button>
        ),
      },
    ],
  });

  return (
    <div className="space-y-3">
      <LineItems.Root value={items}>
        <LineItems.Table aria-label="Order lines" />
      </LineItems.Root>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={() => items.addLine({ item: "New item", quantity: 1, unitPrice: 1 })}
        >
          Add line
        </Button>
        <Button type="button" variant="outline" onClick={() => items.reset()}>
          Discard changes
        </Button>
      </div>
      <Text render={<output />}>{items.isDirty ? "Unsaved changes" : "No committed changes"}</Text>
    </div>
  );
}
