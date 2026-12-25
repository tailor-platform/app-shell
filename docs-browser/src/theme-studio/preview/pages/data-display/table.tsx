import { Badge, Card, Table, Text } from "@tailor-platform/app-shell";
import { orders, statusVariant, usd } from "./data.ts";

export function OrdersTable() {
  const total = orders.reduce((sum, o) => sum + o.amount, 0);
  return (
    <Card.Root>
      <Card.Header
        title="Purchase orders"
        description="Plain Table: selected row (PO-2026-0414), muted tint on odd rows, hover and footer total"
      />
      <Card.Content padding="none">
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.Head>Order</Table.Head>
              <Table.Head>Supplier</Table.Head>
              <Table.Head align="right">Items</Table.Head>
              <Table.Head align="right">Amount</Table.Head>
              <Table.Head>Status</Table.Head>
              <Table.Head>Due</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {orders.map((o, index) => (
              <Table.Row
                key={o.id}
                data-state={index === 2 ? "selected" : undefined}
                className={index % 2 === 1 ? "bg-muted/40" : undefined}
              >
                <Table.Cell>
                  <Text.span variant="code-sm">{o.id}</Text.span>
                </Table.Cell>
                <Table.Cell>{o.supplier}</Table.Cell>
                <Table.Cell align="right" className="tabular-nums">
                  {o.items}
                </Table.Cell>
                <Table.Cell align="right" className="tabular-nums">
                  {usd.format(o.amount)}
                </Table.Cell>
                <Table.Cell>
                  <Badge variant={statusVariant[o.status]}>{o.status}</Badge>
                </Table.Cell>
                <Table.Cell className="text-muted-foreground">{o.due}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
          <Table.Footer>
            <Table.Row>
              <Table.Cell colSpan={3}>Total</Table.Cell>
              <Table.Cell align="right" className="tabular-nums">
                {usd.format(total)}
              </Table.Cell>
              <Table.Cell colSpan={2} />
            </Table.Row>
          </Table.Footer>
        </Table.Root>
      </Card.Content>
    </Card.Root>
  );
}
