import { useState, type ReactNode } from "react";

import {
  BarChart3Icon,
  CopyIcon,
  DownloadIcon,
  EllipsisIcon,
  EyeIcon,
  PackageCheckIcon,
  ShoppingCartIcon,
  TruckIcon,
  WarehouseIcon,
  XCircleIcon,
} from "lucide-react";

import {
  Attachment,
  Badge,
  Button,
  Card,
  DataTable,
  Dialog,
  FilterRail,
  ItemList,
  Menu,
  Text,
  Timeline,
  Tree,
  useAttachment,
  useCollectionVariables,
  useDataTable,
  type AttachmentItem,
  type FilterRailSection,
} from "@tailor-platform/app-shell";

// Richer, ERP-shaped versions of two component examples for the home canvas.

// 🔽 Production schedule (Timeline) -------------------------------------------

// 🧪 Dummy Data: 12 weeks of work orders across the Osaka plant's lines
const WEEKS = 12;
const W = 100 / WEEKS;

type Job = { id: string; label: string; start: number; end: number; color: string };
const LINES: { line: string; jobs: Job[] }[] = [
  {
    line: "Press line 1",
    jobs: [
      { id: "wo-101", label: "WO-101 · Brackets", start: 0, end: 2.5, color: "bg-blue-600" },
      { id: "wo-108", label: "WO-108 · Housings", start: 3, end: 6, color: "bg-blue-600" },
      { id: "wo-121", label: "WO-121 · Brackets", start: 7.5, end: 10, color: "bg-blue-600" },
    ],
  },
  {
    line: "Press line 2",
    jobs: [
      { id: "wo-104", label: "WO-104 · Panels", start: 1, end: 4.5, color: "bg-sky-600" },
      { id: "wo-115", label: "WO-115 · Panels", start: 5, end: 8.5, color: "bg-sky-600" },
    ],
  },
  {
    line: "Welding cell",
    jobs: [
      { id: "wo-102", label: "WO-102 · Frames", start: 2.5, end: 5, color: "bg-emerald-700" },
      { id: "wo-112", label: "WO-112 · Frames", start: 6, end: 9, color: "bg-emerald-700" },
    ],
  },
  {
    line: "Paint shop",
    jobs: [
      { id: "wo-103", label: "WO-103 · Powder coat", start: 5, end: 6.5, color: "bg-amber-600" },
      { id: "wo-113", label: "WO-113 · Powder coat", start: 9, end: 10.5, color: "bg-amber-600" },
    ],
  },
  {
    line: "Assembly A",
    jobs: [
      {
        id: "wo-105",
        label: "WO-105 · MA-200 motors",
        start: 6.5,
        end: 9.5,
        color: "bg-violet-600",
      },
    ],
  },
  {
    line: "Assembly B",
    jobs: [
      { id: "wo-106", label: "WO-106 · MA-120 motors", start: 4.5, end: 7, color: "bg-violet-600" },
      {
        id: "wo-118",
        label: "WO-118 · MA-200 motors",
        start: 9.5,
        end: 12,
        color: "bg-violet-600",
      },
    ],
  },
  {
    line: "Quality gate",
    jobs: [
      { id: "qc-1", label: "QC lot 41", start: 7, end: 7.8, color: "bg-rose-600" },
      { id: "qc-2", label: "QC lot 42", start: 9.6, end: 10.4, color: "bg-rose-600" },
    ],
  },
  {
    line: "Shipping",
    jobs: [
      { id: "sh-1", label: "Ship SO-882", start: 8, end: 8.8, color: "bg-slate-600" },
      { id: "sh-2", label: "Ship SO-907", start: 10.6, end: 11.6, color: "bg-slate-600" },
    ],
  },
];

const LINKS: [string, string][] = [
  ["wo-101", "wo-102"],
  ["wo-102", "wo-103"],
  ["wo-103", "wo-105"],
  ["wo-105", "qc-2"],
  ["wo-106", "qc-1"],
  ["qc-1", "sh-1"],
  ["qc-2", "sh-2"],
];

export function ProductionSchedule() {
  const pct = (week: number) => week * W;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline gap-3">
        <Text.span variant="heading-sm">Osaka plant · production schedule</Text.span>
        <Text.span className="text-muted-foreground">
          Weeks 45–56 · 8 lines · 17 work orders
        </Text.span>
      </div>
      <div className="flex overflow-hidden rounded-md border border-border bg-background">
        {/* Row labels; heights match the timeline rows (axis 56px + 44px rows). */}
        <div className="w-36 shrink-0 border-r border-border">
          <div className="h-14 border-b border-border bg-muted" />
          {LINES.map(({ line }) => (
            <div
              key={line}
              className="flex h-11 items-center border-b border-border px-3 text-sm font-medium last:border-b-0"
            >
              {line}
            </div>
          ))}
        </div>
        <Timeline.Root start={0} end={100} className="min-w-0 flex-1">
          <Timeline.Viewport
            axis={{
              className: "border-b border-border bg-muted",
              guides: Array.from({ length: WEEKS - 1 }, (_, i) => ({
                at: pct(i + 1),
                axisClassName: "bg-border",
                bodyClassName: "bg-border/60",
              })),
              levels: [
                {
                  kind: "spans",
                  items: [
                    { start: 0, end: pct(4), label: "November" },
                    { start: pct(4), end: pct(8), label: "December" },
                    { start: pct(8), end: 100, label: "January" },
                  ],
                },
                {
                  kind: "spans",
                  items: Array.from({ length: WEEKS }, (_, i) => ({
                    start: pct(i),
                    end: pct(i + 1),
                    label: `W${45 + i > 52 ? 45 + i - 52 : 45 + i}`,
                  })),
                },
              ],
            }}
            linkDefaults={{ style: { color: "var(--muted-foreground)" }, strokeWidth: 1.25 }}
          >
            {LINES.map(({ line, jobs }, r) => (
              <Timeline.Row
                key={line}
                height={44}
                className="border-b border-border"
                background={r % 2 ? { className: "bg-muted/40" } : undefined}
              >
                {jobs.map((job) => (
                  <Timeline.Interval
                    key={job.id}
                    id={job.id}
                    start={pct(job.start)}
                    end={pct(job.end)}
                    insetY={6}
                  >
                    <div
                      className={`flex h-full items-center truncate rounded-md px-2 text-xs font-medium text-white ${job.color}`}
                    >
                      {job.label}
                    </div>
                  </Timeline.Interval>
                ))}
              </Timeline.Row>
            ))}
            {LINKS.map(([from, to]) => (
              <Timeline.Link key={`${from}-${to}`} from={from} to={to} />
            ))}
          </Timeline.Viewport>
        </Timeline.Root>
      </div>
    </div>
  );
}

// 🔽 Bill of materials (Tree) ------------------------------------------------

type Part = { code: string; name: string; qty?: number; children?: Part[] };

// 🧪 Dummy Data: a motor assembly's bill of materials
const BOM: Part[] = [
  {
    code: "MA-200",
    name: "Motor assembly MA-200",
    children: [
      {
        code: "SA-STATOR",
        name: "Stator sub-assembly",
        qty: 1,
        children: [
          { code: "LAM-200", name: "Lamination stack", qty: 1 },
          { code: "WIRE-CU-08", name: "Copper winding, 0.8 mm", qty: 4 },
          { code: "INS-SLOT", name: "Slot insulation", qty: 36 },
        ],
      },
      {
        code: "SA-ROTOR",
        name: "Rotor sub-assembly",
        qty: 1,
        children: [
          { code: "SHAFT-20", name: "Shaft, 20 mm", qty: 1 },
          { code: "MAG-NDFEB", name: "NdFeB magnet", qty: 8 },
          { code: "BRG-6204", name: "Bearing 6204-2RS", qty: 2 },
        ],
      },
      {
        code: "SA-HOUSING",
        name: "Housing sub-assembly",
        qty: 1,
        children: [
          { code: "HSG-02", name: "Motor housing", qty: 1 },
          { code: "CAP-END", name: "End cap", qty: 2 },
          { code: "FST-HEX-M5", name: "Hex bolt M5 × 16", qty: 8 },
        ],
      },
      { code: "PCB-7", name: "Controller board rev 7", qty: 1 },
    ],
  },
];

export function BillOfMaterials() {
  const [picked, setPicked] = useState<string[]>(["MAG-NDFEB", "BRG-6204"]);
  return (
    <div className="flex flex-col gap-3">
      <Tree
        aria-label="Bill of materials for MA-200"
        className="h-[540px]"
        items={BOM}
        mapItem={(part) => ({ key: part.code, label: part.name, children: part.children })}
        // Matching every row keeps the whole BOM expanded on the canvas.
        filter={() => true}
        renderItem={(row) => (
          <span className="flex w-full items-center gap-3">
            <span className="text-xs text-muted-foreground tabular-nums">{row.item.code}</span>
            <span className="truncate">{row.item.name}</span>
            {row.item.qty != null && (
              <span className="ml-auto pr-2 text-xs tabular-nums text-muted-foreground">
                × {row.item.qty}
              </span>
            )}
          </span>
        )}
        selectionMode="checkbox"
        value={picked}
        onValueChange={setPicked}
      />
      <Text.p role="status" className="text-sm text-muted-foreground">
        {picked.length} parts selected for a purchase request
      </Text.p>
    </div>
  );
}

// 🔽 Purchase order attachments (Attachment) -----------------------------------

// Photo: "Rolls of steel are lined up in a warehouse" by Morteza Mohammadi,
// free under the Unsplash License: https://unsplash.com/photos/-kWkoUkFyp0
const COIL_PHOTO =
  "https://images.unsplash.com/photo-1697698532634-ea59b636ccea?auto=format&fit=crop&w=480&q=70";

// 🧪 Dummy Data: files attached to PO-01047
const PO_FILES: AttachmentItem[] = [
  {
    id: "coil-photo",
    fileName: "coil-delivery.jpg",
    mimeType: "image/jpeg",
    previewUrl: COIL_PHOTO,
  },
  { id: "po-pdf", fileName: "PO-01047.pdf", mimeType: "application/pdf" },
  { id: "mill-cert", fileName: "Mill-cert.pdf", mimeType: "application/pdf" },
];

export function PurchaseOrderAttachments() {
  const { props, applyChanges, isApplying } = useAttachment({
    initialItems: PO_FILES,
    accept: "image/*,.pdf",
  });
  const [saved, setSaved] = useState<string | null>(null);

  return (
    <Card.Root>
      <Card.Header
        title="PO-01047 attachments"
        description="Delivery photos, the signed PO and the mill certificate."
      />
      <Card.Content className="flex flex-col gap-4">
        <Attachment
          {...props}
          disabled={isApplying}
          uploadLabel="Add files"
          uploadHint="Images or PDFs, up to 20 MB."
          onDownload={() => {}}
        />
        <div className="flex items-center gap-3">
          <Button
            disabled={isApplying}
            onClick={() =>
              applyChanges(async (operations) => {
                setSaved(`${operations.length} change${operations.length === 1 ? "" : "s"} saved`);
              })
            }
          >
            Save changes
          </Button>
          <Text.span role="status" className="text-sm text-muted-foreground">
            {saved ?? "No unsaved changes"}
          </Text.span>
        </div>
        <Text.span className="text-xs text-muted-foreground">
          Photo: Morteza Mohammadi on Unsplash
        </Text.span>
      </Card.Content>
    </Card.Root>
  );
}

// 🔽 Navigation (ItemList) -----------------------------------------------------

const noop = () => {};

export function PurchasingNav() {
  const [active, setActive] = useState("purchase-orders");
  const item = (key: string, label: string, icon: ReactNode) => (
    <ItemList.Item icon={icon} isActive={active === key} onClick={() => setActive(key)}>
      {label}
    </ItemList.Item>
  );
  return (
    <ItemList.Root aria-label="Purchasing and inventory">
      <ItemList.Section title="Purchasing">
        {item("purchase-orders", "Purchase orders", <ShoppingCartIcon />)}
        {item("goods-receipts", "Goods receipts", <PackageCheckIcon />)}
        {item("suppliers", "Suppliers", <TruckIcon />)}
      </ItemList.Section>
      <ItemList.Section title="Inventory">
        {item("stock", "Stock levels", <BarChart3Icon />)}
        {item("warehouses", "Warehouses", <WarehouseIcon />)}
      </ItemList.Section>
    </ItemList.Root>
  );
}

// 🔽 Row actions (Menu) --------------------------------------------------------

export function OrderActionsMenu() {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border px-4 py-3">
      <span className="flex min-w-0 flex-col">
        <span className="font-medium">PO-01047</span>
        <span className="text-sm text-muted-foreground">Acme Metals · $53,086.00</span>
      </span>
      <Badge variant="subtle-warning" className="ml-auto">
        Partially received
      </Badge>
      <Menu.Root>
        <Menu.Trigger render={<Button variant="outline" size="icon" aria-label="Order actions" />}>
          <EllipsisIcon />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item onClick={noop}>
            <EyeIcon /> View order
          </Menu.Item>
          <Menu.Item onClick={noop}>
            <CopyIcon /> Duplicate
          </Menu.Item>
          <Menu.Item onClick={noop}>
            <DownloadIcon /> Download PDF
          </Menu.Item>
          <Menu.Separator />
          <Menu.Item onClick={noop}>
            <XCircleIcon /> Cancel open lines
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>
    </div>
  );
}

// 🔽 Supplier filters (FilterRail) ---------------------------------------------

type SupplierRow = { id: string; name: string; category: string; country: string; status: string };

// 🧪 Dummy Data: suppliers to filter
const SUPPLIER_ROWS: SupplierRow[] = [
  { id: "1", name: "Acme Metals", category: "Raw material", country: "Japan", status: "Active" },
  {
    id: "2",
    name: "Northwind Packaging",
    category: "Packaging",
    country: "Japan",
    status: "Active",
  },
  {
    id: "3",
    name: "Globex Components",
    category: "Fasteners",
    country: "Taiwan",
    status: "Active",
  },
  {
    id: "4",
    name: "Initech Supply",
    category: "Raw material",
    country: "Korea",
    status: "On hold",
  },
  { id: "5", name: "Kansai Fasteners", category: "Fasteners", country: "Japan", status: "Active" },
  {
    id: "6",
    name: "Meridian Steelworks",
    category: "Raw material",
    country: "Vietnam",
    status: "Onboarding",
  },
];
const toOptions = (values: string[]) => values.map((value) => ({ value, label: value }));

export function SupplierFilters() {
  const { control } = useCollectionVariables({});
  const sections: FilterRailSection<keyof SupplierRow & string>[] = [
    {
      id: "category",
      label: "Category",
      control: "checkbox",
      field: "category",
      options: toOptions(["Raw material", "Packaging", "Fasteners"]),
    },
    {
      id: "status",
      label: "Status",
      control: "radio",
      field: "status",
      options: toOptions(["Active", "On hold", "Onboarding"]),
    },
  ];
  const rows = SUPPLIER_ROWS.filter((row) =>
    control.filters.every((filter) => {
      const value = row[filter.field as keyof SupplierRow];
      return Array.isArray(filter.value) ? filter.value.includes(value) : value === filter.value;
    }),
  );
  const table = useDataTable<SupplierRow>({
    data: { rows },
    control,
    columns: [
      { id: "name", label: "Supplier", type: "text" },
      { id: "category", label: "Category", type: "text" },
      { id: "country", label: "Country", type: "text" },
      {
        id: "status",
        label: "Status",
        type: "badge",
        typeOptions: {
          badgeVariantMap: {
            Active: "outline-success",
            "On hold": "outline-warning",
            Onboarding: "outline-info",
          },
        },
      },
    ],
  });
  return (
    <div className="flex gap-4">
      <FilterRail.Root control={control} sections={sections} className="w-56 shrink-0">
        <FilterRail.Header title="Filters">
          <FilterRail.ClearAll>Clear all</FilterRail.ClearAll>
        </FilterRail.Header>
        <FilterRail.Sections />
      </FilterRail.Root>
      <div className="min-w-0 flex-1">
        <DataTable.Root value={table}>
          <DataTable.Table />
        </DataTable.Root>
      </div>
    </div>
  );
}

// 🔽 Confirm a destructive action (Dialog) ------------------------------------

export function CancelOrderDialog() {
  const [open, setOpen] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border px-4 py-3">
      <span className="flex min-w-0 flex-col">
        <span className="font-medium">PO-01052</span>
        <span className="text-sm text-muted-foreground">Northwind Packaging · $4,210.50</span>
      </span>
      <Badge variant={cancelled ? "outline-error" : "outline-neutral"} className="ml-auto">
        {cancelled ? "Cancelled" : "Draft"}
      </Badge>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger
          disabled={cancelled}
          render={<Button variant={cancelled ? "outline" : "destructive"} />}
          onClick={cancelled ? undefined : noop}
        >
          {cancelled ? "Cancelled" : "Cancel order"}
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Cancel PO-01052?</Dialog.Title>
            <Dialog.Description>
              Northwind Packaging is notified and the order can no longer be received against.
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Footer>
            <Dialog.Close render={<Button type="button" variant="outline" />}>
              Keep order
            </Dialog.Close>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setCancelled(true);
                setOpen(false);
              }}
            >
              Cancel order
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
}
