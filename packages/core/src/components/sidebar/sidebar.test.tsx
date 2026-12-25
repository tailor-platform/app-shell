import { act, fireEvent, render, screen, within, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, afterEach, vi } from "vitest";
import { MemoryRouter } from "react-router";
import {
  Sidebar,
  SidebarContent,
  SidebarProvider,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarTrigger,
} from "./primitives";
import { AppShellConfigContext, type RootConfiguration } from "@/contexts/appshell-context";
import { SidebarItem } from "./sidebar-item";
import { SidebarGroup } from "./sidebar-group";
import { SidebarSection } from "./sidebar-section";
import { SidebarSeparator } from "./sidebar-separator";
import { defineModule, defineResource } from "@/resource";
import { Home, Package } from "lucide-react";
import { DefaultErrorBoundary } from "@/components/internals/default-error-boundary";
import { Link } from "react-router";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const mockMobileViewport = () => {
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
    matches: query.includes("max-width"),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));

  vi.stubGlobal("innerWidth", 375);
};

/**
 * Force a desktop viewport (not the env's default tablet width) so groups render
 * their inline collapsible submenu rather than the icon-rail hover flyout.
 */
const stubDesktopViewport = () => {
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  vi.stubGlobal("innerWidth", 1280);
};

const createTestModules = () => [
  defineModule({
    path: "",
    meta: { title: "Root" },
    component: () => <div>Root</div>,
    resources: [],
  }),
  defineModule({
    path: "dashboard",
    meta: { title: "Dashboard", icon: <Home /> },
    component: () => <div>Dashboard Root</div>,
    resources: [
      defineResource({
        path: "overview",
        meta: { title: "Overview" },
        component: () => <div>Overview</div>,
      }),
    ],
  }),
  defineModule({
    path: "products",
    meta: { title: "Products", icon: <Package /> },
    component: () => <div>Products Root</div>,
    resources: [
      defineResource({
        path: "all",
        meta: { title: "All Products" },
        component: () => <div>All Products</div>,
      }),
    ],
  }),
];

const testConfig: RootConfiguration = {
  modules: createTestModules(),
  settingsResources: [],
  locale: "en",
  errorBoundary: <DefaultErrorBoundary />,
};

/**
 * Wrapper to render sidebar components with all required providers.
 */
const renderWithProviders = (
  ui: React.ReactNode,
  initialPath = "/dashboard/overview",
  locale = "en",
) => {
  stubDesktopViewport();
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AppShellConfigContext.Provider value={{ configurations: { ...testConfig, locale } }}>
        <SidebarProvider>
          <SidebarMenu data-testid="sidebar-menu">{ui}</SidebarMenu>
        </SidebarProvider>
      </AppShellConfigContext.Provider>
    </MemoryRouter>,
  );
};

/**
 * Get the sidebar menu container for scoped queries.
 */
const getSidebarMenu = () => {
  return within(screen.getByTestId("sidebar-menu"));
};

describe("SidebarItem", () => {
  it("renders with auto-resolved title from resource meta", () => {
    renderWithProviders(<SidebarItem to="/dashboard" />);

    const menu = getSidebarMenu();
    expect(menu.getByRole("link", { name: /dashboard/i })).toBeDefined();
  });

  it("resolves localized title overrides", () => {
    renderWithProviders(<SidebarItem to="/dashboard" title={localizedTitle} />, undefined, "ja");

    expect(getSidebarMenu().getByRole("link", { name: "製品" })).toBeDefined();
  });

  it("preserves empty string title overrides", () => {
    renderWithProviders(<SidebarItem to="/dashboard" title="" />);

    expect(getSidebarMenu().getByRole("link").textContent).toBe("");
  });

  it("renders with custom render function", () => {
    renderWithProviders(
      <SidebarItem
        to="/dashboard"
        render={({ title }) => <span data-testid="custom">{title} Custom</span>}
      />,
    );

    const menu = getSidebarMenu();
    expect(menu.getByTestId("custom").textContent).toContain("Dashboard Custom");
  });

  it("marks a custom-rendered active item on its link", () => {
    renderWithProviders(
      <SidebarItem to="/dashboard/overview" render={({ title }) => <span>{title}</span>} />,
      "/dashboard/overview",
    );

    expect(getSidebarMenu().getByRole("link").getAttribute("aria-current")).toBe("page");
  });

  it("renders external link with target blank", () => {
    renderWithProviders(<SidebarItem to="https://docs.example.com" external />);

    const menu = getSidebarMenu();
    const link = menu.getByRole("link");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.hasAttribute("aria-current")).toBe(false);
  });

  it("auto-detects external URLs without external prop", () => {
    renderWithProviders(<SidebarItem to="https://google.com" />);

    const menu = getSidebarMenu();
    const link = menu.getByRole("link");
    expect(link.getAttribute("target")).toBe("_blank");
  });

  it("shows active state when path matches", () => {
    renderWithProviders(<SidebarItem to="/dashboard/overview" />, "/dashboard/overview");

    const menu = getSidebarMenu();
    const link = menu.getByRole("link");
    expect(link.getAttribute("data-active")).toBe("true");
    expect(link.getAttribute("aria-current")).toBe("page");
  });

  it("applies the theme's selected background and text tokens when active, without hover", () => {
    renderWithProviders(<SidebarItem to="/dashboard/overview" />, "/dashboard/overview");

    const link = getSidebarMenu().getByRole("link");
    expect(link.getAttribute("data-active")).toBe("true");
    expect(link.className).toContain("astw:data-[active=true]:bg-sidebar-accent");
    expect(link.className).toContain("astw:data-[active=true]:text-sidebar-accent-foreground");
  });

  it("preserves the small submenu typography when active", () => {
    renderWithProviders(
      <SidebarMenuSub>
        <SidebarMenuSubItem>
          <SidebarMenuSubButton size="sm" isActive href="/dashboard">
            Small link
          </SidebarMenuSubButton>
        </SidebarMenuSubItem>
      </SidebarMenuSub>,
    );

    const link = getSidebarMenu().getByRole("link", { name: "Small link" });
    expect(link.className).toContain("astw:text-body-sm");
    expect(link.className).toContain("astw:data-[active=true]:font-semibold");
    expect(link.className).not.toContain("astw:data-[active=true]:text-label-");
  });

  it("is not active when path does not match", () => {
    renderWithProviders(<SidebarItem to="/dashboard" activeMatch="exact" />, "/dashboard/overview");

    const link = getSidebarMenu().getByRole("link");
    expect(link.getAttribute("data-active")).toBe("false");
    expect(link.hasAttribute("aria-current")).toBe(false);
  });

  it("falls back to URL-based title for unknown paths", () => {
    renderWithProviders(<SidebarItem to="/unknown/some-path" />);

    const menu = getSidebarMenu();
    expect(menu.getByRole("link", { name: /some path/i })).toBeDefined();
  });

  it("resolves title from root module meta for to='/'", () => {
    renderWithProviders(<SidebarItem to="/" />);

    const menu = getSidebarMenu();
    expect(menu.getByRole("link", { name: /root/i })).toBeDefined();
  });
});

const localizedTitle = (locale: string) => (locale === "ja" ? "製品" : "Localized Products");

describe("SidebarGroup", () => {
  it("renders group with title and children", () => {
    renderWithProviders(
      <SidebarGroup title="My Group">
        <SidebarItem to="/dashboard" />
      </SidebarGroup>,
    );

    const menu = getSidebarMenu();
    expect(menu.getByText("My Group")).toBeDefined();
    expect(menu.getByRole("link", { name: /dashboard/i })).toBeDefined();
  });

  it("renders group with icon", () => {
    renderWithProviders(
      <SidebarGroup title="Products" icon={<Package data-testid="group-icon" />}>
        <SidebarItem to="/products/all" />
      </SidebarGroup>,
    );

    const menu = getSidebarMenu();
    expect(menu.getByTestId("group-icon")).toBeDefined();
  });

  it("renders clickable group header when to prop is provided", () => {
    renderWithProviders(
      <SidebarGroup title="Products" to="/products">
        <SidebarItem to="/products/all" />
      </SidebarGroup>,
    );

    const menu = getSidebarMenu();
    // Check that the group header is a link with the correct href
    const links = menu.getAllByRole("link");
    const headerLink = links.find((l) => l.getAttribute("href") === "/products");
    expect(headerLink).toBeDefined();
  });

  it("marks the clickable group header active via data-active", () => {
    renderWithProviders(
      <SidebarGroup title="Products" to="/products">
        <SidebarItem to="/products/all" />
      </SidebarGroup>,
      "/products",
    );

    const links = getSidebarMenu().getAllByRole("link");
    const headerLink = links.find((l) => l.getAttribute("href") === "/products")!;
    const childLink = links.find((l) => l.getAttribute("href") === "/products/all")!;
    expect(headerLink.getAttribute("data-active")).toBe("true");
    expect(headerLink.getAttribute("aria-current")).toBe("page");
    expect(headerLink.className).toContain(
      "astw:data-[active=true]:text-sidebar-accent-foreground",
    );
    expect(childLink.getAttribute("data-active")).toBe("false");
    expect(childLink.hasAttribute("aria-current")).toBe(false);
  });

  it("supports localized title function", () => {
    renderWithProviders(
      <SidebarGroup title={localizedTitle}>
        <SidebarItem to="/products/all" />
      </SidebarGroup>,
    );

    const menu = getSidebarMenu();
    expect(menu.getByText("Localized Products")).toBeDefined();
  });

  it("renders nested groups", () => {
    renderWithProviders(
      <SidebarGroup title="Parent Group">
        <SidebarGroup title="Child Group">
          <SidebarItem to="/dashboard" />
        </SidebarGroup>
      </SidebarGroup>,
    );

    const menu = getSidebarMenu();
    expect(menu.getByText("Parent Group")).toBeDefined();
    expect(menu.getByText("Child Group")).toBeDefined();
    expect(menu.getByRole("link", { name: /dashboard/i })).toBeDefined();
  });

  it("collapses and expands on toggle click", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <SidebarGroup title="Collapsible Group">
        <SidebarItem to="/dashboard" />
      </SidebarGroup>,
    );

    const menu = getSidebarMenu();
    // Initially expanded (defaultOpen=true)
    expect(menu.getByRole("link", { name: /dashboard/i })).toBeDefined();

    // Click to collapse
    const toggleButton = menu.getByRole("button", { name: /toggle/i });
    await user.click(toggleButton);

    // Content should be hidden after collapse
    expect(menu.queryByRole("link", { name: /dashboard/i })).toBeNull();

    // Click to expand again
    await user.click(toggleButton);

    // Content should be visible again
    expect(menu.getByRole("link", { name: /dashboard/i })).toBeDefined();
  });

  it("respects defaultOpen=false", () => {
    renderWithProviders(
      <SidebarGroup title="Collapsed Group" defaultOpen={false}>
        <SidebarItem to="/dashboard" />
      </SidebarGroup>,
    );

    const menu = getSidebarMenu();
    // Group title should be visible
    expect(menu.getByText("Collapsed Group")).toBeDefined();
    // But children should be hidden
    expect(menu.queryByRole("link", { name: /dashboard/i })).toBeNull();
  });
});

describe("SidebarSection", () => {
  it("labels a flat list of items with a non-interactive heading", () => {
    renderWithProviders(
      <SidebarSection title="Services">
        <SidebarItem to="/dashboard" />
        <SidebarItem to="/products" />
      </SidebarSection>,
    );

    const menu = getSidebarMenu();
    const section = menu.getByRole("list", { name: "Services" });
    expect(within(section).getAllByRole("link")).toHaveLength(2);
    // The heading is neither a link nor a toggle button.
    expect(menu.queryByRole("link", { name: "Services" })).toBeNull();
    expect(menu.queryByRole("button")).toBeNull();
  });

  it("renders items at the top level rather than as a nested submenu", () => {
    renderWithProviders(
      <SidebarSection title="Services">
        <SidebarItem to="/dashboard" />
      </SidebarSection>,
    );

    const menu = screen.getByTestId("sidebar-menu");
    expect(menu.querySelector('[data-sidebar="menu-sub"]')).toBeNull();
    expect(menu.querySelector('[data-sidebar="menu-sub-button"]')).toBeNull();
    expect(menu.querySelector('[data-sidebar="menu-button"]')).not.toBeNull();
  });

  it("supports localized title function", () => {
    renderWithProviders(
      <SidebarSection title={localizedTitle}>
        <SidebarItem to="/dashboard" />
      </SidebarSection>,
      undefined,
      "ja",
    );

    expect(getSidebarMenu().getByRole("list", { name: "製品" })).toBeDefined();
  });

  it("composes with SidebarSeparator", () => {
    renderWithProviders(
      <>
        <SidebarItem to="/dashboard" />
        <SidebarSeparator />
        <SidebarSection title="Services">
          <SidebarItem to="/products" />
        </SidebarSection>
        <SidebarSeparator />
        <SidebarSection title="Logs">
          <SidebarItem to="/products/all" />
        </SidebarSection>
      </>,
    );

    const menu = screen.getByTestId("sidebar-menu");
    expect(menu.querySelectorAll('[data-sidebar="separator"]')).toHaveLength(2);
    expect(getSidebarMenu().getByRole("list", { name: "Services" })).toBeDefined();
    expect(getSidebarMenu().getByRole("list", { name: "Logs" })).toBeDefined();
  });
});

describe("SidebarSeparator", () => {
  it("renders separator element", () => {
    renderWithProviders(
      <>
        <SidebarItem to="/dashboard" />
        <SidebarSeparator />
        <SidebarItem to="/products" />
      </>,
    );

    const menu = screen.getByTestId("sidebar-menu");
    const separator = menu.querySelector('[data-sidebar="separator"]');
    expect(separator).toBeDefined();
    expect(separator).not.toBeNull();
  });

  it("adds extra space above and below the line to mark a new section", () => {
    renderWithProviders(<SidebarSeparator />);

    const separator = screen
      .getByTestId("sidebar-menu")
      .querySelector('[data-sidebar="separator"]');
    // The space is the separator's own padding, not a margin on its root.
    expect(separator?.className).toContain("astw:pt-1");
    expect(separator?.className).toContain("astw:pb-2");
    expect(separator?.className).toContain("astw:bg-clip-content");
    expect(separator?.className).not.toMatch(/astw:m[tb]-/);
  });
});

describe("SidebarContent scrolling", () => {
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it("shows its scrollbar only while scrolling", () => {
    vi.useFakeTimers();
    const onScroll = vi.fn();
    render(<SidebarContent data-testid="list" onScroll={onScroll} />);
    const list = screen.getByTestId("list");
    expect(list.dataset.scrolling).toBeUndefined();

    fireEvent.scroll(list);
    expect(list.dataset.scrolling).toBe("true");
    // The consumer's own handler still runs.
    expect(onScroll).toHaveBeenCalledTimes(1);

    // Each scroll restarts the countdown.
    act(() => vi.advanceTimersByTime(600));
    fireEvent.scroll(list);
    act(() => vi.advanceTimersByTime(600));
    expect(list.dataset.scrolling).toBe("true");

    act(() => vi.advanceTimersByTime(200));
    expect(list.dataset.scrolling).toBeUndefined();
  });

  it("reaches into the inset sidebar's padding so the scrollbar sits on its edge", () => {
    render(<SidebarContent data-testid="list" />);
    const { className } = screen.getByTestId("list");
    expect(className).toContain("astw:group-data-[variant=inset]:-mr-[8px]");
    expect(className).toContain("astw:group-data-[variant=inset]:pr-[8px]");
  });
});

describe("Mobile sidebar", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderMobileSidebar = (sidebarContent: React.ReactNode, initialPath = "/") => {
    mockMobileViewport();

    return render(
      <MemoryRouter initialEntries={[initialPath]}>
        <AppShellConfigContext.Provider value={{ configurations: testConfig }}>
          <SidebarProvider>
            <SidebarTrigger data-testid="mobile-trigger" />
            <Sidebar>
              <SidebarContent>
                <SidebarMenu>{sidebarContent}</SidebarMenu>
              </SidebarContent>
            </Sidebar>
          </SidebarProvider>
        </AppShellConfigContext.Provider>
      </MemoryRouter>,
    );
  };

  it("opens when the trigger is clicked", async () => {
    const user = userEvent.setup();
    renderMobileSidebar(
      <SidebarMenuItem>
        <SidebarMenuButton render={<Link to="/dashboard" />} data-testid="menu-button">
          Dashboard
        </SidebarMenuButton>
      </SidebarMenuItem>,
    );

    // Open the mobile sidebar
    await user.click(screen.getByTestId("mobile-trigger"));

    // The sidebar content should be visible (rendered inside Sheet)
    const menuButton = await screen.findByTestId("menu-button");
    expect(menuButton).toBeDefined();
  });

  it("closes when a menu item is clicked", async () => {
    const user = userEvent.setup();
    renderMobileSidebar(
      <SidebarMenuItem>
        <SidebarMenuButton render={<Link to="/dashboard" />} data-testid="menu-button">
          Dashboard
        </SidebarMenuButton>
      </SidebarMenuItem>,
    );

    // Open the mobile sidebar
    await user.click(screen.getByTestId("mobile-trigger"));

    // The sidebar content should be visible (rendered inside Sheet)
    const menuButton = await screen.findByTestId("menu-button");
    expect(menuButton).toBeDefined();

    // Click the menu button
    await user.click(menuButton);

    // The sidebar should close
    await vi.waitFor(() => {
      expect(screen.queryByTestId("menu-button")).toBeNull();
    });
  });

  it("closes when a sub menu item is clicked", async () => {
    const user = userEvent.setup();
    renderMobileSidebar(
      <SidebarMenuItem>
        <SidebarMenuButton render={<Link to="/dashboard" />}>Dashboard</SidebarMenuButton>
        <SidebarMenuSub>
          <SidebarMenuSubItem>
            <SidebarMenuSubButton
              render={<Link to="/dashboard/overview" />}
              data-testid="sub-menu-button"
            >
              Overview
            </SidebarMenuSubButton>
          </SidebarMenuSubItem>
        </SidebarMenuSub>
      </SidebarMenuItem>,
    );

    // Open the mobile sidebar
    await user.click(screen.getByTestId("mobile-trigger"));

    // The sidebar content should be visible
    const subMenuButton = await screen.findByTestId("sub-menu-button");
    expect(subMenuButton).toBeDefined();

    // Click the sub menu button
    await user.click(subMenuButton);

    // The sidebar should close
    await vi.waitFor(() => {
      expect(screen.queryByTestId("sub-menu-button")).toBeNull();
    });
  });

  it("respects cancellation on a rendered link and preserves tooltip composition", async () => {
    const user = userEvent.setup();
    const cancelNavigation = vi.fn((event) => event.preventDefault());
    const onClick = vi.fn();
    renderMobileSidebar(
      <SidebarMenuItem>
        <SidebarMenuButton
          render={<Link to="/dashboard" onClick={cancelNavigation} />}
          tooltip="Dashboard"
          onClick={onClick}
          data-testid="cancelled-link"
        >
          Dashboard
        </SidebarMenuButton>
      </SidebarMenuItem>,
    );

    await user.click(screen.getByTestId("mobile-trigger"));
    await user.click(await screen.findByTestId("cancelled-link"));
    expect(cancelNavigation).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("cancelled-link")).toBeDefined();
  });

  it("does NOT close when a collapsible group header is clicked", async () => {
    const user = userEvent.setup();
    renderMobileSidebar(
      <SidebarGroup title="Group" defaultOpen={false}>
        <SidebarItem title="Child" to="/child" />
      </SidebarGroup>,
    );

    // Open the mobile sidebar
    await user.click(screen.getByTestId("mobile-trigger"));

    // The group header should be visible
    const groupHeader = await screen.findByText("Group");
    expect(groupHeader).toBeDefined();

    // Click the collapsible group header to expand it
    await user.click(groupHeader);

    // The sidebar should remain open — the group header is NOT a navigation link
    await vi.waitFor(() => {
      expect(screen.queryByText("Group")).not.toBeNull();
      expect(screen.queryByText("Child")).not.toBeNull();
    });
  });
});
