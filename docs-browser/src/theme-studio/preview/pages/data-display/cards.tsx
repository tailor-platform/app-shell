import {
  ActivityCard,
  Badge,
  Button,
  Card,
  DescriptionCard,
  DocumentProgressCard,
  Grid,
  MetricCard,
  Text,
} from "@tailor-platform/app-shell";
import { Package, Truck, Wallet } from "lucide-react";
import { activities, orderDetail } from "./data.ts";

export function CardsSection() {
  return (
    <Grid columns={{ initial: 1, lg: 3 }} gap={4}>
      <Card.Root>
        <Card.Header title="Card with header" description="Description text sits below the title" />
        <Card.Content>
          <Text.p>
            Card body text on the card surface. A card groups one task: a summary, a form or a list.
          </Text.p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge variant="subtle-info">Open</Badge>
            <Badge variant="subtle-success">Matched</Badge>
            <Badge variant="outline-warning">Review</Badge>
          </div>
        </Card.Content>
        <Card.Content className="border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <Text.span variant="body-sm" className="text-muted-foreground">
              Footer area: last synced 5 min ago
            </Text.span>
            <Button size="sm" variant="outline">
              Refresh
            </Button>
          </div>
        </Card.Content>
      </Card.Root>

      <Card.Root>
        <Card.Header
          className="border-b"
          title="Divided header"
          description="Header with a bottom border"
        />
        <Card.Content className="pt-6">
          <Text.p className="text-muted-foreground">
            Muted text under a divider, then actions below.
          </Text.p>
          <div className="mt-3 flex gap-2">
            <Button size="sm">Approve</Button>
            <Button size="sm" variant="secondary">
              Hold
            </Button>
            <Button size="sm" variant="outline">
              Reject
            </Button>
          </div>
        </Card.Content>
      </Card.Root>

      <Card.Root>
        <Card.Header title="Muted block inside card" />
        <Card.Content>
          <div className="rounded-md bg-muted p-3 text-foreground">
            <Text.p variant="body-sm">Muted block with foreground text.</Text.p>
            <Text.p variant="body-sm" className="text-muted-foreground">
              And muted-foreground text on the same block.
            </Text.p>
          </div>
        </Card.Content>
      </Card.Root>
    </Grid>
  );
}

export function MetricsSection() {
  return (
    <Grid columns={{ initial: 1, sm: 2, xl: 4 }} gap={4}>
      <MetricCard
        title="Open purchase orders"
        value="128"
        trend={{ direction: "up", value: "+12%" }}
        description="vs last month"
        icon={<Package size={14} />}
      />
      <MetricCard
        title="Overdue invoices"
        value="$24,300"
        trend={{ direction: "down", value: "-8%" }}
        description="vs last month"
        icon={<Wallet size={14} />}
      />
      <MetricCard
        title="Shipments in transit"
        value="37"
        trend={{ direction: "neutral", value: "0%" }}
        description="this week"
        icon={<Truck size={14} />}
      />
      <MetricCard title="Revenue (MTD)" value="$184,200" description="no trend" />
    </Grid>
  );
}

export function DetailSection() {
  return (
    <Grid columns={{ initial: 1, xl: 3 }} gap={4}>
      <Grid.Item colSpan={{ initial: 1, xl: 2 }}>
        <DescriptionCard
          title="Order details"
          columns={3}
          data={orderDetail}
          headerAction={
            <Button size="sm" variant="outline">
              Edit
            </Button>
          }
          fields={[
            { key: "orderNumber", label: "Order number", meta: { copyable: true } },
            {
              key: "supplier",
              label: "Supplier",
              type: "link",
              meta: { hrefKey: "supplierUrl", external: true },
            },
            {
              key: "status",
              label: "Status",
              type: "badge",
              meta: { badgeVariantMap: { approved: "subtle-info" } },
            },
            {
              key: "totalAmount",
              label: "Total",
              type: "money",
              meta: { currencyKey: "currency" },
            },
            { key: "orderDate", label: "Order date", type: "date", meta: { dateFormat: "medium" } },
            { key: "requestedBy", label: "Requested by" },
            { type: "divider" },
            {
              key: "tags",
              label: "Tags",
              type: "badge",
              meta: {
                badgeVariantMap: {
                  urgent: "error",
                  fragile: "warning",
                  international: "outline-info",
                  bulk: "neutral",
                },
                maxVisible: 3,
              },
            },
            { key: "shippingAddress", label: "Shipping address", type: "address" },
            { key: "note", label: "Note", meta: { truncateLines: 2 } },
          ]}
        />
      </Grid.Item>
      <div className="flex flex-col gap-4">
        <DocumentProgressCard
          title="Receiving status"
          percent={30}
          total={40}
          segments={[
            { label: "Net received", value: 10, color: "indigo" },
            { label: "Returned", value: 2, color: "pink" },
          ]}
          legend={[
            { label: "Received items", value: 12, color: "indigo" },
            { label: "Returned items", value: 2, color: "pink" },
            { label: "Yet to receive", value: 26, color: "neutral" },
          ]}
        />
        <DocumentProgressCard
          title="Invoice matching"
          percent={72}
          segments={[
            { label: "Matched", value: 18, color: "green" },
            { label: "Partial", value: 4, color: "amber" },
            { label: "Disputed", value: 2, color: "red" },
            { label: "Not started", value: 1, color: "blue" },
          ]}
        />
      </div>
    </Grid>
  );
}

export function ActivitySection() {
  return <ActivityCard items={activities} title="Order updates" groupBy="day" maxVisible={4} />;
}
