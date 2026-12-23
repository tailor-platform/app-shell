import { createColumnHelper } from "@tailor-platform/app-shell";
import { STATUSES, type Order } from "./data";
import { BILLING_VARIANT, RECEIPT_VARIANT, STATUS_VARIANT, formatDay } from "./status";

const { column } = createColumnHelper<Order>();

const options = (values: string[]) => values.map((v) => ({ value: v, label: v }));

export const orderColumns = [
  column({
    id: "id",
    label: "Order",
    type: "link",
    accessor: (row) => row.id,
    typeOptions: { href: (row) => `/orders/${row.id}` },
    pin: "left",
    width: 120,
    sort: { field: "id", type: "string" },
    filter: { field: "id", type: "string" },
  }),
  column({
    id: "supplier",
    label: "Supplier",
    type: "text",
    accessor: (row) => row.supplier,
    width: 170,
    truncate: true,
    sort: { field: "supplier", type: "string" },
    filter: { field: "supplier", type: "string" },
  }),
  column({
    id: "status",
    label: "Status",
    type: "badge",
    accessor: (row) => row.status,
    width: 150,
    typeOptions: { badgeVariantMap: STATUS_VARIANT },
    filter: { field: "status", type: "enum", options: options(STATUSES) },
  }),
  column({
    id: "receipt",
    label: "Receipt",
    type: "badge",
    accessor: (row) => row.receipt,
    width: 130,
    typeOptions: { badgeVariantMap: RECEIPT_VARIANT },
    filter: {
      field: "receipt",
      type: "enum",
      options: options(["Not received", "Partial", "Complete"]),
    },
  }),
  column({
    id: "billing",
    label: "Billing",
    type: "badge",
    accessor: (row) => row.billing,
    width: 105,
    typeOptions: { badgeVariantMap: BILLING_VARIANT },
  }),
  column({
    id: "total",
    label: "Total",
    type: "money",
    accessor: (row) => row.total,
    width: 130,
    typeOptions: { currency: "USD" },
    sort: { field: "total", type: "number" },
    filter: { field: "total", type: "number" },
  }),
  column({
    id: "orderDate",
    label: "Ordered",
    width: 120,
    render: (row) => formatDay(row.orderDate),
    sort: { field: "orderDate", type: "date" },
    filter: { field: "orderDate", type: "date" },
  }),
];
