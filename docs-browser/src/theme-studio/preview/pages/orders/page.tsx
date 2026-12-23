import { useMemo, useState } from "react";
import {
  Button,
  DataTable,
  Dialog,
  Grid,
  Input,
  Layout,
  MetricCard,
  Tabs,
  Toolbar,
  useDataTable,
  useNavigate,
  useToast,
  useURLCollectionVariables,
  type AppShellPageProps,
  type CollectionControl,
  type RowAction,
  type SelectionAction,
  type SelectionActionHelpers,
} from "@tailor-platform/app-shell";
import { Check, Copy, Download, Plus, ReceiptText, XCircle } from "lucide-react";
import { orderColumns } from "./list-columns";
import { selectOrders } from "./list-query";
import type { Order } from "./data";

const PRESETS = ["All", "Pending approval", "In transit", "Delayed", "Received"];

// Preset views are ordinary status filters, so they show as a chip and live in the URL.
const StatusPresets = ({ control }: { control: CollectionControl }) => {
  const statusFilter = control.filters.find((f) => f.field === "status");
  const active =
    Array.isArray(statusFilter?.value) && statusFilter.value.length === 1
      ? String(statusFilter.value[0])
      : statusFilter
        ? null
        : "All";
  return (
    <Tabs.Root
      variant="capsule"
      size="sm"
      value={active}
      onValueChange={(key) =>
        key === "All" ? control.removeFilter("status") : control.addFilter("status", "in", [key])
      }
    >
      <Tabs.List aria-label="Order status">
        {PRESETS.map((p) => (
          <Tabs.Tab key={p} value={p}>
            {p}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs.Root>
  );
};

type PendingCancel = { ids: string[]; run: SelectionActionHelpers["run"] };

const OrdersPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [pendingCancel, setPendingCancel] = useState<PendingCancel | null>(null);

  const { variables, control } = useURLCollectionVariables({
    params: { pageSize: 10, initialSort: [{ field: "orderDate", direction: "Desc" }] },
  });
  const data = useMemo(
    () => selectOrders(variables, search, removedIds),
    [variables, search, removedIds],
  );

  const rowActions: RowAction<Order>[] = [
    { id: "view", label: "View details", onClick: (row) => navigate(`/orders/${row.id}`) },
    {
      id: "duplicate",
      label: "Duplicate",
      icon: <Copy />,
      onClick: (row) => toast.success(`Copied ${row.id} to a new draft`),
    },
    {
      id: "cancel",
      label: "Cancel order",
      icon: <XCircle />,
      variant: "destructive",
      canApply: (row) => row.status !== "Received" && row.status !== "Cancelled",
      onClick: (row) => setPendingCancel({ ids: [row.id], run: (p) => p }),
    },
  ];

  const actions: SelectionAction[] = [
    {
      id: "approve",
      label: "Approve",
      icon: <Check />,
      onClick: (ids) => {
        toast.success(`Approved ${ids.length} orders`);
      },
    },
    {
      id: "export",
      label: "Export",
      icon: <Download />,
      onClick: (ids) => {
        toast.info(`Exported ${ids.length} orders to CSV`);
      },
    },
    {
      id: "cancel",
      label: "Cancel orders",
      icon: <XCircle />,
      variant: "destructive",
      onClick: (ids, { run }) => setPendingCancel({ ids: [...ids], run }),
    },
  ];

  const table = useDataTable({
    columns: orderColumns,
    data,
    loading: false,
    control,
    // No tableId: with one, AppShell saves the column settings to localStorage, which the preview
    // shares with the docs. A preview should not leave anything behind.
    onClickRow: (row) => navigate(`/orders/${row.id}`),
    rowActions,
    rowSelection: { selectedIds, onChange: setSelectedIds, actions },
  });

  const confirmCancel = async () => {
    if (!pendingCancel) return;
    const { ids, run } = pendingCancel;
    setPendingCancel(null);
    await run(Promise.resolve(ids));
    setRemovedIds((current) => [...current, ...ids]);
    setSelectedIds((current) => current.filter((id) => !ids.includes(id)));
    toast.error(`Cancelled ${ids.length} of ${ids.length} orders`);
  };

  return (
    <>
      <Layout>
        <Layout.Header
          title="Purchase orders"
          actions={[
            <Button key="new" onClick={() => toast.success("New order form would open here")}>
              <Plus />
              New order
            </Button>,
          ]}
        />
        <Layout.Column>
          <Grid columns={{ initial: 1, md: 2, xl: 4 }} gap={4}>
            <MetricCard
              title="Open orders"
              value="14"
              icon={<ReceiptText aria-hidden />}
              trend={{ direction: "up", value: "+3" }}
              description="vs last week"
            />
            <MetricCard
              title="Awaiting approval"
              value="2"
              trend={{ direction: "neutral", value: "0" }}
              description="oldest: 2 days"
            />
            <MetricCard
              title="Spend this month"
              value="$118,430"
              trend={{ direction: "up", value: "+8.2%" }}
              description="vs October"
            />
            <MetricCard
              title="Late deliveries"
              value="3"
              trend={{ direction: "down", value: "-1" }}
              description="past expected date"
            />
          </Grid>

          <DataTable.Root value={table}>
            <Toolbar.Root>
              <Toolbar.Row justify="between" aria-label="Purchase order controls">
                <Toolbar.Group>
                  <div className="w-56">
                    <Input
                      aria-label="Search orders"
                      placeholder="Search order or supplier"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        control.resetPage();
                      }}
                    />
                  </div>
                  <DataTable.Filters slot="add" addIconOnly />
                  <StatusPresets control={control} />
                </Toolbar.Group>
                <Toolbar.Group>
                  <Button
                    variant="outline"
                    onClick={() => toast.info("Exported all matching orders")}
                  >
                    <Download />
                    Export
                  </Button>
                  <DataTable.ColumnSettings />
                </Toolbar.Group>
              </Toolbar.Row>
              <Toolbar.Row aria-label="Active filters">
                <Toolbar.Group>
                  <DataTable.Filters slot="chips" />
                </Toolbar.Group>
              </Toolbar.Row>
            </Toolbar.Root>
            <DataTable.Table />
            <DataTable.Footer>
              <DataTable.Pagination pageSizeOptions={[10, 25]} />
            </DataTable.Footer>
          </DataTable.Root>
        </Layout.Column>
      </Layout>

      <Dialog.Root
        open={pendingCancel !== null}
        onOpenChange={(open) => !open && setPendingCancel(null)}
      >
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Cancel {pendingCancel?.ids.length} purchase orders?</Dialog.Title>
            <Dialog.Description>
              Suppliers will no longer fulfil these orders. Cancelled orders cannot be reopened.
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Footer>
            <Dialog.Close render={<Button variant="outline" />}>Keep orders</Dialog.Close>
            <Button variant="destructive" onClick={() => void confirmCancel()}>
              Cancel orders
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
};

OrdersPage.appShellPageProps = {
  meta: { title: "Orders", icon: <ReceiptText /> },
} satisfies AppShellPageProps;

export default OrdersPage;
