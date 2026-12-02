import { useRef } from "react";
import { Trash2 } from "lucide-react";
import {
  ActionPanel,
  ActivityCard,
  Button,
  DescriptionCard,
  Layout,
  Text,
  useToast,
} from "@tailor-platform/app-shell";

export function BasicUsage() {
  return (
    <Layout>
      <Layout.Column>
        <Text.h2>Main Content</Text.h2>
        <Text.p>Your main content goes here...</Text.p>
      </Layout.Column>
      <Layout.Column>
        <Text.h2>Sidebar</Text.h2>
        <Text.p>Additional info or actions...</Text.p>
      </Layout.Column>
    </Layout>
  );
}

export function OrderDetailPage() {
  const toast = useToast();
  const updates = useRef<HTMLDivElement>(null);
  const order = {
    number: "PO-1042",
    supplier: { name: "Northwind Supplies" },
    delivery: new Date(2026, 2, 25),
    note: "Deliver to the Main Warehouse.",
  };

  return (
    <div className="@container">
      <Layout className="grid-cols-1! @min-[38rem]:grid-cols-[minmax(0,1fr)_280px]!">
        <Layout.Header
          title={`Order ${order.number}`}
          actions={[
            <Button
              key="updates"
              size="sm"
              variant="outline"
              onClick={() => updates.current?.focus()}
            >
              Jump to updates
            </Button>,
          ]}
        />
        <Layout.Column>
          <DescriptionCard
            title="Order overview"
            data={order}
            fields={[
              { key: "number", label: "Order number", meta: { copyable: true } },
              { key: "supplier.name", label: "Supplier" },
              { key: "delivery", label: "Expected delivery", type: "date" },
              { key: "note", label: "Notes" },
            ]}
          />
        </Layout.Column>
        <Layout.Column>
          <ActionPanel
            title="Order actions"
            actions={[
              {
                key: "delete",
                label: "Delete demo order",
                icon: <Trash2 />,
                variant: "destructive",
                confirmation: {
                  title: `Delete order ${order.number}?`,
                  description: (
                    <>
                      This is a demo. Review the line items below; no data will be changed.
                      {Array.from({ length: 30 }, (_, index) => (
                        <span className="mt-1 block" key={index}>
                          Line {index + 1} — Warehouse supplies
                        </span>
                      ))}
                    </>
                  ),
                  cancelLabel: "Keep order",
                },
                onClick: async () => {
                  await new Promise((resolve) => setTimeout(resolve, 750));
                  toast.success("Demo deletion completed. No order was deleted.");
                },
              },
            ]}
          />
          <div ref={updates} role="region" aria-label="Order updates" tabIndex={-1}>
            <ActivityCard
              title="Updates"
              groupBy="day"
              items={[
                {
                  id: "confirmed",
                  description: "Order confirmed",
                  timestamp: new Date(2026, 2, 21, 15),
                },
                {
                  id: "created",
                  description: "Order created",
                  timestamp: new Date(2026, 2, 20, 9),
                },
              ]}
            />
          </div>
        </Layout.Column>
      </Layout>
    </div>
  );
}

export function FourColumns() {
  return (
    <Layout>
      <Layout.Column>
        <Text.p className="rounded border p-4">First quarter</Text.p>
      </Layout.Column>
      <Layout.Column>
        <Text.p className="rounded border p-4">Second quarter</Text.p>
      </Layout.Column>
      <Layout.Column>
        <Text.p className="rounded border p-4">Third quarter</Text.p>
      </Layout.Column>
      <Layout.Column>
        <Text.p className="rounded border p-4">Fourth quarter</Text.p>
      </Layout.Column>
    </Layout>
  );
}

export function PageHeader() {
  return (
    <Layout>
      <Layout.Header
        title="Order #12345"
        actions={[
          <Button key="edit">Edit</Button>,
          <Button key="delete" variant="destructive">
            Delete
          </Button>,
        ]}
      />
      <Layout.Column>
        <Text.p>Order line items</Text.p>
      </Layout.Column>
      <Layout.Column>
        <Text.p>Shipping details</Text.p>
      </Layout.Column>
    </Layout>
  );
}

export function HeaderWithChildren() {
  return (
    <Layout>
      <Layout.Header title="Order #12345" actions={[<Button key="edit">Edit</Button>]}>
        <Text.p variant="body-sm" className="text-muted-foreground">
          Supplier · Due 30 Nov 2026
        </Text.p>
      </Layout.Header>
      <Layout.Column>
        <Text.p>Order line items</Text.p>
      </Layout.Column>
    </Layout>
  );
}

export function AreaMode() {
  return (
    <Layout>
      <Layout.Column area="left">
        <Text.p className="rounded border p-4">Sidebar</Text.p>
      </Layout.Column>
      <Layout.Column area="main">
        <Text.h2>Content</Text.h2>
      </Layout.Column>
    </Layout>
  );
}

export function GapSpacing() {
  return (
    <Layout gap={6}>
      <Layout.Column>
        <Text.p className="rounded border p-4">Main content</Text.p>
      </Layout.Column>
      <Layout.Column>
        <Text.p className="rounded border p-4">Sidebar</Text.p>
      </Layout.Column>
    </Layout>
  );
}

export function CustomLayout() {
  return (
    <Layout className="bg-muted rounded-lg">
      <Layout.Column>
        <Text.p className="p-4">A muted layout surface</Text.p>
      </Layout.Column>
    </Layout>
  );
}

export function ColumnStyling() {
  return (
    <Layout>
      <Layout.Column className="bg-card shadow-sm">
        <Text.p className="p-4">Main content with a background and shadow</Text.p>
      </Layout.Column>
      <Layout.Column className="space-y-4">
        <Text.p>Sidebar overview</Text.p>
        <Text.p>Additional information</Text.p>
      </Layout.Column>
    </Layout>
  );
}
