import { useMemo, useState } from "react";
import { CheckIcon, FileTextIcon, PackageCheckIcon, PrinterIcon, XCircleIcon } from "lucide-react";

import {
  ActionPanel,
  ActivityCard,
  Badge,
  Button,
  Card,
  DataTable,
  DescriptionCard,
  DocumentProgressCard,
  CellEditError,
  Layout,
  aggregations,
  createColumnHelper,
  useDataTable,
} from "@tailor-platform/app-shell";

// Full-screen ERP pages composed from public AppShell components, shown on the
// home page canvas next to the pages that ship with the docs.

const money = (value: number | null | undefined, currency = "USD") =>
  value == null
    ? "–"
    : new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);

// 🔽 Purchase order detail ---------------------------------------------------

// 🧪 Dummy Data: one purchase order with its lines, receipts and history
const ORDER = {
  docNumber: "PO-01047",
  supplier: { name: "Acme Metals", id: "SUP-0012" },
  status: "partially-received",
  orderDate: "2026-10-28",
  expectedDate: "2026-11-14",
  buyer: "Aiko Sato",
  paymentTerms: "Net 30",
  currency: "USD",
  shipTo: { street: "1-2-3 Marunouchi", city: "Chiyoda-ku", state: "Tokyo", zip: "100-0005" },
  subtotal: 48_260,
  tax: 4_826,
  total: 53_086,
};

type Line = {
  id: string;
  sku: string;
  item: string;
  ordered: number;
  received: number;
  unitPrice: number;
  status: "RECEIVED" | "PARTIAL" | "PENDING";
};

// 🧪 Dummy Data: purchase order lines
const LINES: Line[] = [
  {
    id: "1",
    sku: "STL-COIL-2MM",
    item: "Cold-rolled steel coil, 2 mm",
    ordered: 40,
    received: 40,
    unitPrice: 820,
    status: "RECEIVED",
  },
  {
    id: "2",
    sku: "STL-SHEET-1.2",
    item: "Galvanised sheet, 1.2 mm",
    ordered: 60,
    received: 24,
    unitPrice: 215,
    status: "PARTIAL",
  },
  {
    id: "3",
    sku: "FST-HEX-M8",
    item: "Hex bolt M8 × 40, zinc",
    ordered: 2_000,
    received: 2_000,
    unitPrice: 0.38,
    status: "RECEIVED",
  },
  {
    id: "4",
    sku: "FST-NUT-M8",
    item: "Flange nut M8",
    ordered: 2_000,
    received: 0,
    unitPrice: 0.21,
    status: "PENDING",
  },
  {
    id: "5",
    sku: "PKG-PALLET",
    item: "Export pallet, heat-treated",
    ordered: 12,
    received: 6,
    unitPrice: 46,
    status: "PARTIAL",
  },
  {
    id: "6",
    sku: "SVC-FREIGHT",
    item: "Freight, Osaka → Tokyo",
    ordered: 1,
    received: 0,
    unitPrice: 1_480,
    status: "PENDING",
  },
];

function LineItems() {
  const { column } = createColumnHelper<Line>();
  const table = useDataTable({
    data: { rows: LINES },
    columns: [
      column({ id: "sku", label: "SKU", type: "text", footer: `${LINES.length} lines` }),
      column({ id: "item", label: "Item", type: "text" }),
      column({
        id: "ordered",
        label: "Ordered",
        type: "number",
        footer: aggregations.sum((row) => row.ordered),
      }),
      column({
        id: "received",
        label: "Received",
        type: "number",
        footer: aggregations.sum((row) => row.received),
      }),
      column({
        id: "unitPrice",
        label: "Unit price",
        type: "money",
        typeOptions: { currency: "USD", locale: "en-US" },
      }),
      column({
        id: "lineTotal",
        label: "Line total",
        type: "money",
        accessor: (row) => row.ordered * row.unitPrice,
        typeOptions: { currency: "USD", locale: "en-US" },
        footer: aggregations.sum(
          (row) => row.ordered * row.unitPrice,
          (sum) => <strong>{money(sum)}</strong>,
        ),
      }),
      column({
        id: "status",
        label: "Receipt",
        type: "badge",
        accessor: (row) => row.status,
        typeOptions: {
          badgeVariantMap: {
            RECEIVED: "outline-success",
            PARTIAL: "outline-warning",
            PENDING: "outline-neutral",
          },
          badgeLabelMap: { RECEIVED: "Received", PARTIAL: "Partial", PENDING: "Pending" },
        },
      }),
    ],
  });

  return (
    <Card.Root>
      <Card.Header title="Line items" description="Quantities in each item’s unit of measure" />
      <Card.Content padding="none">
        <DataTable.Root value={table}>
          <DataTable.Table />
        </DataTable.Root>
      </Card.Content>
    </Card.Root>
  );
}

export function PurchaseOrderDetail() {
  const received = LINES.reduce((n, l) => n + l.received, 0);
  const ordered = LINES.reduce((n, l) => n + l.ordered, 0);

  return (
    <Layout>
      <Layout.Header
        title={`${ORDER.docNumber} · ${ORDER.supplier.name}`}
        actions={[
          <Button key="print" variant="outline">
            <PrinterIcon /> Print
          </Button>,
          <Button key="receive">
            <PackageCheckIcon /> Receive goods
          </Button>,
        ]}
      />
      <Layout.Column>
        <div className="flex flex-col gap-4">
          <DescriptionCard
            title="Order summary"
            data={ORDER}
            columns={3}
            fields={[
              { key: "docNumber", label: "PO number", meta: { copyable: true } },
              {
                key: "status",
                label: "Status",
                type: "badge",
                meta: {
                  badgeVariantMap: {
                    draft: "neutral",
                    "partially-received": "subtle-warning",
                    received: "subtle-success",
                  },
                },
              },
              { key: "buyer", label: "Buyer" },
              { type: "divider" },
              { key: "supplier.name", label: "Supplier" },
              { key: "orderDate", label: "Ordered", type: "date", meta: { dateFormat: "medium" } },
              {
                key: "expectedDate",
                label: "Expected",
                type: "date",
                meta: { dateFormat: "medium" },
              },
              { type: "divider" },
              {
                key: "subtotal",
                label: "Subtotal",
                type: "money",
                meta: { currencyKey: "currency" },
              },
              { key: "tax", label: "Tax (10%)", type: "money", meta: { currencyKey: "currency" } },
              { key: "total", label: "Total", type: "money", meta: { currencyKey: "currency" } },
              { type: "divider" },
              { key: "shipTo", label: "Ship to", type: "address" },
              { key: "paymentTerms", label: "Payment terms" },
            ]}
          />
          <LineItems />
        </div>
      </Layout.Column>
      <Layout.Column>
        <div className="flex flex-col gap-4">
          <ActionPanel
            title="Actions"
            actions={[
              {
                key: "receive",
                label: "Receive remaining goods",
                icon: <PackageCheckIcon />,
                onClick: () => {},
              },
              {
                key: "invoice",
                label: "Match supplier invoice",
                icon: <FileTextIcon />,
                onClick: () => {},
              },
              {
                key: "approve",
                label: "Approve price change",
                icon: <CheckIcon />,
                onClick: () => {},
              },
              {
                key: "cancel",
                label: "Cancel open lines",
                icon: <XCircleIcon />,
                variant: "destructive",
                confirmation: {
                  title: "Cancel the open lines on PO-01047?",
                  description:
                    "Lines that are not yet received are closed. Received goods stay booked.",
                  cancelLabel: "Keep lines",
                },
                onClick: async () => {},
              },
            ]}
          />
          <DocumentProgressCard
            title="Receipt progress"
            percent={Math.round((received / ordered) * 100)}
            total={ordered}
            segments={[{ label: "Received", value: received, color: "indigo" }]}
            legend={[
              { label: "Received", value: received, color: "indigo" },
              { label: "Yet to receive", value: ordered - received, color: "neutral" },
            ]}
          />
          <ActivityCard
            title="History"
            groupBy="day"
            items={[
              {
                id: "4",
                actor: { name: "Kenji Mori" },
                description: "received 24 sheets and 6 pallets (GR-0311)",
                timestamp: "2026-11-09T14:20:00",
              },
              {
                id: "3",
                actor: { name: "Kenji Mori" },
                description: "received coil and bolts (GR-0298)",
                timestamp: "2026-11-05T10:05:00",
              },
              {
                id: "2",
                actor: { name: "Aiko Sato" },
                description: "approved the order",
                timestamp: "2026-10-29T09:12:00",
              },
              {
                id: "1",
                actor: { name: "Aiko Sato" },
                description: "created the order",
                timestamp: "2026-10-28T16:40:00",
              },
            ]}
          />
        </div>
      </Layout.Column>
    </Layout>
  );
}

// 🔽 Supplier list -----------------------------------------------------------

type Supplier = {
  id: string;
  code: string;
  name: string;
  category: "RAW" | "PACKAGING" | "FASTENERS" | "LOGISTICS";
  country: string;
  terms: string;
  openOrders: number;
  spendYtd: number;
  currency: string;
  status: "ACTIVE" | "ON_HOLD" | "ONBOARDING";
};

// 🧪 Dummy Data: supplier master records
const SUPPLIERS: Supplier[] = [
  {
    id: "1",
    code: "SUP-0012",
    name: "Acme Metals",
    category: "RAW",
    country: "Japan",
    terms: "Net 30",
    openOrders: 7,
    spendYtd: 1_284_500,
    currency: "USD",
    status: "ACTIVE",
  },
  {
    id: "2",
    code: "SUP-0018",
    name: "Northwind Packaging",
    category: "PACKAGING",
    country: "Japan",
    terms: "Net 45",
    openOrders: 3,
    spendYtd: 214_900,
    currency: "USD",
    status: "ACTIVE",
  },
  {
    id: "3",
    code: "SUP-0021",
    name: "Globex Components",
    category: "FASTENERS",
    country: "Taiwan",
    terms: "Net 30",
    openOrders: 5,
    spendYtd: 389_120,
    currency: "USD",
    status: "ACTIVE",
  },
  {
    id: "4",
    code: "SUP-0025",
    name: "Initech Supply",
    category: "RAW",
    country: "Korea",
    terms: "Net 60",
    openOrders: 0,
    spendYtd: 92_300,
    currency: "USD",
    status: "ON_HOLD",
  },
  {
    id: "5",
    code: "SUP-0031",
    name: "Hokuto Logistics",
    category: "LOGISTICS",
    country: "Japan",
    terms: "Net 15",
    openOrders: 12,
    spendYtd: 158_740,
    currency: "USD",
    status: "ACTIVE",
  },
  {
    id: "6",
    code: "SUP-0034",
    name: "Kansai Fasteners",
    category: "FASTENERS",
    country: "Japan",
    terms: "Net 30",
    openOrders: 2,
    spendYtd: 48_210,
    currency: "USD",
    status: "ACTIVE",
  },
  {
    id: "7",
    code: "SUP-0040",
    name: "Meridian Steelworks",
    category: "RAW",
    country: "Vietnam",
    terms: "Net 45",
    openOrders: 1,
    spendYtd: 0,
    currency: "USD",
    status: "ONBOARDING",
  },
  {
    id: "8",
    code: "SUP-0043",
    name: "Sato Carton Co.",
    category: "PACKAGING",
    country: "Japan",
    terms: "Net 30",
    openOrders: 4,
    spendYtd: 61_880,
    currency: "USD",
    status: "ACTIVE",
  },
];

export function SupplierList() {
  const { column } = createColumnHelper<Supplier>();
  const table = useDataTable({
    data: { rows: SUPPLIERS },
    columns: [
      column({ id: "code", label: "Code", type: "text", pin: "left" }),
      column({ id: "name", label: "Supplier", type: "text" }),
      column({
        id: "category",
        label: "Category",
        type: "badge",
        accessor: (row) => row.category,
        typeOptions: {
          badgeVariantMap: {
            RAW: "outline-info",
            PACKAGING: "outline-neutral",
            FASTENERS: "outline-neutral",
            LOGISTICS: "outline-info",
          },
          badgeLabelMap: {
            RAW: "Raw material",
            PACKAGING: "Packaging",
            FASTENERS: "Fasteners",
            LOGISTICS: "Logistics",
          },
        },
      }),
      column({ id: "country", label: "Country", type: "text" }),
      column({ id: "terms", label: "Terms", type: "text" }),
      column({
        id: "openOrders",
        label: "Open POs",
        type: "number",
        footer: aggregations.sum((row) => row.openOrders),
      }),
      column({
        id: "spendYtd",
        label: "Spend YTD",
        type: "money",
        typeOptions: { currency: (row: Supplier) => row.currency, locale: "en-US" },
        footer: aggregations.sum(
          (row) => row.spendYtd,
          (sum) => <strong>{money(sum)}</strong>,
        ),
      }),
      column({
        id: "status",
        label: "Status",
        type: "badge",
        accessor: (row) => row.status,
        typeOptions: {
          badgeVariantMap: { ACTIVE: "success", ON_HOLD: "warning", ONBOARDING: "info" },
          badgeLabelMap: { ACTIVE: "Active", ON_HOLD: "On hold", ONBOARDING: "Onboarding" },
        },
      }),
    ],
  });

  return (
    <Layout>
      <Layout.Header title="Suppliers" actions={[<Button key="new">New supplier</Button>]} />
      <Layout.Column>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="subtle-neutral">8 suppliers</Badge>
            <Badge variant="subtle-warning">1 on hold</Badge>
            <Badge variant="subtle-info">1 onboarding</Badge>
          </div>
          <DataTable.Root value={table}>
            <DataTable.Table />
          </DataTable.Root>
        </div>
      </Layout.Column>
    </Layout>
  );
}

// 🔽 Purchase order with matrix line items --------------------------------------

const SIZES = ["XS", "S", "M", "L", "XL"] as const;

type MatrixStyle = {
  code: string;
  name: string;
  unitPrice: number;
  colours: { name: string; swatch: string; qty: number[] }[];
};

// 🧪 Dummy Data: an apparel purchase order, ordered by style × colourway × size
const MATRIX_STYLES: MatrixStyle[] = [
  {
    code: "ST-2041",
    name: "Merino crew sweater",
    unitPrice: 4_800,
    colours: [
      { name: "Navy", swatch: "#1e2a4a", qty: [10, 24, 36, 30, 12] },
      { name: "Charcoal", swatch: "#3f3f46", qty: [8, 20, 32, 28, 10] },
      { name: "Oat", swatch: "#d8ccb4", qty: [6, 14, 20, 16, 6] },
    ],
  },
  {
    code: "ST-2057",
    name: "Selvedge chore jacket",
    unitPrice: 11_200,
    colours: [
      { name: "Indigo", swatch: "#283d73", qty: [0, 12, 18, 18, 8] },
      { name: "Olive", swatch: "#5a5f3a", qty: [0, 8, 12, 10, 4] },
    ],
  },
];

const yen = (value: number) =>
  new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(value);

type MatrixRow = { id: string; name: string; swatch: string } & Record<
  (typeof SIZES)[number],
  number
>;

// Each style's matrix is a DataTable with inline cell editing: quantities read as
// plain numbers and turn into an editor on click (Enter commits, Escape cancels),
// the same interaction as AppShell's line items.
function MatrixCard({
  style,
  onChange,
}: {
  style: MatrixStyle;
  onChange: (style: MatrixStyle) => void;
}) {
  const rows = useMemo<MatrixRow[]>(
    () =>
      style.colours.map((c) => ({
        id: c.name,
        name: c.name,
        swatch: c.swatch,
        ...Object.fromEntries(SIZES.map((size, i) => [size, c.qty[i]])),
      })) as MatrixRow[],
    [style],
  );
  const units = rows.reduce((n, r) => n + SIZES.reduce((m, size) => m + r[size], 0), 0);
  const unitsOf = (row: MatrixRow) => SIZES.reduce((m, size) => m + row[size], 0);

  const { column } = createColumnHelper<MatrixRow>();
  const table = useDataTable({
    data: { rows },
    columns: [
      column({
        id: "name",
        label: "Colourway",
        type: "text",
        render: (row) => (
          <span className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-3 rounded-full border border-border"
              style={{ background: row.swatch }}
            />
            {row.name}
          </span>
        ),
        footer: "Total",
      }),
      ...SIZES.map((size, si) =>
        column({
          id: size,
          label: size,
          type: "number",
          accessor: (row) => row[size],
          footer: aggregations.sum((row) => row[size]),
          edit: {
            onValueCommitted: (row, value) => {
              if (value === null || !Number.isInteger(value) || value < 0) {
                throw new CellEditError("Enter a whole number of units.");
              }
              onChange({
                ...style,
                colours: style.colours.map((c) =>
                  c.name === row.id
                    ? { ...c, qty: c.qty.map((q, j) => (j === si ? value : q)) }
                    : c,
                ),
              });
            },
          },
        }),
      ),
      column({
        id: "units",
        label: "Units",
        type: "number",
        accessor: unitsOf,
        footer: aggregations.sum(unitsOf, (sum) => <strong>{sum}</strong>),
      }),
      column({
        id: "amount",
        label: "Amount",
        type: "money",
        accessor: (row) => unitsOf(row) * style.unitPrice,
        typeOptions: { currency: "JPY", locale: "ja-JP" },
        footer: aggregations.sum(
          (row) => unitsOf(row) * style.unitPrice,
          (sum) => <strong>{yen(sum ?? 0)}</strong>,
        ),
      }),
    ],
  });

  return (
    <Card.Root>
      <Card.Header
        title={`${style.code} · ${style.name}`}
        description={`${yen(style.unitPrice)} per unit · ${units} units · ${yen(units * style.unitPrice)}`}
      />
      <Card.Content padding="none">
        <DataTable.Root value={table}>
          <DataTable.Table />
        </DataTable.Root>
      </Card.Content>
    </Card.Root>
  );
}

export function MatrixPurchaseOrder() {
  const [styles, setStyles] = useState(MATRIX_STYLES);
  const units = styles.reduce(
    (n, s) => n + s.colours.reduce((m, c) => m + c.qty.reduce((a, b) => a + b, 0), 0),
    0,
  );
  const amount = styles.reduce(
    (n, s) => n + s.unitPrice * s.colours.reduce((m, c) => m + c.qty.reduce((a, b) => a + b, 0), 0),
    0,
  );

  return (
    <Layout>
      <Layout.Header
        title="PO-01063 · Kurume Knitworks"
        actions={[
          <Button key="draft" variant="outline">
            Save draft
          </Button>,
          <Button key="submit">Submit order</Button>,
        ]}
      />
      <Layout.Column>
        <div className="flex flex-col gap-4">
          <DescriptionCard
            title="Order summary"
            columns={4}
            data={{
              season: "AW 2027",
              delivery: "2027-07-15",
              units,
              amount,
              currency: "JPY",
              status: "draft",
            }}
            fields={[
              { key: "season", label: "Season" },
              { key: "delivery", label: "Delivery", type: "date", meta: { dateFormat: "medium" } },
              { key: "units", label: "Total units" },
              {
                key: "amount",
                label: "Order total",
                type: "money",
                meta: { currencyKey: "currency" },
              },
            ]}
          />
          {styles.map((style, i) => (
            <MatrixCard
              key={style.code}
              style={style}
              onChange={(next) => setStyles((all) => all.map((s, j) => (j === i ? next : s)))}
            />
          ))}
        </div>
      </Layout.Column>
    </Layout>
  );
}
