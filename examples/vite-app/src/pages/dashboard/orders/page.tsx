import {
  Badge,
  Button,
  DataTable,
  Dialog,
  Layout,
  Link,
  Table,
  Tabs,
  Text,
  Toolbar,
  aggregations,
  useDataTable,
  useNavigate,
  useResolvedLocale,
  useToast,
  useURLCollectionVariables,
  type AppShellPageProps,
  type BadgeVariant,
  type Column,
} from "@tailor-platform/app-shell";
import { ArrowRight, ClipboardCheck, ReceiptText } from "lucide-react";
import { useState } from "react";
import { labels, useT } from "../../../i18n-labels";
import { useOrders } from "../../../mocks/order-store";
import {
  canUpdateOrderOn,
  deliveryStatus,
  orderMetadata,
  orderStatuses,
  products,
  queryOrders,
  suppliers,
  warehouses,
  type Order,
  type OrderRow,
  type OrderStatus,
} from "../../../mocks/purchasing";
import { useMockQuery } from "../../../mocks/use-mock-query";
import { paths } from "../../../routes.generated";

const statusVariants: Record<OrderStatus, BadgeVariant> = {
  pending: "outline-warning",
  awaiting: "outline-info",
  partial: "info",
  overdue: "outline-error",
  received: "success",
};

const OrdersPage = () => {
  const t = useT();
  const { locale } = useResolvedLocale();
  const navigate = useNavigate();
  const toast = useToast();
  const { orders, demoDate, dispatchMany } = useOrders();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [approval, setApproval] = useState<{ ids: string[]; bulk: boolean } | null>(null);
  const { variables, control } = useURLCollectionVariables({
    params: { pageSize: 5 },
    tableMetadata: orderMetadata,
  });
  const { loading, error, retry } = useMockQuery(variables);
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const formatDate = (date: string) => dateFormat.format(new Date(date));
  const canApprove = (order: Order) => !order.approvedOn && canUpdateOrderOn(order, demoDate);
  const approvableIds = orders
    .filter((order) => approval?.ids.includes(order.id) && canApprove(order))
    .map((order) => order.id);
  const confirmApproval = () => {
    if (!approval || approvableIds.length === 0) return;
    dispatchMany(approvableIds, { type: "approve" });
    setSelectedIds((ids) => ids.filter((id) => !approvableIds.includes(id)));
    toast.success(
      approval.bulk
        ? t("approvedSelectedOrdersToast", {
            approved: approvableIds.length,
            skipped: approval.ids.length - approvableIds.length,
          })
        : t("approvedToast", { id: approvableIds[0] }),
    );
    setApproval(null);
  };
  const statusFilter = control.filters.find((filter) => filter.field === "status");
  const singleStatus =
    statusFilter?.operator === "eq"
      ? statusFilter.value
      : statusFilter?.operator === "in" &&
          Array.isArray(statusFilter.value) &&
          statusFilter.value.length === 1
        ? statusFilter.value[0]
        : null;
  const activePreset = statusFilter
    ? (orderStatuses.find((status) => status === singleStatus) ?? null)
    : "all";
  const columns: Column<OrderRow>[] = [
    {
      id: "id",
      label: t("order"),
      footer: t("pageTotals"),
      width: 140,
      pin: "left",
      render: (row) => (
        <Link
          className="font-medium text-primary underline-offset-4 hover:underline"
          to={paths.for("/dashboard/orders/:id", { id: row.id })}
        >
          {row.id}
        </Link>
      ),
    },
    {
      id: "productId",
      label: t("item"),
      render: (row) => products[row.productId],
      filter: {
        type: "enum",
        field: "productId",
        options: Object.entries(products).map(([value, label]) => ({ value, label })),
      },
    },
    {
      id: "supplier",
      label: t("supplier"),
      type: "text",
      sort: { type: "string", field: "supplier" },
      filter: {
        type: "enum",
        field: "supplier",
        options: suppliers.map((value) => ({ value, label: value })),
      },
    },
    {
      id: "warehouse",
      label: t("warehouse"),
      type: "text",
      sort: { type: "string", field: "warehouse" },
      filter: {
        type: "enum",
        field: "warehouse",
        options: warehouses.map((value) => ({ value, label: value })),
      },
    },
    {
      id: "status",
      label: t("status"),
      filter: {
        type: "enum",
        field: "status",
        options: orderStatuses.map((value) => ({ value, label: t(value) })),
      },
      render: (row) => <Badge variant={statusVariants[row.status]}>{t(row.status)}</Badge>,
    },
    {
      id: "ordered",
      label: t("ordered"),
      type: "number",
      filter: { type: "number", field: "ordered" },
      footer: aggregations.sum((row) => row.ordered),
    },
    {
      id: "receivedUnits",
      label: t("receivedUnits"),
      type: "number",
      filter: { type: "number", field: "receivedUnits" },
      footer: aggregations.sum((row) => row.receivedUnits),
    },
    {
      id: "placedOn",
      label: t("placedOn"),
      type: "date",
      sort: { type: "date", field: "placedOn" },
      filter: { type: "date", field: "placedOn" },
    },
  ];
  const table = useDataTable({
    columns,
    tableId: "purchase-orders",
    data: queryOrders(orders, variables, demoDate),
    control,
    loading,
    error,
    sort: { multiple: true },
    rowActions: [
      {
        id: "view",
        label: t("viewOrder"),
        icon: <ArrowRight />,
        onClick: (row) => navigate(paths.for("/dashboard/orders/:id", { id: row.id })),
      },
      {
        id: "approve",
        label: t("approve"),
        icon: <ClipboardCheck />,
        canApply: canApprove,
        onClick: (row) => setApproval({ ids: [row.id], bulk: false }),
      },
    ],
    rowSelection: {
      selectedIds,
      onChange: setSelectedIds,
      actions: [
        {
          id: "approve",
          label: t("approveSelectedOrders"),
          icon: <ClipboardCheck />,
          onClick: (ids) => setApproval({ ids, bulk: true }),
        },
      ],
    },
    rowExpansion: {
      getLabel: (row) => row.id,
      canExpand: (row) => row.deliveries.length > 0,
      render: (row) => (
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
            {row.deliveries.map((delivery) => (
              <Table.Row key={delivery.date}>
                <Table.Cell>{formatDate(delivery.date)}</Table.Cell>
                <Table.Cell align="right">{delivery.quantity}</Table.Cell>
                <Table.Cell>
                  {t(row.approvedOn ? deliveryStatus(delivery, demoDate) : "pending")}
                </Table.Cell>
                <Table.Cell>
                  {delivery.receivedOn ? formatDate(delivery.receivedOn) : "—"}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      ),
    },
  });

  return (
    <Layout fill>
      <Layout.Header title={t("ordersTitle")} />
      <Layout.Column>
        <DataTable.Root value={table}>
          <Toolbar.Root>
            <Toolbar.Row justify="between" aria-label={t("orderListControls")}>
              <Toolbar.Group>
                <DataTable.Filters slot="add" />
                <Tabs.Root
                  variant="capsule"
                  size="sm"
                  value={activePreset}
                  onValueChange={(status) =>
                    status === "all"
                      ? control.removeFilter("status")
                      : control.addFilter("status", "in", [status])
                  }
                >
                  <Tabs.List aria-label={t("orderStatusPresets")}>
                    <Tabs.Tab value="all">{t("allStatuses")}</Tabs.Tab>
                    {orderStatuses.map((status) => (
                      <Tabs.Tab key={status} value={status}>
                        {t(status)}
                      </Tabs.Tab>
                    ))}
                  </Tabs.List>
                </Tabs.Root>
              </Toolbar.Group>
              <Toolbar.Group className="ml-auto">
                <DataTable.SortSettings />
                <DataTable.ColumnSettings />
              </Toolbar.Group>
            </Toolbar.Row>
            <Toolbar.Row aria-label={t("activeFilters")} className="empty:hidden">
              <DataTable.Filters slot="chips" />
            </Toolbar.Row>
          </Toolbar.Root>
          <DataTable.Table
            emptyContent={
              <div className="space-y-2">
                <Text.p>{t("noOrders")}</Text.p>
                {control.filters.length > 0 && (
                  <Button variant="outline" onClick={control.clearFilters}>
                    {t("clearFilters")}
                  </Button>
                )}
              </div>
            }
            errorContent={
              <div className="space-y-2">
                <Text.p role="alert">{t("ordersLoadError")}</Text.p>
                <Button variant="outline" onClick={retry}>
                  {t("retry")}
                </Button>
              </div>
            }
          />
          <DataTable.Footer>
            <DataTable.Pagination pageSizeOptions={[5, 10, 20]} />
          </DataTable.Footer>
        </DataTable.Root>
        <Dialog.Root
          open={approval !== null}
          onOpenChange={(open) => {
            if (!open) setApproval(null);
          }}
        >
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>
                {approval?.bulk
                  ? t("approveSelectedOrdersPrompt")
                  : t("approvePrompt", { id: approval?.ids[0] ?? "" })}
              </Dialog.Title>
              <Dialog.Description>
                {approval?.bulk
                  ? t("approveSelectedOrdersDescription", {
                      eligible: approvableIds.length,
                      selected: approval.ids.length,
                    })
                  : t("approveDescription")}
              </Dialog.Description>
            </Dialog.Header>
            <Dialog.Footer>
              <Dialog.Close render={<Button variant="outline" />}>{t("cancel")}</Dialog.Close>
              <Button disabled={approvableIds.length === 0} onClick={confirmApproval}>
                {t(approval?.bulk ? "approveSelectedOrders" : "approve")}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Root>
      </Layout.Column>
    </Layout>
  );
};

OrdersPage.appShellPageProps = {
  meta: { title: labels.t("ordersTitle"), icon: <ReceiptText /> },
} satisfies AppShellPageProps;

export default OrdersPage;
