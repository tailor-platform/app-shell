import {
  Button,
  CellEditError,
  LineItems,
  Text,
  parseDate,
  useLineItems,
  type LineItemsChangeset,
} from "@tailor-platform/app-shell";
import { XIcon } from "lucide-react";
import { useState } from "react";

export function BasicUsage() {
  type OrderLine = {
    id?: string;
    item: string | null;
    quantity: number | null;
    unitPrice: number;
  };
  type SavedLine = OrderLine & { id: string };
  const initialLines: SavedLine[] = [
    { id: "1", item: "Notebook", quantity: 2, unitPrice: 5 },
    { id: "2", item: "Pen", quantity: 3, unitPrice: 1.5 },
  ];
  const [savedRows, setSavedRows] = useState<SavedLine[] | null>(null);
  const [saveStatus, setSaveStatus] = useState("Not saved.");

  async function validateQuantity(_line: Readonly<OrderLine>, quantity: number | null) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (quantity === null || !Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new CellEditError("Quantity must be a positive integer.");
    }
  }

  const items = useLineItems<OrderLine>({
    defaultLines: initialLines,
    columns: [
      { accessorKey: "item", label: "Item", edit: { editorType: "text" } },
      {
        accessorKey: "quantity",
        label: "Quantity",
        type: "number",
        edit: { editorType: "number", onValueCommitted: validateQuantity },
      },
      { accessorKey: "unitPrice", label: "Unit price", type: "money" },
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
            size="xs"
            aria-label={`Remove ${line.item ?? "line"}`}
            disabled={items.isSaveLocked}
            onClick={() => items.removeLine(items.getLineKey(line))}
          >
            <XIcon aria-hidden="true" />
          </Button>
        ),
      },
    ],
  });

  async function saveMockLines({ added, updated, removed, order }: LineItemsChangeset<OrderLine>) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const byKey = new Map((savedRows ?? initialLines).map((line) => [line.id, line]));
    for (const line of removed) byKey.delete(items.getLineKey(line));
    for (const { lineKey, changes } of updated)
      byKey.set(lineKey, { ...byKey.get(lineKey)!, ...changes, id: lineKey });
    for (const line of added)
      byKey.set(items.getLineKey(line), { ...line, id: crypto.randomUUID() });

    return (order ?? [...byKey.keys()]).map((key) => byKey.get(key)!);
  }

  async function handleSave() {
    setSaveStatus("Confirming input…");
    try {
      const prepared = await items.commitChanges();
      if (prepared.status !== "ready") {
        setSaveStatus(
          prepared.status === "invalid"
            ? "Correct the invalid cells and retry."
            : "Save interrupted.",
        );
        return;
      }

      try {
        setSaveStatus("Saving…");
        const confirmed = await saveMockLines(prepared.changes);
        items.reset(confirmed);
        setSavedRows(confirmed);
        setSaveStatus("Saved.");
      } finally {
        prepared.finish();
      }
    } catch {
      setSaveStatus("Could not save the lines. Try again.");
    }
  }

  return (
    <div className="space-y-3">
      <LineItems.Root value={items}>
        <LineItems.Table aria-label="Order lines" />
      </LineItems.Root>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={items.isSaveLocked} onClick={handleSave}>
          Save
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={items.isSaveLocked}
          onClick={() => items.addLine({ item: "New item", quantity: 1, unitPrice: 1 })}
        >
          Add line
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={items.isSaveLocked}
          onClick={() => items.reset()}
        >
          Discard changes
        </Button>
      </div>
      <Text render={<output aria-label="Committed changes" />}>
        {items.isDirty ? "Unsaved changes" : "No committed changes"}
      </Text>
      <Text render={<output aria-label="Save status" />}>{saveStatus}</Text>
      {savedRows !== null && (
        <div>
          <Text.p className="font-medium">Last saved rows</Text.p>
          <pre className="overflow-x-auto rounded bg-muted p-3 text-sm">
            {JSON.stringify(savedRows, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

export function ReadOnly() {
  const items = useLineItems<{
    id?: string;
    item: string;
    quantity: number;
    unitPrice: number;
  }>({
    reordering: "none",
    defaultLines: [
      { id: "1", item: "Notebook", quantity: 2, unitPrice: 5 },
      { id: "2", item: "Pen", quantity: 3, unitPrice: 1.5 },
    ],
    columns: [
      { accessorKey: "item", label: "Item" },
      { accessorKey: "quantity", label: "Quantity", type: "number" },
      { accessorKey: "unitPrice", label: "Unit price", type: "money" },
      {
        id: "subtotal",
        label: "Subtotal",
        type: "money",
        accessor: (line) => line.quantity * line.unitPrice,
      },
    ],
  });

  return (
    <LineItems.Root value={items}>
      <LineItems.Table aria-label="Saved order lines" />
    </LineItems.Root>
  );
}

export function EditorTypes() {
  type DeliveryLine = {
    id?: string;
    item: string;
    status: "draft" | "confirmed" | "cancelled";
    deliverBy: string | null;
    pickupAt: string | null;
  };

  const items = useLineItems<DeliveryLine>({
    defaultLines: [
      {
        id: "1",
        item: "Notebook",
        status: "confirmed",
        deliverBy: "2026-03-02",
        pickupAt: "2026-03-01T01:30:00.000Z",
      },
      { id: "2", item: "Pen", status: "draft", deliverBy: null, pickupAt: null },
    ],
    columns: [
      { accessorKey: "item", label: "Item" },
      {
        accessorKey: "status",
        label: "Status",
        type: "badge",
        edit: {
          editorType: "combobox",
          clearValue: false,
          editorOptions: {
            options: [
              { value: "draft", label: "Draft" },
              { value: "confirmed", label: "Confirmed" },
              { value: "cancelled", label: "Cancelled" },
            ],
          },
        },
      },
      {
        accessorKey: "deliverBy",
        label: "Deliver by",
        type: "date",
        edit: {
          editorType: "date",
          editorOptions: {
            minValue: parseDate("2026-01-01"),
            // Weekends are unavailable.
            isDateUnavailable: (date) => [0, 6].includes(new Date(date.toString()).getUTCDay()),
          },
        },
      },
      {
        accessorKey: "pickupAt",
        label: "Pickup",
        type: "date",
        typeOptions: { dateFormat: "datetime" },
        edit: { editorType: "date", editorOptions: { withTime: true } },
      },
    ],
  });

  return (
    <div className="space-y-3">
      <LineItems.Root value={items}>
        <LineItems.Table aria-label="Delivery lines" />
      </LineItems.Root>
      <Text render={<output aria-label="Current values" />}>
        {items.lines
          .map((line) => `${line.item}: ${line.deliverBy ?? "—"}, ${line.pickupAt ?? "—"}`)
          .join(" · ")}
      </Text>
    </div>
  );
}
