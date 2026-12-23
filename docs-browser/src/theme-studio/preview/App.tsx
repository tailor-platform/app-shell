import {
  AppShell,
  GlobalHeaderLayout,
  SidebarLayout,
  SidebarMenuButton,
  SidebarMenuItem,
  defineModule,
  useOverrideBreadcrumb,
  useTheme,
} from "@tailor-platform/app-shell";
import { AppShellTestingProvider } from "@tailor-platform/app-shell/testing";
import {
  ComponentIcon,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  ReceiptText,
  SwatchBook,
} from "lucide-react";
import { createContext, useContext, useEffect } from "react";
import { SCENES, type Scene } from "../paths.ts";
import type { PreviewState } from "./bridge.ts";
import BrandPage from "./pages/brand/page.tsx";
import ComponentsPage from "./pages/components/page.tsx";
import DashboardPage from "./pages/dashboard/page.tsx";
import DataDisplayPage from "./pages/data-display/page.tsx";
import OrderDetailPage from "./pages/orders/detail.tsx";
import OrdersPage from "./pages/orders/page.tsx";

const PAGES = {
  components: { Page: ComponentsPage, Icon: ComponentIcon },
  "data-display": { Page: DataDisplayPage, Icon: LayoutGrid },
  dashboard: { Page: DashboardPage, Icon: LayoutDashboard },
  orders: { Page: OrdersPage, Icon: ReceiptText },
  "orders/PO-1042": { Page: OrderDetailPage, Icon: FileText },
  brand: { Page: BrandPage, Icon: SwatchBook },
} satisfies Record<Scene, { Page: React.ComponentType; Icon: typeof ComponentIcon }>;

type View = Omit<PreviewState, "css">;
const ViewContext = createContext<View>({
  scene: SCENES[0].id,
  layout: "sidebar",
  mode: "light",
  proposed: false,
});

function Content() {
  const { scene } = useContext(ViewContext);
  const { Page } = PAGES[scene];
  return <Page />;
}

function Chrome() {
  const { scene, layout, mode, proposed } = useContext(ViewContext);
  const { theme, setTheme } = useTheme();
  useEffect(() => {
    if (mode !== theme) setTheme(mode);
  }, [mode, theme, setTheme]);
  useOverrideBreadcrumb(SCENES.find(({ id }) => id === scene)?.label);

  const items = SCENES.filter(({ id }) => proposed || id !== "brand").map(({ id, label }) => {
    const { Icon } = PAGES[id];
    return (
      <SidebarMenuItem key={id}>
        <SidebarMenuButton
          render={<span />}
          isActive={id === scene}
          aria-current={id === scene ? "page" : undefined}
          tooltip={label}
        >
          <Icon aria-hidden />
          <span>{label}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  });

  return layout === "header" ? (
    <GlobalHeaderLayout
      header={<GlobalHeaderLayout.DefaultHeader actions={[]} />}
      sidebar={
        <GlobalHeaderLayout.DefaultSidebar hideSearch>{items}</GlobalHeaderLayout.DefaultSidebar>
      }
    />
  ) : (
    <SidebarLayout
      header={<SidebarLayout.DefaultHeader actions={[]} />}
      sidebar={<SidebarLayout.DefaultSidebar hideSearch>{items}</SidebarLayout.DefaultSidebar>}
    />
  );
}

const route = defineModule({
  path: "",
  meta: { title: "Showcase" },
  component: Content,
  resources: [],
});
const modules = [{ ...route, meta: { ...route.meta, menuItemClickable: false } }];
// A single in-memory entry supplies AppShell's router context without navigating the frame.
// Keep the shell stable so changing the theme doesn't rebuild the router or remount the scene.
const shell = (
  <AppShellTestingProvider initialEntries={["/"]}>
    <AppShell title="Acme Trading" modules={modules}>
      <Chrome />
    </AppShell>
  </AppShellTestingProvider>
);

export function Preview(view: View) {
  return <ViewContext.Provider value={view}>{shell}</ViewContext.Provider>;
}
