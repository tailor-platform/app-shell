import {
  Button,
  Layout,
  Link,
  useParams,
  type AppShellPageProps,
} from "@tailor-platform/app-shell";
import { labels, useT } from "../../../../../i18n-labels";
import { useOrders } from "../../../../../mocks/order-store";
import { OrderActivity } from "../../../../../order-activity";
import { paths } from "../../../../../routes.generated";

const OrderActivityPage = () => {
  const { id } = useParams<{ id: string }>();
  const { orders } = useOrders();
  const t = useT();
  const order = orders.find((row) => row.id === id);
  return (
    <Layout>
      <Layout.Header
        title={order ? `${order.id} · ${t("activity")}` : t("orderNotFound")}
        actions={[
          <Button
            key="back"
            variant="outline"
            render={
              <Link
                to={
                  order
                    ? paths.for("/dashboard/orders/:id", { id: order.id })
                    : paths.for("/dashboard/orders")
                }
              />
            }
          >
            {t(order ? "order" : "viewOrders")}
          </Button>,
        ]}
      />
      <Layout.Column>{order && <OrderActivity order={order} />}</Layout.Column>
    </Layout>
  );
};

OrderActivityPage.appShellPageProps = {
  meta: { title: labels.t("activity") },
} satisfies AppShellPageProps;

export default OrderActivityPage;
