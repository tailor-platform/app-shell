// Sample data for the Components scene. Trading-company ERP content.

export const poStatuses = [
  "Draft",
  "Pending approval",
  "Approved",
  "Shipped",
  "Received",
  "Cancelled",
];

export const suppliers = [
  "Hoshino Steel Works",
  "Meridian Fasteners",
  "Northbay Packaging",
  "Sakura Components",
  "Tamura Logistics",
];

export const supplierGroups = [
  { label: "Preferred", items: ["Hoshino Steel Works", "Meridian Fasteners"] },
  { label: "Standard", items: ["Northbay Packaging", "Sakura Components", "Tamura Logistics"] },
];

export const products = [
  "Steel bracket 40 mm",
  "Hex bolt M8 x 30",
  "Corrugated carton L",
  "Rubber gasket 25 mm",
  "Pallet wrap 500 m",
];

export const warehouses = [
  "Tokyo main warehouse",
  "Osaka distribution centre",
  "Nagoya cross-dock",
];

export const buyers = ["Aiko Tanaka", "Ben Carter", "Chloe Nguyen", "Daniel Okafor"];

export const people = [
  { initials: "AT", name: "Aiko Tanaka" },
  { initials: "BC", name: "Ben Carter" },
  { initials: "CN", name: "Chloe Nguyen" },
  { initials: "DO", name: "Daniel Okafor" },
];

export const incoterms = ["FOB Yokohama", "CIF Rotterdam", "EXW Osaka", "DAP Singapore"];

export const orderTabs = [
  {
    value: "open",
    label: "Open orders",
    body: "24 purchase orders are waiting for supplier confirmation.",
  },
  {
    value: "shipped",
    label: "Shipped",
    body: "11 orders are in transit. Next arrival: PO-2041 on 28 Nov.",
  },
  { value: "invoiced", label: "Invoiced", body: "8 supplier invoices are matched. 2 need review." },
];
