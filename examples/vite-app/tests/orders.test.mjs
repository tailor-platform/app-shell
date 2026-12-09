import assert from "node:assert/strict";
import { test } from "node:test";
import {
  deliveryStatus,
  initialDemoDate as demoDate,
  initialOrders,
  initialReorderPoints,
  isValidReorderPoint,
  listProducts,
  orderQuantities,
  orderStatus,
  queryOrders,
  queryProducts,
  searchOrders,
  updateOrder,
} from "../src/mocks/purchasing.ts";

test("receiving the second split delivery completes the order without double-counting", () => {
  const order = initialOrders[0];
  assert.equal(orderStatus(order, demoDate), "partial");
  assert.deepEqual(orderQuantities(order), { received: 40, total: 100 });
  const action = { type: "receive", date: "2026-06-11" };
  const received = updateOrder(order, action, demoDate);
  assert.equal(received.deliveries[1].receivedOn, demoDate);
  assert.equal(deliveryStatus(received.deliveries[1], demoDate), "received");
  assert.equal(orderStatus(received, demoDate), "received");
  assert.deepEqual(orderQuantities(received), { received: 100, total: 100 });
  assert.equal(updateOrder(received, action, demoDate), received);
  assert.equal(orderStatus(order, demoDate), "partial");
});

test("only an approved order can receive an existing delivery", () => {
  const order = initialOrders[2];
  const action = { type: "receive", date: "2026-06-12" };
  assert.equal(orderStatus(order, demoDate), "pending");
  assert.equal(updateOrder(order, action, demoDate), order);
  const approved = updateOrder(order, { type: "approve" }, demoDate);
  assert.equal(orderStatus(approved, demoDate), "awaiting");
  assert.equal(updateOrder(approved, { ...action, date: "2026-06-13" }, demoDate), approved);
  assert.equal(orderStatus(updateOrder(approved, action, demoDate), demoDate), "received");
});

test("the selected demo date drives overdue status and new receipt dates", () => {
  const order = initialOrders[0];
  const selectedDate = "2026-06-12";
  const action = { type: "receive", date: "2026-06-11" };
  assert.equal(orderStatus(order, action.date), "partial");
  assert.equal(orderStatus(order, selectedDate), "overdue");
  assert.equal(updateOrder(order, action, "2026-06-02"), order);
  const received = updateOrder(order, action, selectedDate);
  assert.equal(received.deliveries[1].receivedOn, selectedDate);
  assert.equal(orderStatus(received, demoDate), "received");
});

test("the catalogue sums received units across purchase orders for the same SKU", () => {
  const sku = initialOrders[0].productId;
  assert.equal(listProducts(initialOrders).find(({ id }) => id === sku)?.receivedUnits, 40);
  const orders = initialOrders.map((order) =>
    order.id === "PO-1005"
      ? updateOrder(order, { type: "receive", date: "2026-06-16" }, demoDate)
      : order,
  );
  assert.equal(listProducts(orders).find(({ id }) => id === sku)?.receivedUnits, 160);
});

test("the order query filters and sorts before applying its cursor", () => {
  const options = {
    query: { productId: { eq: "BIN-120" } },
    order: [{ field: "placedOn", direction: "Desc" }],
  };
  const first = queryOrders(initialOrders, { ...options, pagination: { first: 1 } }, demoDate);
  assert.equal(first.total, 2);
  assert.deepEqual(
    first.rows.map(({ id }) => id),
    ["PO-1005"],
  );
  assert.equal(first.pageInfo.hasNextPage, true);
  const next = queryOrders(
    initialOrders,
    {
      ...options,
      pagination: { first: 1, after: first.pageInfo.endCursor },
    },
    demoDate,
  );
  assert.deepEqual(
    next.rows.map(({ id }) => id),
    ["PO-1001"],
  );
  assert.equal(next.pageInfo.hasNextPage, false);
});

test("the order query composes date and number filters with secondary sort keys", () => {
  const { rows } = queryOrders(
    initialOrders,
    {
      query: {
        placedOn: { between: { min: "2026-06-03", max: "2026-06-10" } },
        ordered: { gte: 50 },
      },
      order: [
        { field: "warehouse", direction: "Asc" },
        { field: "placedOn", direction: "Desc" },
      ],
      pagination: { first: 5 },
    },
    demoDate,
  );
  assert.deepEqual(
    rows.map(({ id }) => id),
    ["PO-1005", "PO-1007", "PO-1002", "PO-1004"],
  );
});

test("the product query paginates groups and sorts their SKUs numerically", () => {
  const orders = initialOrders.map((order) =>
    order.id === "PO-1005" || order.id === "PO-1004"
      ? updateOrder(order, { type: "receive", date: order.deliveries[0].date }, demoDate)
      : order,
  );
  const { total, rows } = queryProducts(
    orders,
    {
      query: { id: { in: ["BIN-120", "TOT-060"] } },
      order: [{ field: "receivedUnits", direction: "Desc" }],
      pagination: { first: 1 },
    },
    initialReorderPoints,
  );
  assert.equal(total, 1);
  assert.equal(rows[0].receivedUnits, 210);
  assert.deepEqual(
    rows[0].children.map(({ receivedUnits }) => receivedUnits),
    [160, 50],
  );
});

test("the catalogue accepts a whole reorder point and matches product names case-insensitively", () => {
  assert.equal(isValidReorderPoint(0), true);
  for (const invalid of [-1, 1.5, null, Infinity])
    assert.equal(isValidReorderPoint(invalid), false);
  const { rows } = queryProducts(
    initialOrders,
    {
      query: { name: { regex: "(?i)STACKABLE" } },
      pagination: { first: 5 },
    },
    { ...initialReorderPoints, "BIN-120": 0 },
  );
  assert.equal(rows.length, 1);
  assert.deepEqual(
    rows[0].children.map(({ id, reorderPoint }) => ({ id, reorderPoint })),
    [{ id: "BIN-120", reorderPoint: 0 }],
  );
});

test("command palette search matches the shared product catalogue", () => {
  assert.deepEqual(
    searchOrders(initialOrders, " stackable ").map(({ id }) => id),
    ["PO-1001", "PO-1005"],
  );
});
