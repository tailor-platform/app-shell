import type { ReactNode } from "react";
import {
  BarChart3Icon,
  BoxesIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  PackageCheckIcon,
  ReceiptIcon,
  SearchIcon,
  ShoppingCartIcon,
  TruckIcon,
  UsersIcon,
  WarehouseIcon,
  BookOpenIcon,
} from "lucide-react";

import {
  Avatar,
  Button,
  DataTable,
  FilterRail,
  ItemList,
  Layout,
  useCollectionVariables,
  useDataTable,
  type FilterRailSection,
} from "@tailor-platform/app-shell";

// 🔽 ERP app frame -----------------------------------------------------------

// The frame pictures an app, so its navigation does nothing when clicked.
const noop = () => {};

export type NavKey =
  | "dashboard"
  | "purchase-orders"
  | "goods-receipts"
  | "suppliers"
  | "invoices"
  | "items"
  | "stock"
  | "warehouses"
  | "sales-orders"
  | "customers"
  | "journal"
  | "reports";

const NAV: { section?: string; items: { key: NavKey; label: string; icon: ReactNode }[] }[] = [
  { items: [{ key: "dashboard", label: "Dashboard", icon: <LayoutDashboardIcon /> }] },
  {
    section: "Purchasing",
    items: [
      { key: "purchase-orders", label: "Purchase orders", icon: <ShoppingCartIcon /> },
      { key: "goods-receipts", label: "Goods receipts", icon: <PackageCheckIcon /> },
      { key: "suppliers", label: "Suppliers", icon: <TruckIcon /> },
      { key: "invoices", label: "Supplier invoices", icon: <ReceiptIcon /> },
    ],
  },
  {
    section: "Inventory",
    items: [
      { key: "items", label: "Items", icon: <BoxesIcon /> },
      { key: "stock", label: "Stock levels", icon: <BarChart3Icon /> },
      { key: "warehouses", label: "Warehouses", icon: <WarehouseIcon /> },
    ],
  },
  {
    section: "Sales",
    items: [
      { key: "sales-orders", label: "Sales orders", icon: <FileTextIcon /> },
      { key: "customers", label: "Customers", icon: <UsersIcon /> },
    ],
  },
  {
    section: "Finance",
    items: [{ key: "journal", label: "Journal entries", icon: <BookOpenIcon /> }],
  },
];

const TRAIL: Record<NavKey, string> = {
  dashboard: "Dashboard",
  "purchase-orders": "Purchasing",
  "goods-receipts": "Purchasing",
  suppliers: "Purchasing",
  invoices: "Purchasing",
  items: "Inventory",
  stock: "Inventory",
  warehouses: "Inventory",
  "sales-orders": "Sales",
  customers: "Sales",
  journal: "Finance",
  reports: "Finance",
};

// ✅ Reusable Component: static ERP shell (sidebar + top bar) around a page body.
// The navigation is AppShell's ItemList; it is a picture of an app, so items do nothing.
export function ErpFrame({
  active,
  crumb,
  children,
}: {
  active: NavKey;
  crumb: string;
  children: ReactNode;
}) {
  const label = NAV.flatMap((g) => g.items).find((i) => i.key === active)?.label ?? "";
  return (
    <div className="flex h-[820px] overflow-hidden bg-background text-foreground">
      <aside className="flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="flex items-center gap-2.5 px-4 pt-4 pb-3">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
            A
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-semibold">Acme Manufacturing</span>
            <span className="text-xs text-muted-foreground">Production · Tokyo</span>
          </span>
        </div>
        <div className="px-3 pb-2">
          <span className="flex h-8 items-center gap-2 rounded-lg border border-sidebar-border bg-background px-2.5 text-sm text-muted-foreground">
            <SearchIcon className="size-4" aria-hidden /> Search
            <kbd className="ml-auto text-[11px]">⌘K</kbd>
          </span>
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          <ItemList.Root aria-label="Acme navigation">
            {NAV.map((group, gi) =>
              group.section ? (
                <ItemList.Section key={group.section} title={group.section}>
                  {group.items.map((item) => (
                    <ItemList.Item
                      key={item.key}
                      icon={item.icon}
                      isActive={item.key === active}
                      onClick={noop}
                    >
                      {item.label}
                    </ItemList.Item>
                  ))}
                </ItemList.Section>
              ) : (
                group.items.map((item) => (
                  <ItemList.Item
                    key={`${gi}-${item.key}`}
                    icon={item.icon}
                    isActive={item.key === active}
                    onClick={noop}
                  >
                    {item.label}
                  </ItemList.Item>
                ))
              ),
            )}
          </ItemList.Root>
        </nav>
        <div className="flex items-center gap-2.5 border-t border-sidebar-border px-4 py-3">
          <Avatar.Root size="sm">
            <Avatar.Fallback>AS</Avatar.Fallback>
          </Avatar.Root>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-medium">Aiko Sato</span>
            <span className="text-xs text-muted-foreground">Buyer</span>
          </span>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 shrink-0 items-center gap-1.5 border-b border-border px-5 text-sm">
          <span className="text-muted-foreground">{TRAIL[active]}</span>
          <span className="text-muted-foreground">/</span>
          <span className={crumb ? "text-muted-foreground" : "font-medium"}>{label}</span>
          {crumb && (
            <>
              <span className="text-muted-foreground">/</span>
              <span className="font-medium">{crumb}</span>
            </>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-auto p-5">{children}</div>
      </div>
    </div>
  );
}

// 🔽 Stock levels page with an exposed FilterRail ----------------------------

type Stock = {
  id: string;
  sku: string;
  item: string;
  category: string;
  warehouse: string;
  onHand: number;
  reserved: number;
  reorderPoint: number;
  status: "In stock" | "Low" | "Out of stock";
};

// 🧪 Dummy Data: stock positions across three warehouses
const STOCK: Stock[] = (
  [
    ["STL-COIL-2MM", "Cold-rolled steel coil, 2 mm", "Raw material", "Tokyo DC", 48, 12, 20],
    ["STL-SHEET-1.2", "Galvanised sheet, 1.2 mm", "Raw material", "Osaka plant", 9, 4, 30],
    ["ALU-BAR-20", "Aluminium bar, 20 mm", "Raw material", "Osaka plant", 0, 0, 15],
    ["FST-HEX-M8", "Hex bolt M8 × 40", "Fasteners", "Tokyo DC", 12_400, 2_000, 5_000],
    ["FST-NUT-M8", "Flange nut M8", "Fasteners", "Tokyo DC", 1_850, 1_200, 5_000],
    ["FST-WSH-M8", "Spring washer M8", "Fasteners", "Nagoya hub", 0, 0, 3_000],
    ["PKG-PALLET", "Export pallet, heat-treated", "Packaging", "Nagoya hub", 64, 6, 40],
    ["PKG-CARTON-L", "Carton, large", "Packaging", "Tokyo DC", 310, 40, 200],
    ["PKG-WRAP", "Stretch wrap, 500 mm", "Packaging", "Osaka plant", 22, 10, 50],
    ["ASM-BRKT-A", "Mounting bracket, type A", "Sub-assembly", "Osaka plant", 140, 60, 80],
    ["ASM-HSG-02", "Motor housing", "Sub-assembly", "Nagoya hub", 35, 30, 40],
    ["ASM-PCB-7", "Controller board rev 7", "Sub-assembly", "Tokyo DC", 0, 0, 25],
  ] as const
).map(([sku, item, category, warehouse, onHand, reserved, reorderPoint], i) => ({
  id: String(i + 1),
  sku,
  item,
  category,
  warehouse,
  onHand,
  reserved,
  reorderPoint,
  status: onHand === 0 ? "Out of stock" : onHand - reserved < reorderPoint ? "Low" : "In stock",
}));

const optionsOf = (values: string[]) => values.map((value) => ({ value, label: value }));

export function StockLevels() {
  const { control } = useCollectionVariables({});
  const sections: FilterRailSection<keyof Stock & string>[] = [
    {
      id: "status",
      label: "Availability",
      control: "checkbox",
      field: "status",
      options: optionsOf(["In stock", "Low", "Out of stock"]),
    },
    {
      id: "warehouse",
      label: "Warehouse",
      control: "checkbox",
      field: "warehouse",
      options: optionsOf(["Tokyo DC", "Osaka plant", "Nagoya hub"]),
    },
    {
      id: "category",
      label: "Category",
      control: "checkbox",
      field: "category",
      truncate: 3,
      options: optionsOf(["Raw material", "Fasteners", "Packaging", "Sub-assembly"]),
    },
  ];

  const rows = STOCK.filter((row) =>
    control.filters.every((filter) => {
      const value = row[filter.field as keyof Stock];
      return Array.isArray(filter.value)
        ? filter.value.includes(value as never)
        : value === filter.value;
    }),
  );

  const table = useDataTable<Stock>({
    data: { rows },
    control,
    columns: [
      { id: "sku", label: "SKU", type: "text" },
      { id: "item", label: "Item", type: "text" },
      { id: "warehouse", label: "Warehouse", type: "text" },
      { id: "onHand", label: "On hand", type: "number" },
      { id: "reserved", label: "Reserved", type: "number" },
      { id: "reorderPoint", label: "Reorder at", type: "number" },
      {
        id: "status",
        label: "Availability",
        type: "badge",
        typeOptions: {
          badgeVariantMap: {
            "In stock": "outline-success",
            Low: "outline-warning",
            "Out of stock": "outline-error",
          },
        },
      },
    ],
  });

  return (
    <Layout>
      <Layout.Header
        title="Stock levels"
        actions={[
          <Button key="export" variant="outline">
            Export
          </Button>,
          <Button key="adjust">Adjust stock</Button>,
        ]}
      />
      <Layout.Column>
        <div className="flex gap-5">
          <FilterRail.Root control={control} sections={sections} className="w-60 shrink-0">
            <FilterRail.Header title="Filters">
              <FilterRail.ClearAll>Clear all</FilterRail.ClearAll>
            </FilterRail.Header>
            <FilterRail.Sections />
          </FilterRail.Root>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="text-sm text-muted-foreground" role="status">
              {rows.length} of {STOCK.length} stock positions
            </span>
            <DataTable.Root value={table}>
              <DataTable.Table />
            </DataTable.Root>
          </div>
        </div>
      </Layout.Column>
    </Layout>
  );
}
