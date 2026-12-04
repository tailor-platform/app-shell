import {
  ActionPanel,
  Alert,
  Badge,
  Button,
  Card,
  DescriptionCard,
  DocumentProgressCard,
  Layout,
  Link,
  Table,
  useOverrideBreadcrumb,
  useParams,
  useResolvedLocale,
  useToast,
  type ActionPanelProps,
  type AppShellPageProps,
} from "@tailor-platform/app-shell";
import { ClipboardCheck, PackageCheck } from "lucide-react";
import { labels, useT } from "../../../../i18n-labels";
import { useOrders } from "../../../../mocks/order-store";
import {
  canUpdateOrderOn,
  deliveryStatus,
  orderQuantities,
  orderStatus,
  products,
  type Order,
} from "../../../../mocks/purchasing";
import { OrderActivity } from "../../../../order-activity";
import { paths } from "../../../../routes.generated";

function OrderDetail({ order }: { order: Order }) {
  const t = useT();
  const { locale } = useResolvedLocale();
  const toast = useToast();
  const { dispatch, demoDate } = useOrders();
  const { id } = order;
  const status = orderStatus(order, demoDate);
  const actionsEnabled = canUpdateOrderOn(order, demoDate);
  const { total, received } = orderQuantities(order);
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const formatDate = (date: string) => dateFormat.format(new Date(date));
  const actions: ActionPanelProps["actions"] = !order.approvedOn
    ? [
        {
          key: "approve",
          icon: <ClipboardCheck />,
          label: t("approve"),
          disabled: !actionsEnabled,
          confirmation: { title: t("approvePrompt", { id }), description: t("approveDescription") },
          onClick: () => {
            dispatch(id, { type: "approve" });
            toast.success(t("approvedToast", { id }));
          },
        },
      ]
    : order.deliveries
        .filter((delivery) => !delivery.receivedOn)
        .map(({ quantity, date }) => ({
          key: date,
          icon: <PackageCheck />,
          label: t("receiveAction", { quantity, date: formatDate(date) }),
          disabled: !actionsEnabled,
          confirmation: {
            title: t("receivePrompt", { id }),
            description: t("receiveDescription", { quantity }),
          },
          onClick: () => {
            dispatch(id, { type: "receive", date });
            toast.success(t("receivedToast", { id, quantity }));
          },
        }));

  return (
    <Layout>
      <Layout.Header
        title={id}
        actions={[
          <Button
            key="schedule"
            variant="outline"
            render={
              <Link to={{ pathname: paths.for("/dashboard"), hash: "#receiving-schedule" }} />
            }
          >
            {t("scheduleTitle")}
          </Button>,
          <Button
            key="activity"
            variant="ghost"
            render={<Link to={paths.for("/dashboard/orders/:id/activity", { id })} />}
          >
            {t("activity")}
          </Button>,
        ]}
      />
      <Layout.Column area="main" className="space-y-4">
        {(status === "pending" || status === "received") && (
          <Alert.Root variant={status === "received" ? "success" : "info"}>
            <Alert.Title>{t(status)}</Alert.Title>
            <Alert.Description>
              {t(status === "received" ? "allReceived" : "waitingApproval")}
            </Alert.Description>
          </Alert.Root>
        )}
        <DescriptionCard
          title={t("order")}
          data={{
            ...order,
            item: products[order.productId],
            status: t(status),
            total,
            placedOn: formatDate(order.placedOn),
          }}
          fields={[
            { key: "supplier", label: t("supplier") },
            { key: "warehouse", label: t("warehouse") },
            { key: "status", label: t("status") },
            { key: "item", label: t("item") },
            { key: "productId", label: t("sku") },
            { key: "total", label: t("ordered") },
            { key: "placedOn", label: t("placedOn") },
          ]}
        />
        <Card.Root>
          <Card.Header title={t("deliveries")} />
          <Card.Content>
            <Table.Root aria-label={t("deliveries")}>
              <Table.Header>
                <Table.Row>
                  <Table.Head>{t("plannedDate")}</Table.Head>
                  <Table.Head align="right">{t("quantity")}</Table.Head>
                  <Table.Head>{t("status")}</Table.Head>
                  <Table.Head>{t("receivedOn")}</Table.Head>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {order.deliveries.map((delivery) => {
                  const state = order.approvedOn ? deliveryStatus(delivery, demoDate) : "pending";
                  return (
                    <Table.Row key={delivery.date}>
                      <Table.Cell>{formatDate(delivery.date)}</Table.Cell>
                      <Table.Cell align="right">{delivery.quantity}</Table.Cell>
                      <Table.Cell>
                        <Badge
                          variant={
                            state === "received"
                              ? "outline-success"
                              : state === "overdue"
                                ? "outline-error"
                                : "outline-info"
                          }
                        >
                          {t(state)}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell>
                        {delivery.receivedOn ? formatDate(delivery.receivedOn) : "—"}
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          </Card.Content>
        </Card.Root>
      </Layout.Column>
      <Layout.Column area="right" className="space-y-4">
        {actions.length > 0 && !actionsEnabled && (
          <Alert.Root variant="warning">
            <Alert.Title>
              {t("actionDateTooEarly", { date: formatDate(order.approvedOn ?? order.placedOn) })}
            </Alert.Title>
          </Alert.Root>
        )}
        {actions.length > 0 && <ActionPanel title={t("actions")} actions={actions} />}
        <DocumentProgressCard
          title={t("deliveryProgress")}
          percent={Math.round((received / total) * 100)}
          segments={[
            { label: t("receivedUnits"), value: received, color: "green" },
            { label: t("remainingUnits"), value: total - received, color: "neutral" },
          ]}
        />
        <OrderActivity order={order} />
      </Layout.Column>
    </Layout>
  );
}

const OrderDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { orders } = useOrders();
  const t = useT();
  const order = orders.find((row) => row.id === id);
  useOverrideBreadcrumb(order?.id);
  return order ? (
    <OrderDetail order={order} />
  ) : (
    <Layout>
      <Layout.Header
        title={t("orderNotFound")}
        actions={[
          <Button key="orders" render={<Link to={paths.for("/dashboard/orders")} />}>
            {t("viewOrders")}
          </Button>,
        ]}
      />
    </Layout>
  );
};

OrderDetailPage.appShellPageProps = {
  meta: { title: labels.t("order") },
} satisfies AppShellPageProps;

export default OrderDetailPage;
