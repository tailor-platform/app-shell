import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Dialog,
  Layout,
  Menu,
  Tabs,
  Text,
  useOverrideBreadcrumb,
  useParams,
  useToast,
  type AppShellPageProps,
} from "@tailor-platform/app-shell";
import { Check, ChevronDown, FileText, Pencil } from "lucide-react";
import { findOrder, HISTORY, LINES, SHIPMENTS } from "../data";
import { BILLING_VARIANT, RECEIPT_VARIANT, STATUS_VARIANT, formatDay } from "../status";
import { EditSheet } from "../parts/edit-sheet";
import { HistoryTab } from "../parts/history-tab";
import { LinesTab } from "../parts/lines-tab";
import { ShipmentsTab } from "../parts/shipments-tab";
import { SideColumn } from "../parts/side-column";
import { OrderSummary } from "../parts/summary";

const OrderDetailPage = () => {
  const { id = "PO-1042" } = useParams<{ id: string }>();
  const order = findOrder(id);
  const toast = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  useOverrideBreadcrumb(order.id);

  return (
    <>
      <Layout>
        <Layout.Header
          title={`Purchase order ${order.id}`}
          actions={[
            <Button key="approve" onClick={() => toast.success(`${order.id} approved`)}>
              <Check />
              Approve order
            </Button>,
            <Button key="edit" variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil />
              Edit
            </Button>,
            <Menu.Root key="more">
              <Menu.Trigger render={<Button variant="outline" />}>
                More
                <ChevronDown />
              </Menu.Trigger>
              <Menu.Content position={{ align: "end" }}>
                <Menu.Item>Duplicate order</Menu.Item>
                <Menu.Item>Download PDF</Menu.Item>
                <Menu.Item>Revision history</Menu.Item>
                <Menu.Separator />
                <Menu.Item className="text-destructive" onClick={() => setCancelOpen(true)}>
                  Cancel order
                </Menu.Item>
              </Menu.Content>
            </Menu.Root>,
          ]}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={STATUS_VARIANT[order.status]}>{order.status}</Badge>
            <Badge variant={RECEIPT_VARIANT[order.receipt]}>{order.receipt}</Badge>
            <Badge variant={BILLING_VARIANT[order.billing]}>{order.billing}</Badge>
            <Text.span variant="body-sm" className="text-muted-foreground">
              Ordered {formatDay(order.orderDate)} by {order.buyer}
            </Text.span>
          </div>
        </Layout.Header>

        <Layout.Column>
          <Alert.Root variant="warning">
            <Alert.Title>Shipment SHP-7796 is delayed</Alert.Title>
            <Alert.Description>
              The carrier moved the arrival to Nov 29. The zippers on line 6 will miss the expected
              date.
            </Alert.Description>
          </Alert.Root>
          <Alert.Root variant="info">
            <Alert.Title>Closing this order cannot be undone</Alert.Title>
            <Alert.Description>
              Any quantity still outstanding is written off when the order closes.
            </Alert.Description>
          </Alert.Root>

          <OrderSummary order={order} />

          <Tabs.Root defaultValue="lines" variant="line" className="flex flex-col gap-4">
            <Tabs.List aria-label="Order sections" className="self-start">
              <Tabs.Tab value="lines">Lines ({LINES.length})</Tabs.Tab>
              <Tabs.Tab value="shipments">Shipments ({SHIPMENTS.length})</Tabs.Tab>
              <Tabs.Tab value="history">History ({HISTORY.length})</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="lines" className="flex flex-col gap-4">
              <LinesTab />
            </Tabs.Panel>
            <Tabs.Panel value="shipments" className="flex flex-col gap-4">
              <ShipmentsTab />
            </Tabs.Panel>
            <Tabs.Panel value="history" className="flex flex-col gap-4">
              <HistoryTab />
            </Tabs.Panel>
          </Tabs.Root>
        </Layout.Column>

        <Layout.Column area="right">
          <SideColumn
            onCreateReceipt={() => toast.info("Goods receipt form would open here")}
            onCancel={() => setCancelOpen(true)}
          />
        </Layout.Column>
      </Layout>

      <EditSheet open={editOpen} onOpenChange={setEditOpen} orderId={order.id} />

      <Dialog.Root open={cancelOpen} onOpenChange={setCancelOpen}>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Cancel {order.id}?</Dialog.Title>
            <Dialog.Description>
              The supplier will be told the order is cancelled. This cannot be undone.
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Footer>
            <Dialog.Close render={<Button variant="outline" />}>Keep order</Dialog.Close>
            <Button
              variant="destructive"
              onClick={() => {
                setCancelOpen(false);
                toast.error(`${order.id} cancelled`);
              }}
            >
              Cancel order
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
};

OrderDetailPage.appShellPageProps = {
  meta: { title: "Order detail", icon: <FileText /> },
} satisfies AppShellPageProps;

export default OrderDetailPage;
