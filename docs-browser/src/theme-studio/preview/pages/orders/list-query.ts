import type { CollectionVariables, DataTableData, PageInfo } from "@tailor-platform/app-shell";
import { ORDERS, type Order } from "./data";

// Local stand-in for a GraphQL list query: applies the collection variables
// (filter query, sort, cursor pagination) to the sample orders.

function applyOperator(fieldValue: unknown, op: string, opValue: unknown): boolean {
  switch (op) {
    case "eq":
      return fieldValue === opValue;
    case "ne":
      return fieldValue !== opValue;
    case "gt":
      return (fieldValue as string | number) > (opValue as string | number);
    case "gte":
      return (fieldValue as string | number) >= (opValue as string | number);
    case "lt":
      return (fieldValue as string | number) < (opValue as string | number);
    case "lte":
      return (fieldValue as string | number) <= (opValue as string | number);
    case "between": {
      const { min, max } = opValue as { min: string | number; max: string | number };
      return (fieldValue as string | number) >= min && (fieldValue as string | number) <= max;
    }
    case "in":
      return Array.isArray(opValue) && opValue.includes(fieldValue);
    case "nin":
      return Array.isArray(opValue) && !opValue.includes(fieldValue);
    // Case-sensitive: `useCollectionVariables` sends a case-insensitive match as a `(?i)` regex.
    case "contains":
      return String(fieldValue).includes(String(opValue));
    case "notContains":
      return !String(fieldValue).includes(String(opValue));
    case "hasPrefix":
      return String(fieldValue).startsWith(String(opValue));
    case "notHasPrefix":
      return !String(fieldValue).startsWith(String(opValue));
    case "hasSuffix":
      return String(fieldValue).endsWith(String(opValue));
    case "notHasSuffix":
      return !String(fieldValue).endsWith(String(opValue));
    case "regex": {
      const pattern = String(opValue);
      const ci = pattern.startsWith("(?i)");
      return new RegExp(ci ? pattern.slice(4) : pattern, ci ? "i" : "").test(String(fieldValue));
    }
    default:
      return true;
  }
}

const matchesQuery = (row: Order, query: unknown): boolean => {
  if (!query) return true;
  return Object.entries(query as Record<string, Record<string, unknown>>).every(([field, ops]) =>
    Object.entries(ops).every(([op, value]) => applyOperator(row[field as keyof Order], op, value)),
  );
};

export function selectOrders(
  variables: CollectionVariables,
  search: string,
  removedIds: string[],
): DataTableData<Order> {
  const term = search.trim().toLowerCase();
  let rows = ORDERS.filter((r) => !removedIds.includes(r.id) && matchesQuery(r, variables.query));
  if (term) {
    rows = rows.filter((r) => `${r.id} ${r.supplier}`.toLowerCase().includes(term));
  }

  if (variables.order?.length) {
    const [{ field, direction }] = variables.order;
    const dir = direction === "Desc" ? -1 : 1;
    rows = [...rows].sort((a, b) => {
      const av = a[field as keyof Order];
      const bv = b[field as keyof Order];
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
  }

  const total = rows.length;
  const { first, after, last, before } = variables.pagination;
  let start: number;
  let end: number;
  if (last != null) {
    end = before != null ? Number(before) : total;
    start = Math.max(0, end - last);
  } else {
    start = after != null ? Number(after) + 1 : 0;
    end = start + (first ?? 10);
  }
  const page = rows.slice(start, end);
  const pageInfo: PageInfo = {
    startCursor: page.length ? String(start) : null,
    endCursor: page.length ? String(start + page.length - 1) : null,
    hasPreviousPage: start > 0,
    hasNextPage: start + page.length < total,
  };
  return { rows: page, pageInfo, total };
}
