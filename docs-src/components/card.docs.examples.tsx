import { useState } from "react";
import {
  Button,
  Card,
  Checkbox,
  DataTable,
  Select,
  Table,
  Text,
  useCollectionVariables,
  useDataTable,
} from "@tailor-platform/app-shell";

export function BasicUsage() {
  return (
    <Card.Root>
      <Card.Header title="Order Details" description="Summary of order #1234" />
      <Card.Content>
        <Text.p>Content goes here</Text.p>
      </Card.Content>
    </Card.Root>
  );
}

export function HeaderAndFooterActions() {
  const orders = [
    { id: "ORD-101", status: "Open" },
    { id: "ORD-102", status: "Shipped" },
  ];
  const [saved, setSaved] = useState("All");
  const [draft, setDraft] = useState(saved);
  const changed = draft !== saved;
  const visible = orders.filter((order) => draft === "All" || order.status === draft);

  return (
    <Card.Root>
      <Card.Header
        title="Order details"
        description="Preview a filter before saving it."
        action={
          <Select
            aria-label="Order filter"
            items={["All", "Open", "Shipped"]}
            value={draft}
            onValueChange={(value) => setDraft(value ?? "All")}
          />
        }
      />
      <Card.Content>
        <ul className="mb-2 list-disc ps-5">
          {visible.map(({ id, status }) => (
            <li key={id}>
              {id} · {status}
            </li>
          ))}
        </ul>
        <output>
          Saved filter: {saved}
          {changed ? " · Unsaved changes" : ""}
        </output>
      </Card.Content>
      <Card.Footer>
        <Button type="button" variant="outline" disabled={!changed} onClick={() => setDraft(saved)}>
          Cancel
        </Button>
        <Button type="button" disabled={!changed} onClick={() => setSaved(draft)}>
          Save
        </Button>
      </Card.Footer>
    </Card.Root>
  );
}

export function EdgeToEdgeTable() {
  return (
    <Card.Root>
      <Card.Header title="Line items" />
      <Card.Content padding="none">
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.Head>Item</Table.Head>
              <Table.Head align="right">Qty</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <Table.Row>
              <Table.Cell>Steel bracket</Table.Cell>
              <Table.Cell align="right">12</Table.Cell>
            </Table.Row>
            <Table.Row>
              <Table.Cell>Hex bolt M8</Table.Cell>
              <Table.Cell align="right">40</Table.Cell>
            </Table.Row>
          </Table.Body>
        </Table.Root>
      </Card.Content>
    </Card.Root>
  );
}

export function EdgeToEdgeDataTable() {
  const [paginated, setPaginated] = useState(true);
  const { variables, control } = useCollectionVariables({ params: { pageSize: 2 } });
  const items = [
    { id: "1", name: "Steel bracket", quantity: 12 },
    { id: "2", name: "Hex bolt M8", quantity: 40 },
    { id: "3", name: "Flat washer", quantity: 28 },
    { id: "4", name: "Socket screw", quantity: 16 },
  ];
  const { first, after, last, before } = variables.pagination;
  const end = last === undefined ? items.length : Number(before ?? items.length);
  const start =
    last === undefined ? (after == null ? 0 : Number(after) + 1) : Math.max(0, end - last);
  const rows = paginated
    ? items.slice(start, last === undefined ? start + (first ?? 2) : end)
    : items;
  const table = useDataTable({
    columns: [
      { id: "name", label: "Item", type: "text" },
      { id: "quantity", label: "Quantity", type: "number", pin: "right" },
    ],
    control,
    data: {
      rows,
      total: items.length,
      pageInfo: paginated
        ? {
            startCursor: String(start),
            endCursor: String(start + rows.length - 1),
            hasPreviousPage: start > 0,
            hasNextPage: start + rows.length < items.length,
          }
        : undefined,
    },
  });

  return (
    <div className="space-y-3">
      <Checkbox
        label="Show card header and pagination"
        checked={paginated}
        onCheckedChange={setPaginated}
      />
      <Card.Root>
        {paginated && <Card.Header title="Line items" />}
        <Card.Content padding="none">
          <DataTable.Root value={table}>
            <DataTable.Table />
            {paginated && (
              <DataTable.Footer>
                <DataTable.Pagination pageSizeOptions={[2, 4]} />
              </DataTable.Footer>
            )}
          </DataTable.Root>
        </Card.Content>
      </Card.Root>
    </div>
  );
}

export function ScrollableList() {
  const items = ["Steel bracket", "Hex bolt M8", "Flat washer", "Socket screw", "Lock nut"];

  return (
    <Card.Root>
      <Card.Header title="Recent line items" />
      <Card.Content
        padding="none"
        className="max-h-32 overflow-y-auto"
        role="region"
        tabIndex={0}
        aria-label="Recent line items"
      >
        <ul className="divide-y divide-border border-t border-border">
          {items.map((item) => (
            <li key={item} className="px-6 py-3 text-sm">
              {item}
            </li>
          ))}
        </ul>
      </Card.Content>
    </Card.Root>
  );
}

export function HeaderOnly() {
  return (
    <Card.Root>
      <Card.Header title="Summary" description="Key metrics for this period" />
    </Card.Root>
  );
}

export function ContentOnly() {
  return (
    <Card.Root>
      <Card.Content>
        <Text.p>No header needed for this card.</Text.p>
      </Card.Content>
    </Card.Root>
  );
}

export function CustomHeaderContent() {
  return (
    <Card.Root>
      <Card.Header title="Recent Orders">
        <Button size="sm" variant="outline">
          View all
        </Button>
      </Card.Header>
      <Card.Content padding="none">
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.Head>Order</Table.Head>
              <Table.Head>Status</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <Table.Row>
              <Table.Cell>ORD-12345</Table.Cell>
              <Table.Cell>Confirmed</Table.Cell>
            </Table.Row>
          </Table.Body>
        </Table.Root>
      </Card.Content>
    </Card.Root>
  );
}
