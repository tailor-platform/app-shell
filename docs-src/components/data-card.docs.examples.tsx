import {
  Button,
  DataCard,
  useDataCard,
  type DataCardFieldConfig,
} from "@tailor-platform/app-shell";

type Order = {
  status: string;
  supplier: string;
  shipTo: string;
  quantity: number | null;
  notes: string;
};

const ORDER: Order = {
  status: "CONFIRMED",
  supplier: "Kansai Textile Co.",
  shipTo: "osaka",
  quantity: 1200,
  notes: "Deliver to dock 3.",
};

const WAREHOUSES = [
  { value: "osaka", label: "Osaka DC" },
  { value: "kobe", label: "Kobe DC" },
  { value: "tokyo", label: "Tokyo Central" },
];

const SUMMARY_FIELDS: DataCardFieldConfig<Order>[] = [
  {
    key: "status",
    label: "Status",
    type: "badge",
    meta: { tooltip: "Changes as the order moves through approval." },
  },
  { key: "supplier", label: "Supplier" },
  {
    key: "shipTo",
    label: "Ship to",
    render: (order) => WAREHOUSES.find((w) => w.value === order.shipTo)?.label,
  },
  { key: "quantity", label: "Quantity" },
];

export function BasicUsage() {
  const summary = useDataCard({ defaultData: ORDER, fields: SUMMARY_FIELDS });
  return <DataCard value={summary} title="Order details" maxColumns={4} />;
}

const FIELDS: DataCardFieldConfig<Order>[] = [
  {
    key: "status",
    label: "Status",
    type: "badge",
    meta: { tooltip: "Changes as the order moves through approval." },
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
];

async function saveOrder(changes: Partial<Order>) {
  console.info("save", changes);
}

export function Editing() {
  const details = useDataCard({ defaultData: ORDER, fields: FIELDS, onSave: saveOrder });
  return <DataCard value={details} title="Order details" actions={<DataCard.Actions />} />;
}

export function DocumentSave() {
  const details = useDataCard({ defaultData: ORDER, fields: FIELDS.slice(0, 3) });
  const extra = useDataCard({ defaultData: ORDER, fields: FIELDS.slice(3) });
  const cards = [details, extra];

  const save = async () => {
    const results = await Promise.all(cards.map((card) => card.commitChanges()));
    if (results.some((result) => result == null)) {
      cards.forEach((card, i) => results[i] != null && card.finishSave());
      return;
    }
    try {
      await saveOrder(Object.assign({}, ...results));
      // Each card holds the whole record, but only its own fields are edited:
      // build the saved record from the saved one plus every card's changes.
      const confirmed = { ...details.savedData, ...Object.assign({}, ...results) };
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

const DETAIL_FIELDS: DataCardFieldConfig<Order>[] = [
  FIELDS[0],
  {
    key: "supplier",
    label: "Supplier",
    edit: { editorType: "text", editorOptions: { required: true } },
  },
  { key: "notes", label: "Notes", colSpan: "full", edit: { editorType: "textarea" } },
];

const SHIPPING_FIELDS: DataCardFieldConfig<Order>[] = [
  {
    key: "shipTo",
    label: "Ship to",
    meta: { tooltip: "The warehouse that receives the goods." },
    render: (order) => WAREHOUSES.find((w) => w.value === order.shipTo)?.label,
    edit: {
      editorType: "combobox",
      editorOptions: { options: WAREHOUSES, required: true },
      validate: (value) => (value === "tokyo" ? "Tokyo Central is closed for stocktake." : null),
    },
  },
  { key: "quantity", label: "Quantity", edit: { editorType: "number", editorOptions: { min: 1 } } },
];

export function SeveralCards() {
  const details = useDataCard({ defaultData: ORDER, fields: DETAIL_FIELDS, onSave: saveOrder });
  const shipping = useDataCard({ defaultData: ORDER, fields: SHIPPING_FIELDS, onSave: saveOrder });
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
