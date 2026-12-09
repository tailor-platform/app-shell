import {
  Button,
  CellEditError,
  DataTable,
  Layout,
  Link,
  Text,
  Toolbar,
  useDataTable,
  useNavigate,
  useURLCollectionVariables,
  type AppShellPageProps,
  type Column,
} from "@tailor-platform/app-shell";
import { Package } from "lucide-react";
import { labels, useT } from "../../../i18n-labels";
import { useOrders } from "../../../mocks/order-store";
import {
  isValidReorderPoint,
  productCategoryIds,
  productMetadata,
  products,
  queryProducts,
  type ProductRow,
} from "../../../mocks/purchasing";
import { useMockQuery } from "../../../mocks/use-mock-query";
import { paths } from "../../../routes.generated";

const ProductsPage = () => {
  const t = useT();
  const navigate = useNavigate();
  const { orders, reorderPoints, setReorderPoint } = useOrders();
  const { variables, control } = useURLCollectionVariables({
    params: { pageSize: 5 },
    tableMetadata: productMetadata,
  });
  const { loading, error, retry } = useMockQuery(variables);
  const columns: Column<ProductRow>[] = [
    {
      id: "id",
      label: t("sku"),
      type: "text",
      pin: "left",
      width: 120,
      accessor: (row) => (row.children ? null : row.id),
      sort: { type: "string", field: "id" },
      filter: {
        type: "enum",
        field: "id",
        options: Object.keys(products).map((sku) => ({ value: sku, label: sku })),
      },
    },
    {
      id: "name",
      label: t("item"),
      accessor: (row) => (row.children ? null : row.name),
      sort: { type: "string", field: "name" },
      filter: { type: "string", field: "name", operators: ["contains"] },
      render: ({ id, name, children }) =>
        children ? (
          "—"
        ) : (
          <Link
            className="font-medium text-primary underline-offset-4 hover:underline"
            aria-label={t("productOrders", { product: name })}
            to={{
              pathname: paths.for("/dashboard/orders"),
              search: new URLSearchParams({ "f.productId:eq": id }).toString(),
            }}
          >
            {name}
          </Link>
        ),
    },
    {
      id: "receivedUnits",
      label: t("receivedUnits"),
      type: "number",
      sort: { type: "number", field: "receivedUnits" },
    },
    {
      id: "reorderPoint",
      label: t("reorderPoint"),
      type: "number",
      sort: { type: "number", field: "reorderPoint" },
      edit: {
        canEdit: (row) => !row.children,
        onValueCommitted: (row, value) => {
          if (row.children) return;
          if (!isValidReorderPoint(value)) {
            throw new CellEditError(t("invalidReorderPoint"));
          }
          setReorderPoint(row.id, value);
        },
      },
    },
  ];
  const table = useDataTable({
    columns,
    tableId: "product-catalogue",
    data: queryProducts(orders, variables, reorderPoints),
    control,
    loading,
    error,
    subRows: {
      defaultExpandedIds: productCategoryIds,
      getSubRows: (row) => row.children,
      hierarchyColumn: {
        label: t("productCategory"),
        width: 180,
        accessor: (row) => row.name,
        render: (row) => (row.children ? row.name : null),
      },
    },
    rowSelection: {
      selectionStrategy: "leaves",
      actions: [
        {
          id: "related-orders",
          label: t("viewOrders"),
          onClick: (ids) =>
            navigate({
              pathname: paths.for("/dashboard/orders"),
              search: new URLSearchParams({ "f.productId:in": JSON.stringify(ids) }).toString(),
            }),
        },
      ],
    },
  });

  return (
    <Layout fill>
      <Layout.Header title={t("productsTitle")} />
      <Layout.Column className="gap-4">
        <Text.p className="text-muted-foreground">{t("productSummary")}</Text.p>
        <DataTable.Root value={table}>
          <Toolbar.Root>
            <Toolbar.Row justify="between" aria-label={t("productListControls")}>
              <Toolbar.Group>
                <DataTable.Filters />
              </Toolbar.Group>
              <Toolbar.Group className="ml-auto">
                <DataTable.SortSettings />
                <DataTable.ColumnSettings />
              </Toolbar.Group>
            </Toolbar.Row>
          </Toolbar.Root>
          <DataTable.Table
            emptyContent={
              <div className="space-y-2">
                <Text.p>{t("noProducts")}</Text.p>
                {control.filters.length > 0 && (
                  <Button variant="outline" onClick={control.clearFilters}>
                    {t("clearFilters")}
                  </Button>
                )}
              </div>
            }
            errorContent={
              <div className="space-y-2">
                <Text.p className="text-danger-text">{t("productLoadError")}</Text.p>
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
      </Layout.Column>
    </Layout>
  );
};

ProductsPage.appShellPageProps = {
  meta: { title: labels.t("productsTitle"), icon: <Package /> },
} satisfies AppShellPageProps;

export default ProductsPage;
