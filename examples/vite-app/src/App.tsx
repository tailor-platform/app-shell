import {
  AppShell,
  AppearanceSwitcher,
  DatePicker,
  GlobalHeaderLayout,
  SidebarItem,
  SidebarSection,
  Text,
  parseDate,
  useLocation,
  useNavigate,
  type SearchSource,
} from "@tailor-platform/app-shell";
import { useMemo } from "react";
import { labels, useT } from "./i18n-labels";
import { OrderProvider, useOrders } from "./mocks/order-store";
import { products, searchOrders } from "./mocks/purchasing";
import { paths } from "./routes.generated";

function DemoDatePicker() {
  const t = useT();
  const { demoDate, setDemoDate } = useOrders();
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();

  return (
    <div className="flex items-center gap-2">
      <Text.span variant="label-sm" className="hidden sm:inline">
        {t("demoDate")}
      </Text.span>
      <DatePicker
        aria-label={t("demoDate")}
        className="w-36"
        value={parseDate(demoDate)}
        firstDayOfWeek="mon"
        isRequired
        onChange={(value) => {
          if (!value) return;
          const date = value.toString();
          if (demoDate === date) return;
          setDemoDate(date);
          const params = new URLSearchParams(search);
          if (pathname === paths.for("/dashboard") && params.has("week")) {
            params.delete("week");
            navigate({ pathname, search: params.toString(), hash }, { replace: true });
          }
        }}
      />
    </div>
  );
}

const AppInner = () => {
  const { orders } = useOrders();
  const searchSources = useMemo<SearchSource[]>(
    () => [
      {
        prefix: "PO",
        title: "Purchase orders",
        search: async (query) =>
          searchOrders(orders, query).map(({ id, productId, supplier }) => ({
            key: id,
            label: id,
            description: `${supplier} · ${products[productId]}`,
            path: paths.for("/dashboard/orders/:id", { id }),
          })),
      },
    ],
    [orders],
  );
  return (
    <AppShell title="Purchasing & receiving" searchSources={searchSources} timeZone="UTC">
      {/* GlobalHeaderLayout bundles the "global header + icon rail" mode: an
          app-wide top bar over the whole shell and a sidebar that collapses to a
          persistent icon rail (toggle at the bottom-left). */}
      <GlobalHeaderLayout
        header={
          <GlobalHeaderLayout.DefaultHeader
            actions={[<DemoDatePicker key="date" />, <AppearanceSwitcher key="appearance" />]}
          />
        }
        sidebar={
          <GlobalHeaderLayout.DefaultSidebar>
            <SidebarSection title={labels.t("navMain")}>
              <SidebarItem to="/dashboard" activeMatch="exact" />
              <SidebarItem to="/dashboard/orders" />
              <SidebarItem to="/dashboard/products" />
            </SidebarSection>
          </GlobalHeaderLayout.DefaultSidebar>
        }
      />
    </AppShell>
  );
};

const App = () => (
  <OrderProvider>
    <AppInner />
  </OrderProvider>
);

export default App;
