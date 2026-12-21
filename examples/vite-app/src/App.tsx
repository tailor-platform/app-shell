import {
  AppShell,
  GlobalHeaderLayout,
  SidebarItem,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSection,
  SidebarSeparator,
  type SearchSource,
} from "@tailor-platform/app-shell";
import { BellIcon } from "lucide-react";
import { searchOrders, searchRecentOrders } from "./fake-search";
import { labels } from "./i18n-labels";
import { headerActions, PanelsBody } from "./panels-body";
import { AssistantProvider } from "./assistant-context";

// Demonstrates multiple search sources in the command palette
const searchSources: SearchSource[] = [
  {
    prefix: "ORD",
    title: "Orders",
    search: searchOrders,
  },
  {
    prefix: "REC",
    title: "Recent Orders",
    search: searchRecentOrders,
  },
];

const AppInner = () => {
  return (
    <AppShell title="File-Based Routing Demo" searchSources={searchSources}>
      {/* GlobalHeaderLayout bundles the "global header + icon rail" mode: an
          app-wide top bar over the whole shell and a sidebar that collapses to a
          persistent icon rail (toggle at the bottom-left). */}
      <GlobalHeaderLayout
        header={<GlobalHeaderLayout.DefaultHeader actions={headerActions} />}
        body={<PanelsBody />}
        sidebar={
          <GlobalHeaderLayout.DefaultSidebar>
            {/* A custom sidebar action, composed from the low-level primitives
                so it collapses to an icon (with tooltip) in icon-rail mode,
                exactly like the built-in nav items. */}
            <SidebarMenuItem>
              <SidebarMenuButton
                render={<button type="button" />}
                tooltip="Notifications"
                onClick={() => alert("Notifications")}
              >
                <BellIcon className="size-4" />
                <span>Notifications</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarItem to="/" />
            <SidebarSeparator />
            <SidebarSection title={labels.t("navMain")}>
              <SidebarItem to="/dashboard" activeMatch="exact" />
              <SidebarItem to="/dashboard/orders" />
              <SidebarItem to="/dashboard/products" />
              <SidebarItem to="/settings" />
              <SidebarItem to="/dashboard/panels" />
            </SidebarSection>
            <SidebarSeparator />
            <SidebarSection title="Showcase">
              <SidebarItem to="/showcase/data-card" />
            </SidebarSection>
          </GlobalHeaderLayout.DefaultSidebar>
        }
      />
    </AppShell>
  );
};

const App = () => (
  <AssistantProvider>
    <AppInner />
  </AssistantProvider>
);

export default App;
