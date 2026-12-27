// Sample data for the Orders scene. Trading company: purchase orders, suppliers, products.
// Fixed values only (no randomness) so every reload shows the same screen.

export type OrderStatus =
  | "Draft"
  | "Pending approval"
  | "Approved"
  | "In transit"
  | "Delayed"
  | "Received"
  | "Cancelled";
export type ReceiptStatus = "Not received" | "Partial" | "Complete";
export type BillingStatus = "Unbilled" | "Billed" | "Paid";

// `type`, not `interface`, so it satisfies the Record<string, unknown> row constraint.
export type Order = {
  id: string;
  supplier: string;
  buyer: string;
  status: OrderStatus;
  receipt: ReceiptStatus;
  billing: BillingStatus;
  total: number;
  currency: string;
  orderDate: string;
  expectedDate: string;
  items: number;
};

export const STATUSES: OrderStatus[] = [
  "Draft",
  "Pending approval",
  "Approved",
  "In transit",
  "Delayed",
  "Received",
  "Cancelled",
];

const SUPPLIERS = [
  "Pacific Rim Textiles",
  "Northwind Traders",
  "Kestrel Components",
  "Meridian Packaging",
  "Harbor Lane Foods",
  "Sakura Industrial",
  "Bluepeak Metals",
  "Oakridge Furniture",
  "Tidewater Chemicals",
  "Lumen Electronics",
  "Granite Peak Tools",
  "Alder & Finch Ltd.",
];
const BUYERS = ["A. Kimura", "B. Osei", "C. Lindqvist", "D. Alvarez"];

// [number, supplier, status, receipt, billing, total, order date, expected date, items]
type Row = [
  number,
  number,
  OrderStatus,
  ReceiptStatus,
  BillingStatus,
  number,
  string,
  string,
  number,
];

const ROWS: Row[] = [
  [1042, 0, "In transit", "Partial", "Unbilled", 8820, "2026-11-03", "2026-11-27", 6],
  [1041, 1, "Pending approval", "Not received", "Unbilled", 12480.5, "2026-11-22", "2026-12-10", 9],
  [1040, 2, "Approved", "Not received", "Unbilled", 3265, "2026-11-21", "2026-12-05", 4],
  [1039, 3, "Draft", "Not received", "Unbilled", 1190.8, "2026-11-20", "2026-12-02", 3],
  [1038, 4, "In transit", "Not received", "Unbilled", 7432.25, "2026-11-18", "2026-11-28", 7],
  [1037, 5, "Delayed", "Partial", "Billed", 21870, "2026-11-14", "2026-11-20", 12],
  [1036, 6, "Received", "Complete", "Paid", 15600, "2026-11-10", "2026-11-19", 5],
  [1035, 7, "Received", "Complete", "Billed", 9340.4, "2026-11-08", "2026-11-18", 8],
  [1034, 8, "Cancelled", "Not received", "Unbilled", 4015, "2026-11-07", "2026-11-21", 2],
  [1033, 9, "In transit", "Partial", "Unbilled", 18250, "2026-11-05", "2026-11-26", 11],
  [1032, 10, "Approved", "Not received", "Unbilled", 2780.9, "2026-11-04", "2026-12-01", 4],
  [1031, 11, "Received", "Complete", "Paid", 6120, "2026-11-02", "2026-11-12", 6],
  [1030, 0, "Received", "Complete", "Paid", 10450, "2026-10-30", "2026-11-10", 7],
  [1029, 2, "Delayed", "Not received", "Unbilled", 5875.6, "2026-10-28", "2026-11-14", 5],
  [1028, 3, "Received", "Complete", "Billed", 2240, "2026-10-27", "2026-11-06", 3],
  [1027, 4, "Cancelled", "Not received", "Unbilled", 980, "2026-10-26", "2026-11-09", 1],
  [1026, 1, "Received", "Complete", "Paid", 13910.75, "2026-10-24", "2026-11-05", 10],
  [1025, 5, "Received", "Complete", "Paid", 8200, "2026-10-22", "2026-11-03", 6],
  [1024, 6, "In transit", "Partial", "Billed", 26400, "2026-10-21", "2026-11-25", 14],
  [1023, 7, "Draft", "Not received", "Unbilled", 3450, "2026-10-20", "2026-11-30", 3],
  [1022, 8, "Received", "Complete", "Paid", 5190.3, "2026-10-18", "2026-10-29", 4],
  [1021, 9, "Pending approval", "Not received", "Unbilled", 9875, "2026-10-17", "2026-11-29", 8],
  [1020, 10, "Received", "Complete", "Billed", 1760, "2026-10-15", "2026-10-26", 2],
  [1019, 11, "Delayed", "Partial", "Unbilled", 11230, "2026-10-14", "2026-11-04", 9],
  [1018, 0, "Received", "Complete", "Paid", 7005.5, "2026-10-12", "2026-10-24", 5],
];

export const ORDERS: Order[] = ROWS.map(
  ([n, s, status, receipt, billing, total, orderDate, expectedDate, items], i) => ({
    id: `PO-${n}`,
    supplier: SUPPLIERS[s],
    buyer: BUYERS[i % BUYERS.length],
    status,
    receipt,
    billing,
    total,
    currency: "USD",
    orderDate,
    expectedDate,
    items,
  }),
);

export const findOrder = (id: string): Order => ORDERS.find((o) => o.id === id) ?? ORDERS[0];

// ---- Detail data (shown for any id, designed around PO-1042) ----

export type Line = {
  id: string;
  name: string;
  sku: string;
  qty: number;
  unit: string;
  unitPrice: number;
  received: number;
};

export const LINES: Line[] = [
  {
    id: "l1",
    name: "Cotton twill fabric 280gsm",
    sku: "TX-1180",
    qty: 1200,
    unit: "m",
    unitPrice: 4.85,
    received: 800,
  },
  {
    id: "l2",
    name: "Organic cotton thread",
    sku: "TX-2210",
    qty: 300,
    unit: "cone",
    unitPrice: 2.4,
    received: 300,
  },
  {
    id: "l3",
    name: "Woven care labels",
    sku: "PK-0331",
    qty: 5000,
    unit: "pcs",
    unitPrice: 0.06,
    received: 5000,
  },
  {
    id: "l4",
    name: "Recycled poly mailers",
    sku: "PK-0412",
    qty: 2500,
    unit: "pcs",
    unitPrice: 0.18,
    received: 0,
  },
  {
    id: "l5",
    name: "Brass snap buttons 15mm",
    sku: "HW-0905",
    qty: 8000,
    unit: "pcs",
    unitPrice: 0.09,
    received: 4000,
  },
  {
    id: "l6",
    name: "Zipper 20cm, matte black",
    sku: "HW-1120",
    qty: 1500,
    unit: "pcs",
    unitPrice: 0.42,
    received: 0,
  },
];
export const FREIGHT = 180;
export const linesSubtotal = LINES.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);

export type Shipment = {
  id: string;
  carrier: string;
  status: "Delivered" | "In transit" | "Scheduled" | "Delayed";
  start: string;
  end: string;
  lines: string;
};

export const SHIPMENTS: Shipment[] = [
  {
    id: "SHP-7781",
    carrier: "Oceanic Freight",
    status: "Delivered",
    start: "2026-11-05",
    end: "2026-11-14",
    lines: "Labels, thread",
  },
  {
    id: "SHP-7790",
    carrier: "Oceanic Freight",
    status: "In transit",
    start: "2026-11-12",
    end: "2026-11-27",
    lines: "Fabric (part), buttons (part)",
  },
  {
    id: "SHP-7796",
    carrier: "Skyline Air Cargo",
    status: "Delayed",
    start: "2026-11-17",
    end: "2026-11-29",
    lines: "Zippers",
  },
  {
    id: "SHP-7802",
    carrier: "Skyline Air Cargo",
    status: "Scheduled",
    start: "2026-11-26",
    end: "2026-12-04",
    lines: "Mailers, fabric (rest)",
  },
];

export const HISTORY = [
  {
    id: "h1",
    timestamp: "2026-11-23T16:20:00",
    actor: { name: "System" },
    description: "Shipment SHP-7796 marked as delayed by the carrier",
  },
  {
    id: "h2",
    timestamp: "2026-11-21T10:05:00",
    actor: { name: "C. Lindqvist" },
    description: "Added a note: supplier asked to split the fabric delivery",
  },
  {
    id: "h3",
    timestamp: "2026-11-14T09:40:00",
    actor: { name: "D. Alvarez" },
    description: "Received goods for lines 2 and 3 (SHP-7781)",
  },
  {
    id: "h4",
    timestamp: "2026-11-07T13:12:00",
    actor: { name: "Pacific Rim Textiles" },
    description: "Confirmed the order and the ship date",
  },
  {
    id: "h5",
    timestamp: "2026-11-04T11:30:00",
    actor: { name: "B. Osei" },
    description: "Approved the order (limit check passed)",
  },
  {
    id: "h6",
    timestamp: "2026-11-03T15:02:00",
    actor: { name: "A. Kimura" },
    description: "Created the order from requisition REQ-0388",
  },
];

export const SUPPLIER_CONTACT = {
  name: "Mei Tanaka",
  role: "Sales manager, Pacific Rim Textiles",
  email: "mei.tanaka@pacificrim.example",
  phone: "+81 3 5550 0142",
};
