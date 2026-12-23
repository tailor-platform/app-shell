import {
  Badge,
  Button,
  Grid,
  Layout,
  MetricCard,
  type AppShellPageProps,
} from "@tailor-platform/app-shell";
import { DownloadIcon, LayoutDashboardIcon, PlusIcon } from "lucide-react";
import { OrdersBarChart, SpendDonut, TrendLineChart } from "./Charts.tsx";
import { OrdersTable } from "./OrdersTable.tsx";
import { SidePanel } from "./SidePanel.tsx";

const DashboardPage = () => (
  <Layout>
    <Layout.Header
      title="Dashboard"
      actions={[
        <Badge key="status" variant="subtle-success">
          All systems normal
        </Badge>,
        <Button key="export" variant="outline">
          <DownloadIcon aria-hidden />
          Export
        </Button>,
        <Button key="new">
          <PlusIcon aria-hidden />
          New purchase order
        </Button>,
      ]}
    />
    <Layout.Column>
      <Grid minChildWidth={140} gap={4}>
        <MetricCard
          title="Revenue"
          value="$521,400"
          trend={{ direction: "up", value: "+5.9%" }}
          description="vs last month"
        />
        <MetricCard
          title="Open orders"
          value="184"
          trend={{ direction: "neutral", value: "0%" }}
          description="vs last week"
        />
        <MetricCard
          title="Late shipments"
          value="9"
          trend={{ direction: "down", value: "+3" }}
          description="vs last week"
        />
        <MetricCard
          title="Gross margin"
          value="30.8%"
          trend={{ direction: "up", value: "+1.2 pt" }}
          description="vs last month"
        />
      </Grid>
      <Grid minChildWidth={300} gap={4}>
        <OrdersBarChart />
        <TrendLineChart />
      </Grid>
      <SpendDonut />
      <OrdersTable />
    </Layout.Column>
    <Layout.Column>
      <SidePanel />
    </Layout.Column>
  </Layout>
);

DashboardPage.appShellPageProps = {
  meta: { title: "Dashboard", icon: <LayoutDashboardIcon /> },
} satisfies AppShellPageProps;

export default DashboardPage;
