import { DescriptionCard, Text } from "@tailor-platform/app-shell";
import type { ReactNode } from "react";
import type { Order } from "../data";
import { BILLING_VARIANT, RECEIPT_VARIANT, STATUS_VARIANT, formatDay } from "../status";

// A `render` field owns its typography, so match the built-in value role.
const Value = ({ children }: { children: ReactNode }) => (
  <Text.span variant="body-md" className="text-foreground">
    {children}
  </Text.span>
);

const TAG_VARIANT = {
  Priority: "error",
  Seasonal: "outline-info",
  Fragile: "warning",
  Insured: "subtle-success",
  Tracked: "outline-neutral",
  Rush: "outline-success",
} as const;

export const OrderSummary = ({ order }: { order: Order }) => {
  const data = {
    ...order,
    docNumber: order.id,
    supplierHref: "/orders",
    terms: "Net 30",
    incoterm: "FOB Yokohama",
    tags: ["Priority", "Seasonal", "Fragile", "Insured", "Tracked", "Rush"],
  };
  return (
    <DescriptionCard
      title="Purchase order information"
      data={data}
      columns={3}
      fields={[
        { key: "docNumber", label: "Order number", meta: { copyable: true } },
        {
          key: "status",
          label: "Status",
          type: "badge",
          meta: { badgeVariantMap: STATUS_VARIANT },
        },
        {
          key: "receipt",
          label: "Receipt",
          type: "badge",
          meta: { badgeVariantMap: RECEIPT_VARIANT },
        },
        { key: "supplier", label: "Supplier", type: "link", meta: { hrefKey: "supplierHref" } },
        {
          key: "billing",
          label: "Billing",
          type: "badge",
          meta: { badgeVariantMap: BILLING_VARIANT },
        },
        {
          key: "tags",
          label: "Tags",
          type: "badge",
          meta: { maxVisible: 3, badgeVariantMap: TAG_VARIANT },
        },
        { type: "divider" },
        { key: "total", label: "Total", type: "money", meta: { currencyKey: "currency" } },
        {
          key: "orderDate",
          label: "Ordered",
          render: (o) => <Value>{formatDay(o.orderDate)}</Value>,
        },
        {
          key: "expectedDate",
          label: "Expected",
          render: (o) => <Value>{formatDay(o.expectedDate)}</Value>,
        },
        { key: "buyer", label: "Buyer" },
        { key: "terms", label: "Payment terms" },
        { key: "incoterm", label: "Incoterm" },
      ]}
    />
  );
};
