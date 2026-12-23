import type { ActivityCardItem, BadgeVariant } from "@tailor-platform/app-shell";

export type OrderStatus = "Draft" | "Pending" | "Approved" | "Shipped" | "Delayed" | "Cancelled";

export type PurchaseOrder = {
  id: string;
  supplier: string;
  items: number;
  amount: number;
  status: OrderStatus;
  due: string;
};

export const orders: PurchaseOrder[] = [
  {
    id: "PO-2026-0412",
    supplier: "Nakamura Steel Works",
    items: 24,
    amount: 18450.0,
    status: "Approved",
    due: "Dec 02, 2026",
  },
  {
    id: "PO-2026-0413",
    supplier: "Harbor Packaging Co.",
    items: 120,
    amount: 3280.5,
    status: "Pending",
    due: "Dec 05, 2026",
  },
  {
    id: "PO-2026-0414",
    supplier: "Lumen Electronics",
    items: 8,
    amount: 42110.0,
    status: "Shipped",
    due: "Nov 29, 2026",
  },
  {
    id: "PO-2026-0415",
    supplier: "Greenfield Textiles",
    items: 60,
    amount: 9760.25,
    status: "Delayed",
    due: "Dec 11, 2026",
  },
  {
    id: "PO-2026-0416",
    supplier: "Kato Fasteners",
    items: 500,
    amount: 1190.0,
    status: "Draft",
    due: "Dec 14, 2026",
  },
  {
    id: "PO-2026-0417",
    supplier: "Oriental Plastics",
    items: 36,
    amount: 5340.8,
    status: "Cancelled",
    due: "Dec 18, 2026",
  },
];

export const statusVariant: Record<OrderStatus, BadgeVariant> = {
  Draft: "subtle-neutral",
  Pending: "subtle-warning",
  Approved: "subtle-info",
  Shipped: "subtle-success",
  Delayed: "subtle-error",
  Cancelled: "outline-neutral",
};

export const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const orderDetail = {
  orderNumber: "PO-2026-0412",
  supplier: "Nakamura Steel Works",
  supplierUrl: "https://example.com/suppliers/nakamura",
  status: "approved",
  tags: ["urgent", "fragile", "international", "bulk"],
  totalAmount: 18450,
  currency: "USD",
  orderDate: "2026-11-18T09:30:00",
  requestedBy: "Avery Brooks",
  note: "Deliver to the main warehouse, dock 3. Call the receiving office 30 minutes before arrival.",
  invoiceId: "INV-88301",
  invoiceNumber: "INV-88301",
  shippingAddress: { street: "1-2-3 Minato", city: "Yokohama", state: "Kanagawa", zip: "231-0001" },
};

const day = 24 * 60 * 60 * 1000;
const base = new Date(2026, 10, 24, 14, 0, 0).getTime();

export const activities: ActivityCardItem[] = [
  {
    id: "a1",
    actor: { name: "Avery Brooks" },
    description: "approved the purchase order",
    timestamp: new Date(base),
  },
  {
    id: "a2",
    actor: { name: "Morgan Lee" },
    description: "updated the delivery date",
    timestamp: new Date(base - 3 * 60 * 60 * 1000),
  },
  {
    id: "a3",
    description: "Status automatically changed to CONFIRMED",
    timestamp: new Date(base - 1 * day),
  },
  {
    id: "a4",
    actor: { name: "Jordan Park" },
    description: "added a note to line 3",
    timestamp: new Date(base - 2 * day),
  },
  {
    id: "a5",
    actor: { name: "Avery Brooks" },
    description: "created the purchase order",
    timestamp: new Date(base - 5 * day),
  },
];

export type Account = { code: string; name: string; children?: Account[] };

export const accounts: Account[] = [
  {
    code: "1000",
    name: "Assets",
    children: [
      { code: "1110", name: "Cash at bank" },
      { code: "1120", name: "Accounts receivable" },
      {
        code: "1200",
        name: "Inventory",
        children: [
          { code: "1210", name: "Raw materials" },
          { code: "1220", name: "Finished goods" },
        ],
      },
    ],
  },
  {
    code: "2000",
    name: "Liabilities",
    children: [
      { code: "2110", name: "Accounts payable" },
      { code: "2120", name: "Accrued expenses" },
    ],
  },
  { code: "3000", name: "Equity" },
];

export const statusRoles = ["info", "success", "warning", "danger", "neutral"] as const;
export const roleSuffixes = [
  "surface",
  "surface-hover",
  "border",
  "solid",
  "solid-hover",
  "text",
  "contrast",
  "indicator",
] as const;
