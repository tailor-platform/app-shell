export type PoStatus = {
  label: string;
  variant:
    | "success"
    | "warning"
    | "error"
    | "neutral"
    | "info"
    | "subtle-success"
    | "subtle-warning"
    | "subtle-error"
    | "subtle-info"
    | "subtle-neutral"
    | "outline-success"
    | "outline-warning"
    | "outline-error"
    | "outline-info"
    | "outline-neutral";
};

export type PurchaseOrder = {
  id: string;
  supplier: string;
  amount: number;
  due: string;
  status: PoStatus;
};

export const purchaseOrders: PurchaseOrder[] = [
  {
    id: "PO-24118",
    supplier: "Nagano Precision Parts",
    amount: 18420,
    due: "Nov 28, 2026",
    status: { label: "Approved", variant: "subtle-success" },
  },
  {
    id: "PO-24117",
    supplier: "Harbor Steel Trading",
    amount: 64250,
    due: "Nov 26, 2026",
    status: { label: "Overdue", variant: "error" },
  },
  {
    id: "PO-24113",
    supplier: "Kestrel Packaging",
    amount: 5380,
    due: "Dec 02, 2026",
    status: { label: "Pending approval", variant: "warning" },
  },
  {
    id: "PO-24109",
    supplier: "Meridian Textiles",
    amount: 27990,
    due: "Dec 05, 2026",
    status: { label: "In transit", variant: "subtle-info" },
  },
  {
    id: "PO-24104",
    supplier: "Lakeside Electronics",
    amount: 112600,
    due: "Nov 30, 2026",
    status: { label: "Partially received", variant: "subtle-warning" },
  },
  {
    id: "PO-24098",
    supplier: "Orion Chemical Supply",
    amount: 9740,
    due: "Nov 21, 2026",
    status: { label: "Received", variant: "success" },
  },
  {
    id: "PO-24091",
    supplier: "Sakura Fasteners",
    amount: 3115,
    due: "Dec 09, 2026",
    status: { label: "Draft", variant: "neutral" },
  },
  {
    id: "PO-24087",
    supplier: "Bluewater Logistics",
    amount: 21480,
    due: "Nov 24, 2026",
    status: { label: "Rejected", variant: "subtle-error" },
  },
];

export const months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];

export const orderSeries = [
  { key: "chart-1", name: "Raw materials", values: [118, 132, 124, 141, 150, 163] },
  { key: "chart-2", name: "Components", values: [86, 94, 101, 97, 112, 118] },
  { key: "chart-3", name: "Finished goods", values: [54, 61, 58, 70, 66, 79] },
];

export const trendSeries = [
  {
    key: "chart-1",
    name: "Revenue",
    unit: "k",
    values: [412, 438, 431, 466, 492, 521],
    dashed: false,
  },
  {
    key: "chart-4",
    name: "Purchase cost",
    unit: "k",
    values: [301, 318, 322, 335, 352, 361],
    dashed: true,
  },
];

export const spendByCategory = [
  { key: "chart-1", name: "Raw materials", value: 32 },
  { key: "chart-2", name: "Components", value: 24 },
  { key: "chart-3", name: "Packaging", value: 18 },
  { key: "chart-4", name: "Freight", value: 15 },
  { key: "chart-5", name: "Services", value: 11 },
];

const now = Date.now();
const ago = (minutes: number) => new Date(now - minutes * 60_000);

export const activities = [
  {
    id: "a1",
    actor: { name: "Aiko Tanaka" },
    description: "approved PO-24118",
    timestamp: ago(12),
  },
  {
    id: "a2",
    actor: { name: "Marcus Lee" },
    description: "changed the due date of PO-24104",
    timestamp: ago(47),
  },
  {
    id: "a3",
    actor: { name: "Sofia Rossi" },
    description: "received 240 units for PO-24098",
    timestamp: ago(130),
  },
  {
    id: "a4",
    actor: { name: "Kenji Mori" },
    description: "rejected PO-24087",
    timestamp: ago(260),
  },
  {
    id: "a5",
    actor: { name: "Aiko Tanaka" },
    description: "created PO-24091",
    timestamp: ago(420),
  },
];
