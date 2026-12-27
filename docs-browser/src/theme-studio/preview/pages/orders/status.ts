import type { BadgeVariant } from "@tailor-platform/app-shell";

// The record's own status is a filled variant; derived statuses (receipt, billing)
// are outlined, as the document-detail guidance recommends.
export const STATUS_VARIANT: Record<string, BadgeVariant> = {
  Draft: "neutral",
  "Pending approval": "warning",
  Approved: "info",
  "In transit": "subtle-info",
  Delayed: "subtle-error",
  Received: "success",
  Cancelled: "error",
};

export const RECEIPT_VARIANT: Record<string, BadgeVariant> = {
  "Not received": "outline-neutral",
  Partial: "outline-warning",
  Complete: "outline-success",
};

export const BILLING_VARIANT: Record<string, BadgeVariant> = {
  Unbilled: "outline-neutral",
  Billed: "outline-info",
  Paid: "outline-success",
};

export const SHIPMENT_VARIANT: Record<string, BadgeVariant> = {
  Delivered: "success",
  "In transit": "info",
  Scheduled: "neutral",
  Delayed: "error",
};

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const formatMoney = (value: number) => money.format(value);

export const formatDay = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
