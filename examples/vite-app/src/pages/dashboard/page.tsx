import {
  Button,
  Grid,
  Layout,
  Link,
  MetricCard,
  type AppShellPageProps,
} from "@tailor-platform/app-shell";
import { CircleAlert, ClipboardCheck, LayoutDashboard, PackageCheck } from "lucide-react";
import { labels, useT } from "../../i18n-labels";
import { useOrders } from "../../mocks/order-store";
import { orderStatus, type OrderStatus } from "../../mocks/purchasing";
import { ReceivingSchedule } from "../../receiving-schedule";
import { paths } from "../../routes.generated";

const DashboardPage = () => {
  const t = useT();
  const { orders, demoDate } = useOrders();
  const statuses = orders.map((order) => orderStatus(order, demoDate));
  const metrics = [
    { status: "pending", icon: <ClipboardCheck /> },
    { status: "overdue", icon: <CircleAlert /> },
    { status: "received", icon: <PackageCheck /> },
  ] as const satisfies readonly { status: OrderStatus; icon: React.ReactNode }[];

  return (
    <Layout>
      <Layout.Header
        title={t("dashboardTitle")}
        actions={[
          <Button
            key="orders"
            variant="outline"
            render={<Link to={paths.for("/dashboard/orders")} />}
          >
            {t("viewOrders")}
          </Button>,
        ]}
      />
      <Layout.Column>
        <Grid minChildWidth={175} gap={4}>
          {metrics.map(({ status, icon }) => (
            <Link
              key={status}
              to={{
                pathname: paths.for("/dashboard/orders"),
                search: new URLSearchParams({ "f.status:in": JSON.stringify([status]) }).toString(),
              }}
              className="block rounded-lg hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <MetricCard
                title={t(status)}
                value={statuses.filter((value) => value === status).length}
                icon={icon}
                className="hover:border-ring"
              />
            </Link>
          ))}
        </Grid>
        <ReceivingSchedule />
      </Layout.Column>
    </Layout>
  );
};

DashboardPage.appShellPageProps = {
  meta: { title: labels.t("dashboardTitle"), icon: <LayoutDashboard /> },
} satisfies AppShellPageProps;

export default DashboardPage;
