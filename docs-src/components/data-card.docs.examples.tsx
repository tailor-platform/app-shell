import * as React from "react";
import {
  Button,
  DataCard,
  useDataCard,
  type DataCardFieldDefinition,
} from "@tailor-platform/app-shell";

type Order = {
  status: string;
  supplier: string;
  supplierUrl: string;
  shipTo: string;
  quantity: number | null;
  total: number;
  currency: string;
  notes: string;
};

const ORDER: Order = {
  status: "CONFIRMED",
  supplier: "Kansai Textile Co.",
  supplierUrl: "https://example.com/suppliers/kansai",
  shipTo: "osaka",
  quantity: 1200,
  total: 240_000,
  currency: "JPY",
  notes: "Deliver to dock 3.",
};

const WAREHOUSES = [
  { value: "osaka", label: "Osaka DC" },
  { value: "kobe", label: "Kobe DC" },
  { value: "tokyo", label: "Tokyo Central" },
];

const SUMMARY_FIELDS = [
  {
    key: "status",
    label: "Status",
    tooltip: "Changes as the order moves through approval.",
    type: "badge",
    typeOptions: { badgeLabelMap: { CONFIRMED: "Confirmed" } },
  },
  {
    key: "supplier",
    label: "Supplier",
    type: "link",
    typeOptions: { href: (order) => order.supplierUrl, external: true },
  },
  {
    key: "shipTo",
    label: "Ship to",
    render: (order) => WAREHOUSES.find((w) => w.value === order.shipTo)?.label,
  },
  {
    key: "total",
    label: "Total",
    type: "money",
    typeOptions: { currency: (order) => order.currency },
  },
] satisfies DataCardFieldDefinition<Order>[];

export function BasicUsage() {
  const summary = useDataCard({ data: ORDER, fields: SUMMARY_FIELDS });
  return <DataCard value={summary} title="Order details" maxColumns={4} />;
}

const FIELDS = [
  {
    key: "status",
    label: "Status",
    type: "badge",
    tooltip: "Changes as the order moves through approval.",
  },
  { key: "supplier", label: "Supplier" },
  {
    key: "shipTo",
    label: "Ship to",
    render: (order) => WAREHOUSES.find((w) => w.value === order.shipTo)?.label,
    edit: { editorType: "combobox", editorOptions: { options: WAREHOUSES, required: true } },
  },
  { key: "quantity", label: "Quantity", edit: { editorType: "number", editorOptions: { min: 1 } } },
  { type: "divider" },
  { key: "notes", label: "Notes", colSpan: "full", edit: { editorType: "textarea" } },
] satisfies DataCardFieldDefinition<Order>[];

async function saveOrder(changes: Partial<Order>) {
  console.info("save", changes);
}

export function Editing() {
  const details = useDataCard({ data: ORDER, fields: FIELDS, onSave: saveOrder });
  return <DataCard value={details} title="Order details" actions={<DataCard.Actions />} />;
}

export function DocumentSave() {
  const [order, setOrder] = React.useState(ORDER);
  const details = useDataCard({ data: order, fields: FIELDS.slice(0, 3) });
  const extra = useDataCard({ data: order, fields: FIELDS.slice(3) });
  const cards = [details, extra];

  const save = async () => {
    const results = await Promise.all(cards.map((card) => card.commitChanges()));
    if (results.some((result) => result == null)) {
      cards.forEach((card, i) => results[i] != null && card.finishSave());
      return;
    }
    try {
      const changes: Partial<Order> = Object.assign({}, ...results);
      await saveOrder(changes);
      // Each card edits only its own fields, so add every card's changes to
      // the page's record. With a query, refetch it instead.
      const confirmed = { ...order, ...changes };
      setOrder(confirmed);
      cards.forEach((card) => {
        card.replaceData(confirmed);
        card.setEditing(false);
      });
    } finally {
      cards.forEach((card) => card.finishSave());
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end gap-2">
        {details.isEditing ? (
          <Button onClick={() => void save()}>Save order</Button>
        ) : (
          <Button variant="outline" onClick={() => cards.forEach((c) => c.setEditing(true))}>
            Edit order
          </Button>
        )}
      </div>
      <DataCard value={details} title="Order details" />
      <DataCard value={extra} title="Quantity and notes" />
    </div>
  );
}

const DETAIL_FIELDS = [
  FIELDS[0],
  {
    key: "supplier",
    label: "Supplier",
    edit: { editorType: "text", editorOptions: { required: true } },
  },
  { key: "notes", label: "Notes", colSpan: "full", edit: { editorType: "textarea" } },
] satisfies DataCardFieldDefinition<Order>[];

const SHIPPING_FIELDS = [
  {
    key: "shipTo",
    label: "Ship to",
    tooltip: "The warehouse that receives the goods.",
    render: (order) => WAREHOUSES.find((w) => w.value === order.shipTo)?.label,
    edit: {
      editorType: "combobox",
      editorOptions: { options: WAREHOUSES, required: true },
      validate: (value) => (value === "tokyo" ? "Tokyo Central is closed for stocktake." : null),
    },
  },
  { key: "quantity", label: "Quantity", edit: { editorType: "number", editorOptions: { min: 1 } } },
] satisfies DataCardFieldDefinition<Order>[];

export function SeveralCards() {
  const details = useDataCard({ data: ORDER, fields: DETAIL_FIELDS, onSave: saveOrder });
  const shipping = useDataCard({ data: ORDER, fields: SHIPPING_FIELDS, onSave: saveOrder });
  return (
    <div className="flex flex-col gap-4">
      <DataCard
        value={details}
        title="Order details"
        actions={<DataCard.Actions editable={!shipping.isEditing} />}
      />
      <DataCard
        value={shipping}
        title="Shipping"
        actions={<DataCard.Actions editable={!details.isEditing} />}
      />
    </div>
  );
}

export function LiveData() {
  // Stands in for a query, and the button for a refetch after someone else's change
  const [order, setOrder] = React.useState(ORDER);
  const details = useDataCard({
    data: order,
    fields: FIELDS,
    onSave: async (changes) => {
      await saveOrder(changes);
      setOrder((current) => ({ ...current, ...changes }));
    },
  });
  const receiveChange = () =>
    setOrder((current) => ({
      ...current,
      status: current.status === "SHIPPED" ? "CONFIRMED" : "SHIPPED",
    }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button variant="outline" onClick={receiveChange}>
          Change status as someone else
        </Button>
      </div>
      <DataCard value={details} title="Order details" actions={<DataCard.Actions />} />
    </div>
  );
}
