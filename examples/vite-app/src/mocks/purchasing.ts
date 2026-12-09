import type { CollectionVariables } from "@tailor-platform/app-shell";

export const products = {
  "BIN-120": "Stackable storage bin",
  "LBL-020": "Shelf label holder",
  "TRY-040": "Display tray",
  "TOT-060": "Packing tote",
  "BSK-080": "Wire display basket",
} as const;

export type ProductId = keyof typeof products;

const productCategories = {
  Storage: ["BIN-120", "TOT-060"],
  Displays: ["LBL-020", "TRY-040", "BSK-080"],
} as const satisfies Record<string, readonly ProductId[]>;

const categoryId = (name: string) => `category:${name}`;
export const productCategoryIds = Object.keys(productCategories).map(categoryId);

export const initialReorderPoints: Record<ProductId, number> = {
  "BIN-120": 20,
  "LBL-020": 12,
  "TRY-040": 10,
  "TOT-060": 15,
  "BSK-080": 8,
};

export function isValidReorderPoint(value: number | null): value is number {
  return value !== null && Number.isSafeInteger(value) && value >= 0;
}

// Start in the fixture week with a split delivery and an overdue order.
export const initialDemoDate = "2026-06-10";
export const dayMs = 86_400_000;

export const warehouses = ["North Warehouse", "South Warehouse"] as const;
export const suppliers = ["Alder Supply", "Harbor Goods", "Juniper Works"] as const;
export const orderStatuses = ["pending", "awaiting", "partial", "overdue", "received"] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export type Delivery = {
  date: string;
  quantity: number;
  receivedOn?: string;
};

export type Order = {
  id: string;
  warehouse: (typeof warehouses)[number];
  supplier: (typeof suppliers)[number];
  productId: ProductId;
  placedOn: string;
  approvedOn?: string;
  deliveries: Delivery[];
};

export const initialOrders: Order[] = [
  {
    id: "PO-1001",
    warehouse: warehouses[0],
    supplier: suppliers[0],
    productId: "BIN-120",
    placedOn: "2026-06-02",
    approvedOn: "2026-06-03",
    deliveries: [
      { date: "2026-06-08", quantity: 40, receivedOn: "2026-06-08" },
      { date: "2026-06-11", quantity: 60 },
    ],
  },
  {
    id: "PO-1002",
    warehouse: warehouses[1],
    supplier: suppliers[1],
    productId: "LBL-020",
    placedOn: "2026-06-04",
    approvedOn: "2026-06-05",
    deliveries: [{ date: "2026-06-09", quantity: 80 }],
  },
  {
    id: "PO-1003",
    warehouse: warehouses[0],
    supplier: suppliers[2],
    productId: "TRY-040",
    placedOn: "2026-06-10",
    deliveries: [{ date: "2026-06-12", quantity: 36 }],
  },
  {
    id: "PO-1004",
    warehouse: warehouses[1],
    supplier: suppliers[0],
    productId: "TOT-060",
    placedOn: "2026-06-03",
    approvedOn: "2026-06-04",
    deliveries: [{ date: "2026-06-10", quantity: 50 }],
  },
  {
    id: "PO-1005",
    warehouse: warehouses[0],
    supplier: suppliers[1],
    productId: "BIN-120",
    placedOn: "2026-06-09",
    approvedOn: "2026-06-10",
    deliveries: [{ date: "2026-06-16", quantity: 120 }],
  },
  {
    id: "PO-1006",
    warehouse: warehouses[1],
    supplier: suppliers[2],
    productId: "BSK-080",
    placedOn: "2026-06-01",
    approvedOn: "2026-06-02",
    deliveries: [{ date: "2026-06-05", quantity: 24, receivedOn: "2026-06-05" }],
  },
  {
    id: "PO-1007",
    warehouse: warehouses[1],
    supplier: suppliers[0],
    productId: "TOT-060",
    placedOn: "2026-06-10",
    deliveries: [{ date: "2026-06-13", quantity: 72 }],
  },
];

export function deliveryStatus({ date, receivedOn }: Delivery, demoDate: string) {
  return receivedOn ? "received" : date < demoDate ? "overdue" : "scheduled";
}

export function orderStatus(order: Order, demoDate: string): OrderStatus {
  if (!order.approvedOn) return "pending";
  const statuses = order.deliveries.map((delivery) => deliveryStatus(delivery, demoDate));
  if (statuses.every((status) => status === "received")) return "received";
  if (statuses.includes("overdue")) return "overdue";
  return statuses.includes("received") ? "partial" : "awaiting";
}

export function orderQuantities(order: Order) {
  const total = order.deliveries.reduce((sum, delivery) => sum + delivery.quantity, 0);
  const received = order.deliveries.reduce(
    (sum, delivery) => sum + (delivery.receivedOn ? delivery.quantity : 0),
    0,
  );
  return { total, received };
}

export const productMetadata = {
  name: "product",
  pluralForm: "products",
  fields: [
    { name: "id", type: "enum", required: true, enumValues: Object.keys(products) },
    { name: "name", type: "string", required: true },
    { name: "receivedUnits", type: "number", required: true },
    { name: "reorderPoint", type: "number", required: true },
  ],
} as const;

type ProductLeaf = {
  id: ProductId;
  name: string;
  receivedUnits: number;
  reorderPoint: number;
  children?: never;
};

type ProductCategory = {
  id: string;
  name: string;
  receivedUnits: number;
  reorderPoint: null;
  children: ProductLeaf[];
};

export type ProductRow = ProductLeaf | ProductCategory;

export function listProducts(orders: Order[], reorderPoints = initialReorderPoints): ProductLeaf[] {
  return (Object.keys(products) as ProductId[]).map((id) => ({
    id,
    name: products[id],
    reorderPoint: reorderPoints[id],
    receivedUnits: orders.reduce(
      (sum, order) => (order.productId === id ? sum + orderQuantities(order).received : sum),
      0,
    ),
  }));
}

export function queryProducts(
  orders: Order[],
  variables: CollectionVariables,
  reorderPoints: Record<ProductId, number>,
) {
  const matchingProducts = selectRows(listProducts(orders, reorderPoints), variables);
  const categories: ProductCategory[] = Object.entries(productCategories).flatMap(
    ([name, skus]) => {
      const children = matchingProducts.filter(({ id }) => skus.some((sku) => sku === id));
      if (!children.length) return [];
      return [
        {
          id: categoryId(name),
          name,
          children,
          receivedUnits: children.reduce((sum, product) => sum + product.receivedUnits, 0),
          reorderPoint: null,
        },
      ];
    },
  );
  return paginateRows<ProductRow>(categories, variables.pagination);
}

export type OrderAction = { type: "approve" } | { type: "receive"; date: string };

export function canUpdateOrderOn(order: Order, demoDate: string) {
  return demoDate >= (order.approvedOn ?? order.placedOn);
}

export function updateOrder(order: Order, action: OrderAction, demoDate: string): Order {
  if (!canUpdateOrderOn(order, demoDate)) return order;
  if (action.type === "approve") {
    return order.approvedOn ? order : { ...order, approvedOn: demoDate };
  }
  if (
    !order.approvedOn ||
    !order.deliveries.some(({ date, receivedOn }) => date === action.date && !receivedOn)
  ) {
    return order;
  }
  // shortcut: each fixture has at most one delivery per day; use delivery IDs if that changes.
  return {
    ...order,
    deliveries: order.deliveries.map((delivery) =>
      delivery.date === action.date ? { ...delivery, receivedOn: demoDate } : delivery,
    ),
  };
}

export const orderMetadata = {
  name: "purchaseOrder",
  pluralForm: "purchaseOrders",
  fields: [
    { name: "productId", type: "enum", required: true, enumValues: Object.keys(products) },
    { name: "status", type: "enum", required: true, enumValues: orderStatuses },
    { name: "supplier", type: "enum", required: true, enumValues: suppliers },
    { name: "warehouse", type: "enum", required: true, enumValues: warehouses },
    { name: "placedOn", type: "date", required: true },
    { name: "ordered", type: "number", required: true },
    { name: "receivedUnits", type: "number", required: true },
  ],
} as const;

export type OrderRow = Order & { status: OrderStatus; ordered: number; receivedUnits: number };

export function queryOrders(orders: Order[], variables: CollectionVariables, demoDate: string) {
  const rows: OrderRow[] = orders.map((item) => {
    const { total, received } = orderQuantities(item);
    return {
      ...item,
      status: orderStatus(item, demoDate),
      ordered: total,
      receivedUnits: received,
    };
  });
  return paginateRows(selectRows(rows, variables), variables.pagination);
}

function compare(left: unknown, right: unknown) {
  return typeof left === "number" && typeof right === "number"
    ? left - right
    : String(left).localeCompare(String(right));
}

// shortcut: the name filter only generates literal contains patterns; implement other operators if exposed.
function matchContainsPattern(actual: unknown, value: unknown) {
  if (typeof actual !== "string" || typeof value !== "string" || !value.startsWith("(?i)"))
    return false;
  const literal = value.slice(4).replace(/\\(.)/g, "$1");
  return actual.toLowerCase().includes(literal.toLowerCase());
}

function selectRows<TRow extends Record<string, unknown>>(
  rows: TRow[],
  { query, order }: CollectionVariables,
) {
  const filtered = rows.filter((row) =>
    Object.entries(query ?? {}).every(([field, operators]) =>
      Object.entries(operators ?? {}).every(([operator, value]) => {
        const actual = row[field];
        switch (operator) {
          case "eq":
            return actual === value;
          case "ne":
            return actual !== value;
          case "in":
            return Array.isArray(value) && value.includes(actual);
          case "nin":
            return Array.isArray(value) && !value.includes(actual);
          case "gt":
            return compare(actual, value) > 0;
          case "gte":
            return compare(actual, value) >= 0;
          case "lt":
            return compare(actual, value) < 0;
          case "lte":
            return compare(actual, value) <= 0;
          case "between": {
            if (!value || typeof value !== "object") return false;
            const { min, max } = value as { min?: unknown; max?: unknown };
            return (
              (min == null || compare(actual, min) >= 0) &&
              (max == null || compare(actual, max) <= 0)
            );
          }
          case "contains":
            return (
              typeof actual === "string" && typeof value === "string" && actual.includes(value)
            );
          case "regex":
            return matchContainsPattern(actual, value);
          default:
            return true;
        }
      }),
    ),
  );
  filtered.sort((a, b) => {
    for (const { field, direction } of order ?? []) {
      const comparison = compare(a[field], b[field]);
      if (comparison) return direction === "Desc" ? -comparison : comparison;
    }
    return 0;
  });
  return filtered;
}

function paginateRows<TRow>(filtered: TRow[], pagination: CollectionVariables["pagination"]) {
  const size = pagination.first ?? pagination.last ?? 5;
  const start = pagination.after
    ? Number(pagination.after)
    : pagination.before
      ? Math.max(0, Number(pagination.before) - size)
      : pagination.last
        ? Math.max(0, Math.floor((filtered.length - 1) / size) * size)
        : 0;
  const end = start + size;
  return {
    rows: filtered.slice(start, end),
    total: filtered.length,
    pageInfo: {
      hasNextPage: end < filtered.length,
      endCursor: String(end),
      hasPreviousPage: start > 0,
      startCursor: String(start),
    },
  };
}

export function searchOrders(orders: Order[], query: string) {
  const needle = query.trim().toLowerCase();
  return orders.filter(({ id, productId, supplier }) =>
    [id, productId, products[productId], supplier].some((value) =>
      value.toLowerCase().includes(needle),
    ),
  );
}
