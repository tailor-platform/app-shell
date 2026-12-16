import * as React from "react";
import {
  Badge,
  Button,
  DataCard,
  Layout,
  Text,
  useDataCard,
  type AppShellPageProps,
  type DataCardFieldConfig,
} from "@tailor-platform/app-shell";

// DataCard showcase: one record's fields, shown and edited in place. The
// same `fields` config serves both modes, so nothing moves when editing
// starts. State lives in `useDataCard`; saving is either per card (`onSave`)
// or owned by the page.

// ✅ Reusable Component: Can be moved to components/ui/
function ExampleHeader({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <Text.h2 variant="heading-md">{title}</Text.h2>
      <Text variant="body-md" className="text-muted-foreground max-w-3xl">
        {children}
      </Text>
    </div>
  );
}

// Measures every field cell before and after a mode switch and shows the
// largest move — the proof that nothing shifts.
function useShiftMeter(mode: unknown) {
  const ref = React.useRef<HTMLDivElement>(null);
  const previous = React.useRef<{ x: number; y: number }[] | null>(null);
  const [shift, setShift] = React.useState<number | null>(null);

  React.useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const origin = root.getBoundingClientRect();
    const next = Array.from(root.querySelectorAll<HTMLElement>("[data-data-card-field]")).map(
      (cell) => {
        const rect = cell.getBoundingClientRect();
        return { x: rect.left - origin.left, y: rect.top - origin.top };
      },
    );
    if (previous.current) {
      let max = 0;
      next.forEach((point, index) => {
        const before = previous.current?.[index];
        if (before) max = Math.max(max, Math.abs(before.x - point.x), Math.abs(before.y - point.y));
      });
      setShift(Math.round(max));
    }
    previous.current = next;
  }, [mode]);

  return { ref, shift };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// 🧪 Dummy Data: Replace with real data later
type PurchaseOrder = {
  number: string;
  status: string;
  supplier: string;
  orderDate: string;
  paymentTerms: string;
  shipTo: string;
  buyer: string | null;
  quantity: number | null;
  total: number;
  currency: string;
  createdBy: string;
  notes: string;
};

// 🧪 Dummy Data: Replace with real data later
const PO: PurchaseOrder = {
  number: "PO-2026-0142",
  status: "CONFIRMED",
  supplier: "Kansai Textile Co.",
  orderDate: "2026-11-04",
  paymentTerms: "net30",
  shipTo: "osaka",
  buyer: "hanna",
  quantity: 1200,
  total: 12526.2,
  currency: "USD",
  createdBy: "Priya Nair",
  notes: "Deliver to dock 3. Call the receiving desk 30 minutes before arrival.",
};

// 🧪 Dummy Data: Replace with real data later
const PAYMENT_TERMS = [
  { value: "net15", label: "Net 15" },
  { value: "net30", label: "Net 30" },
  { value: "net60", label: "Net 60" },
  { value: "receipt", label: "Due on receipt" },
];
const WAREHOUSES = [
  { value: "osaka", label: "Osaka DC" },
  { value: "kobe", label: "Kobe DC" },
  { value: "tokyo", label: "Tokyo Central" },
];
const BUYERS = [
  { value: "hanna", label: "Hanna Suzuki" },
  { value: "kenji", label: "Kenji Mori" },
];

const labelOf = (options: { value: string; label: string }[]) => (value: string | null) =>
  options.find((option) => option.value === value)?.label ?? value;

// One config describes display and editing for every field.
const DETAIL_FIELDS: DataCardFieldConfig<PurchaseOrder>[] = [
  {
    key: "status",
    label: "Status",
    type: "badge",
    meta: {
      tooltip: "Changes as the order moves through approval.",
      badgeVariantMap: { CONFIRMED: "outline-info" },
    },
  },
  { key: "number", label: "PO number", meta: { copyable: true } },
  {
    key: "supplier",
    label: "Supplier",
    edit: {
      editorType: "text",
      editorOptions: { required: true },
      canEdit: (po) => po.status === "DRAFT",
    },
  },
  {
    key: "orderDate",
    label: "Order date",
    type: "date",
    edit: { editorType: "date", editorOptions: { required: true } },
  },
  {
    key: "paymentTerms",
    label: "Payment terms",
    render: (po) => labelOf(PAYMENT_TERMS)(po.paymentTerms),
    edit: { editorType: "combobox", editorOptions: { options: PAYMENT_TERMS, required: true } },
  },
  {
    key: "buyer",
    label: "Buyer",
    render: (po) => labelOf(BUYERS)(po.buyer),
    edit: { editorType: "combobox", editorOptions: { options: BUYERS } },
  },
  { type: "divider" },
  {
    key: "notes",
    label: "Notes",
    colSpan: "full",
    edit: { editorType: "textarea", editorOptions: { rows: 3 } },
  },
];

const SHIPPING_FIELDS: DataCardFieldConfig<PurchaseOrder>[] = [
  {
    key: "shipTo",
    label: "Ship to",
    render: (po) => labelOf(WAREHOUSES)(po.shipTo),
    edit: {
      editorType: "combobox",
      editorOptions: { options: WAREHOUSES, required: true },
      tooltip: "Tokyo Central is closed for stocktake.",
      validate: (value) => (value === "tokyo" ? "Tokyo Central is closed for stocktake." : null),
    },
  },
  {
    key: "quantity",
    label: "Quantity",
    edit: { editorType: "number", editorOptions: { min: 1 } },
  },
  {
    key: "total",
    label: "Total",
    type: "money",
    meta: { tooltip: "Calculated from the lines.", currencyKey: "currency" },
  },
];

// ============================================================================
// 1 — Each card saves itself
// ============================================================================

function PerCardExample() {
  const details = useDataCard({ defaultData: PO, fields: DETAIL_FIELDS });
  const shipping = useDataCard({ defaultData: PO, fields: SHIPPING_FIELDS });
  const meter = useShiftMeter(details.isEditing);

  return (
    <section className="flex flex-col gap-4">
      <ExampleHeader title="Each card saves itself">
        With <code>onSave</code>, a card shows Edit / Save / Cancel and saves only its own changes.
        Saving takes a second; pick “Tokyo Central” to see a field check fail. Only one card is
        edited at a time.
      </ExampleHeader>
      <div ref={meter.ref}>
        <DataCard
          value={details}
          title="Order details"
          editDisabled={shipping.isEditing}
          onSave={async (changes) => {
            await wait(1000);
            console.info("Saved details", changes);
          }}
        />
      </div>
      <Text.div variant="body-sm" className="text-muted-foreground flex items-center gap-2">
        Largest field move on the last mode switch:
        <Badge variant="outline-neutral">{meter.shift ?? "–"} px</Badge>
      </Text.div>
      <DataCard
        value={shipping}
        title="Shipping"
        maxColumns={3}
        editDisabled={details.isEditing}
        onSave={async (changes) => {
          await wait(1000);
          console.info("Saved shipping", changes);
        }}
      />
    </section>
  );
}

// ============================================================================
// 2 — The page saves the whole document
// ============================================================================

function DocumentExample() {
  const details = useDataCard({ defaultData: PO, fields: DETAIL_FIELDS });
  const shipping = useDataCard({ defaultData: PO, fields: SHIPPING_FIELDS });
  const cards = [details, shipping];
  const editing = details.isEditing;
  const locked = cards.some((card) => card.isSaveLocked);
  const [saved, setSaved] = React.useState<string | null>(null);

  const setEditing = (next: boolean) => cards.forEach((card) => card.setEditing(next));

  const cancel = () => {
    cards.forEach((card) => card.revert());
    setEditing(false);
  };

  // One handler commits every card (and, on a real page, the line items too)
  const save = async () => {
    const results = await Promise.all(cards.map((card) => card.commitChanges()));
    if (results.some((result) => result == null)) {
      // Release the cards that did commit; the failed ones already did
      cards.forEach((card, index) => results[index] != null && card.finishSave());
      return;
    }
    try {
      const changes = Object.assign({}, ...results);
      await wait(1000);
      setSaved(JSON.stringify(changes));
      // Each card holds the whole record but edits only its own fields, so the
      // saved record is the previous one plus every card's changes.
      const confirmed = { ...details.savedData, ...changes };
      cards.forEach((card) => card.replaceData(confirmed));
      setEditing(false);
    } finally {
      cards.forEach((card) => card.finishSave());
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <ExampleHeader title="The page saves the whole document">
        Without <code>onSave</code>, cards show no buttons. The page’s Edit / Save drive every card
        through <code>useDataCard</code> and send one changeset, so header cards and line items can
        be saved together.
      </ExampleHeader>
      <div className="flex items-center justify-end gap-2">
        {editing ? (
          <>
            <Button variant="outline" disabled={locked} onClick={cancel}>
              Cancel
            </Button>
            <Button disabled={locked} onClick={() => void save()}>
              Save order
            </Button>
          </>
        ) : (
          <Button variant="outline" onClick={() => setEditing(true)}>
            Edit order
          </Button>
        )}
      </div>
      <DataCard value={details} title="Order details" />
      <DataCard value={shipping} title="Shipping" />
      {saved && (
        <Text variant="body-sm" className="text-muted-foreground">
          Last changeset: <code>{saved}</code>
        </Text>
      )}
    </section>
  );
}

// ============================================================================
// 3 — Read-only
// ============================================================================

function ReadOnlyExample() {
  const summary = useDataCard({
    defaultData: PO,
    fields: [
      { key: "number", label: "PO number" },
      { key: "supplier", label: "Supplier" },
      { key: "createdBy", label: "Created by" },
      { key: "total", label: "Total", type: "money", meta: { currencyKey: "currency" } },
    ],
  });

  return (
    <section className="flex flex-col gap-4">
      <ExampleHeader title="Read-only">
        A card with no editable fields has no Edit button, even with <code>onSave</code>.
      </ExampleHeader>
      <DataCard value={summary} title="Summary" maxColumns={4} onSave={() => {}} />
    </section>
  );
}

const DataCardDemoPage = () => (
  <Layout>
    <Layout.Column>
      <PerCardExample />
      <DocumentExample />
      <ReadOnlyExample />
    </Layout.Column>
  </Layout>
);

DataCardDemoPage.appShellPageProps = {
  meta: {
    title: "DataCard",
  },
} satisfies AppShellPageProps;

export default DataCardDemoPage;
