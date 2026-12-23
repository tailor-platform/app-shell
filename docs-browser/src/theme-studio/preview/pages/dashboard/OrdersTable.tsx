import { Badge, Button, Card, Link, Menu, Table } from "@tailor-platform/app-shell";
import { EllipsisVerticalIcon } from "lucide-react";
import { purchaseOrders } from "./data.ts";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const OrdersTable = () => (
  <Card.Root>
    <Card.Header
      title="Recent purchase orders"
      description="Latest 8 orders across all suppliers"
    />
    <Card.Content padding="none">
      <Table.Root>
        <Table.Header>
          <Table.Row>
            <Table.Head>PO number</Table.Head>
            <Table.Head>Supplier</Table.Head>
            <Table.Head align="right">Amount</Table.Head>
            <Table.Head>Due date</Table.Head>
            <Table.Head>Status</Table.Head>
            <Table.Head align="right">
              <span className="sr-only">Actions</span>
            </Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {purchaseOrders.map((po) => (
            <Table.Row key={po.id}>
              <Table.Cell>
                <Link to="/orders" className="font-medium text-primary hover:underline">
                  {po.id}
                </Link>
              </Table.Cell>
              <Table.Cell>{po.supplier}</Table.Cell>
              <Table.Cell align="right" className="tabular-nums">
                {usd.format(po.amount)}
              </Table.Cell>
              <Table.Cell className="whitespace-nowrap text-muted-foreground">{po.due}</Table.Cell>
              <Table.Cell>
                <Badge variant={po.status.variant}>{po.status.label}</Badge>
              </Table.Cell>
              <Table.Cell align="right">
                <Menu.Root>
                  <Menu.Trigger
                    render={
                      <Button variant="ghost" size="icon" aria-label={`Actions for ${po.id}`} />
                    }
                  >
                    <EllipsisVerticalIcon />
                  </Menu.Trigger>
                  <Menu.Content position={{ side: "bottom", align: "end", sideOffset: 4 }}>
                    <Menu.Item>View details</Menu.Item>
                    <Menu.Item>Duplicate</Menu.Item>
                    <Menu.Separator />
                    <Menu.Item>Cancel order</Menu.Item>
                  </Menu.Content>
                </Menu.Root>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
      <div className="flex justify-end border-t border-border px-6 py-3">
        <Button size="sm" variant="outline">
          View all orders
        </Button>
      </div>
    </Card.Content>
  </Card.Root>
);
