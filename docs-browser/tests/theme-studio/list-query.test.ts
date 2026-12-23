// The Orders scene filters its sample rows with the operators that AppShell's string filter sends.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ORDERS } from "../../src/theme-studio/preview/pages/orders/data.ts";
import { selectOrders } from "../../src/theme-studio/preview/pages/orders/list-query.ts";

const suppliers = (op: string, value: string) =>
  selectOrders(
    {
      query: { supplier: { [op]: value } },
      pagination: { first: ORDERS.length },
    } as unknown as Parameters<typeof selectOrders>[0],
    "",
    [],
  ).rows.map((row) => row.supplier);
const where = (keep: (supplier: string) => boolean) =>
  ORDERS.map((row) => row.supplier).filter(keep);

const { supplier } = ORDERS[0];
const start = supplier.slice(0, 4);
const end = supplier.slice(-4);

test("string operators match case-sensitively", () => {
  const cases: [string, string, (s: string) => boolean][] = [
    ["contains", start, (s) => s.includes(start)],
    ["notContains", start, (s) => !s.includes(start)],
    ["hasPrefix", start, (s) => s.startsWith(start)],
    ["notHasPrefix", start, (s) => !s.startsWith(start)],
    ["hasSuffix", end, (s) => s.endsWith(end)],
    ["notHasSuffix", end, (s) => !s.endsWith(end)],
  ];
  for (const [op, value, keep] of cases) {
    const expected = where(keep);
    assert.ok(expected.length > 0 && expected.length < ORDERS.length, op);
    assert.deepEqual(suppliers(op, value), expected, op);
  }
  assert.deepEqual(suppliers("contains", start.toUpperCase()), []);
});

test("a case-insensitive filter arrives as a (?i) regex", () => {
  assert.deepEqual(
    suppliers("regex", `(?i)${start.toUpperCase()}`),
    where((s) => s.includes(start)),
  );
});
