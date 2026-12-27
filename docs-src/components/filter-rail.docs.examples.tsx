import {
  Button,
  DataTable,
  FilterRail,
  Text,
  useCollectionVariables,
  useDataTable,
  useFilterRailLayout,
  useLocation,
  useURLCollectionVariables,
  type FilterRailSection,
} from "@tailor-platform/app-shell";

export function BasicUsage() {
  type Product = { id: string; name: string; category: string; status: string };
  const { variables, control } = useCollectionVariables({});
  const sections: FilterRailSection<keyof Product & string>[] = [
    {
      id: "category",
      label: "Category",
      control: "checkbox",
      field: "category",
      truncate: 2,
      options: ["Packaging", "Storage", "Office"].map((value) => ({ value, label: value })),
    },
    {
      id: "status",
      label: "Status",
      control: "radio",
      field: "status",
      options: ["Draft", "Published"].map((value) => ({ value, label: value })),
    },
  ];
  const products: Product[] = [
    { id: "1", name: "Small carton", category: "Packaging", status: "Published" },
    { id: "2", name: "Storage box", category: "Storage", status: "Draft" },
    { id: "3", name: "Desk organizer", category: "Office", status: "Published" },
  ];
  const rows = products.filter((row) =>
    control.filters.every((filter) => {
      if (filter.field === "category")
        return Array.isArray(filter.value) && filter.value.includes(row.category);
      if (filter.field === "status") return row.status === filter.value;
      return false;
    }),
  );
  const table = useDataTable<Product>({
    columns: [
      { id: "name", label: "Product", type: "text" },
      { id: "status", label: "Status", type: "badge" },
    ],
    data: { rows },
    control,
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-4 lg:flex-row">
        <FilterRail.Root control={control} sections={sections} className="lg:w-56 lg:shrink-0">
          <FilterRail.Header title="Product filters">
            <FilterRail.ClearAll>Clear product filters</FilterRail.ClearAll>
          </FilterRail.Header>
          <FilterRail.Sections />
        </FilterRail.Root>
        <div className="min-w-0 flex-1">
          <DataTable.Root value={table}>
            <DataTable.Table />
          </DataTable.Root>
        </div>
      </div>
      <Text.p role="status">Matching products: {rows.length}</Text.p>
      <pre className="overflow-x-auto text-sm">
        {JSON.stringify(variables.query ?? {}, null, 2)}
      </pre>
    </div>
  );
}

export function SectionControls() {
  const { variables, control } = useCollectionVariables({});
  const sections: FilterRailSection[] = [
    {
      id: "name",
      label: "Product name",
      control: "text",
      field: "name",
      operator: "contains",
      placeholder: "Search product names...",
    },
    {
      id: "available",
      label: "Availability",
      control: "boolean",
      field: "available",
      trueLabel: "In stock",
      falseLabel: "Out of stock",
    },
    {
      id: "price",
      label: "Price",
      control: "numberRange",
      field: "price",
      min: 0,
      step: 1,
      unit: "USD",
    },
    {
      id: "delivery",
      label: "Deliver on or after",
      control: "date",
      field: "delivery",
      operator: "gte",
    },
    {
      id: "ordered",
      label: "Order period",
      control: "dateRange",
      field: "ordered",
      presets: [{ label: "April 2026", from: "2026-04-01", to: "2026-04-30" }],
    },
    {
      id: "stock",
      label: "Custom stock filter",
      control: "custom",
      fields: ["stock"],
      render: ({ getFilter, setFilter }) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-pressed={getFilter("stock") !== undefined}
          onClick={() =>
            setFilter(
              "stock",
              getFilter("stock") ? null : { operator: "between", value: { min: 1, max: 20 } },
            )
          }
        >
          Low stock: 1–20
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <Text.p>
        This playground shows generated query values; it does not fetch or filter records.
      </Text.p>
      <FilterRail.Root control={control} sections={sections} className="max-h-[36rem] max-w-sm">
        <FilterRail.Header title="Section controls">
          <FilterRail.ClearAll>Clear control filters</FilterRail.ClearAll>
        </FilterRail.Header>
        <FilterRail.Sections />
      </FilterRail.Root>
      <pre role="status" className="overflow-x-auto text-sm">
        {JSON.stringify(variables.query ?? {}, null, 2)}
      </pre>
    </div>
  );
}

export function TableWithUrlFilters() {
  const products = [
    { id: "1", name: "Small carton", tags: ["Paper", "Recycled"], stock: 14 },
    { id: "2", name: "Storage box", tags: ["Plastic", "Stackable"], stock: 50 },
    { id: "3", name: "Shipping tube", tags: ["Paper", "Recycled"], stock: 90 },
    { id: "4", name: "Desk organizer", tags: ["Wood", "Office"], stock: 12 },
    { id: "5", name: "Parts tray", tags: ["Plastic", "Stackable"], stock: 120 },
    { id: "6", name: "Display stand", tags: ["Wood", "Office"], stock: 160 },
  ];
  const { search } = useLocation();
  const { variables, control } = useURLCollectionVariables({ params: { pageSize: 2 } });
  const sections: FilterRailSection[] = [
    {
      id: "tags",
      label: "Tags",
      control: "checkbox",
      field: "tags",
      options: [...new Set(products.flatMap((product) => product.tags))]
        .sort()
        .map((value) => ({ value, label: value })),
    },
    {
      id: "stock",
      label: "Stock level",
      control: "custom",
      fields: ["stock"],
      render: ({ getFilter, setFilter }) => {
        const current = getFilter("stock")?.value as
          | { min: number | string; max: number | string }
          | undefined;
        return (
          <div className="flex flex-wrap gap-1">
            {[
              { min: 1, max: 20 },
              { min: 21, max: 100 },
              { min: 101, max: 200 },
            ].map(({ min, max }) => {
              const active = Number(current?.min) === min && Number(current?.max) === max;
              return (
                <Button
                  key={min}
                  variant={active ? "default" : "outline"}
                  size="sm"
                  aria-pressed={active}
                  onClick={() =>
                    setFilter("stock", active ? null : { operator: "between", value: { min, max } })
                  }
                >
                  {min}–{max}
                </Button>
              );
            })}
          </div>
        );
      },
    },
  ];

  // This in-memory data source stands in for a query that applies filters before slicing a page.
  const query = variables.query;
  const tags = query?.tags?.in;
  const range = query?.stock?.between as { min: number | string; max: number | string } | undefined;
  const matching = products.filter(
    (row) =>
      (!Array.isArray(tags) || row.tags.some((tag) => tags.includes(tag))) &&
      (!range || (row.stock >= Number(range.min) && row.stock <= Number(range.max))),
  );
  const ordered = variables.order?.[0]?.direction;
  if (ordered) matching.sort((a, b) => (ordered === "Asc" ? a.stock - b.stock : b.stock - a.stock));
  const { first, after, last, before } = variables.pagination;
  const endBefore = before == null ? matching.length : Number(before);
  const start =
    last !== undefined ? Math.max(0, endBefore - last) : after == null ? 0 : Number(after) + 1;
  const rows = matching.slice(start, last !== undefined ? endBefore : start + (first ?? 2));
  const table = useDataTable({
    columns: [
      { id: "name", label: "Product", type: "text" },
      { id: "tags", label: "Tags", type: "badge" },
      { id: "stock", label: "Stock", type: "number", sort: { field: "stock", type: "number" } },
    ],
    control,
    data: {
      rows,
      total: matching.length,
      pageInfo: {
        startCursor: rows.length ? String(start) : null,
        endCursor: rows.length ? String(start + rows.length - 1) : null,
        hasPreviousPage: start > 0,
        hasNextPage: start + rows.length < matching.length,
      },
    },
  });

  return (
    <FilterRail.Provider control={control} sections={sections}>
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row">
          <FilterRail.Root className="lg:w-40 lg:shrink-0">
            <FilterRail.Header title="Refine">
              <FilterRail.ClearAll />
            </FilterRail.Header>
            <FilterRail.Sections />
          </FilterRail.Root>
          <div className="min-w-0 flex-1">
            <DataTable.Root value={table}>
              <DataTable.Toolbar columnSettings>
                <FilterRail.Trigger />
              </DataTable.Toolbar>
              <DataTable.Table />
              <DataTable.Footer>
                <DataTable.Pagination pageSizeOptions={[2, 6]} />
              </DataTable.Footer>
            </DataTable.Root>
          </div>
        </div>
        <Text.p role="status">Matching products: {matching.length}</Text.p>
        <Text.p className="break-all">URL query: {search || "(none)"}</Text.p>
      </div>
    </FilterRail.Provider>
  );
}

export function LayoutAndResponsive() {
  const { variables, control } = useCollectionVariables({});
  const layout = useFilterRailLayout("docs:filter-rail:layout-example");
  const sections: FilterRailSection[] = [
    {
      id: "category",
      label: "Category",
      control: "checkbox",
      field: "category",
      options: ["Storage", "Office", "Packaging"].map((value) => ({ value, label: value })),
    },
    {
      id: "status",
      label: "Status",
      control: "radio",
      field: "status",
      options: ["Draft", "Published"].map((value) => ({ value, label: value })),
    },
    {
      id: "available",
      label: "Availability",
      control: "boolean",
      field: "available",
      defaultCollapsed: true,
    },
  ];

  return (
    <FilterRail.Provider control={control} sections={sections} layout={layout}>
      <div className="space-y-3">
        <Text.p>
          Use settings to hide, reorder, or sort sections. Narrow the browser below 1024px to open
          the same rail in a sheet.
        </Text.p>
        <FilterRail.Trigger>Open demo filters</FilterRail.Trigger>
        <FilterRail.Root className="max-w-sm">
          <FilterRail.Header title="Configurable filters">
            <FilterRail.ClearAll>Clear layout filters</FilterRail.ClearAll>
            <FilterRail.Settings />
          </FilterRail.Header>
          <FilterRail.Sections />
        </FilterRail.Root>
        <pre role="status" className="overflow-x-auto text-sm">
          {JSON.stringify({ layout: layout.value, query: variables.query ?? {} }, null, 2)}
        </pre>
      </div>
    </FilterRail.Provider>
  );
}
