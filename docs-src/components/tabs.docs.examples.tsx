import { Badge, Button, Tabs } from "@tailor-platform/app-shell";
import { FolderKanbanIcon, LayoutDashboardIcon, SettingsIcon } from "lucide-react";

export function BasicUsage() {
  return (
    <Tabs.Root defaultValue="overview">
      <Tabs.List>
        <Tabs.Tab value="overview">Overview</Tabs.Tab>
        <Tabs.Tab value="projects">Projects</Tabs.Tab>
        <Tabs.Tab value="account">Account</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="overview">Overview content</Tabs.Panel>
      <Tabs.Panel value="projects">Projects content</Tabs.Panel>
      <Tabs.Panel value="account">Account content</Tabs.Panel>
    </Tabs.Root>
  );
}

export function DisabledTab() {
  return (
    <Tabs.Root defaultValue="active">
      <Tabs.List>
        <Tabs.Tab value="active">Active</Tabs.Tab>
        <Tabs.Tab value="pending">Pending</Tabs.Tab>
        <Tabs.Tab value="archived" disabled>
          Archived
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="active">Active items</Tabs.Panel>
      <Tabs.Panel value="pending">Pending items</Tabs.Panel>
      <Tabs.Panel value="archived">Archived items</Tabs.Panel>
    </Tabs.Root>
  );
}

export function VariantsAndBadge() {
  return (
    <div className="space-y-4">
      {(["default", "line", "capsule"] as const).map((variant) => (
        <Tabs.Root key={variant} variant={variant} defaultValue="open">
          <Tabs.List aria-label={`${variant} orders`}>
            <Tabs.Tab value="open" className="gap-2">
              Open <Badge variant="info">3</Badge>
            </Tabs.Tab>
            <Tabs.Tab value="closed">Closed</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="open">3 orders await fulfilment.</Tabs.Panel>
          <Tabs.Panel value="closed">No closed orders.</Tabs.Panel>
        </Tabs.Root>
      ))}
    </div>
  );
}

export function CapsuleSizes() {
  return (
    <div className="space-y-4">
      {(["xs", "sm", "default", "lg"] as const).map((size) => (
        <div key={size} className="space-y-2">
          <p className="text-sm font-medium">{size}</p>
          <div className="flex flex-wrap items-start gap-2">
            <Tabs.Root defaultValue="all" variant="capsule" size={size}>
              <Tabs.List aria-label={`${size} order status`}>
                <Tabs.Tab value="all">All</Tabs.Tab>
                <Tabs.Tab value="open">Open</Tabs.Tab>
              </Tabs.List>
              <Tabs.Panel value="all" className="text-sm">
                All orders
              </Tabs.Panel>
              <Tabs.Panel value="open" className="text-sm">
                Open orders
              </Tabs.Panel>
            </Tabs.Root>
            <Tabs.Root defaultValue="table" variant="capsule" size={size}>
              <Tabs.List aria-label={`${size} order view`}>
                <Tabs.Tab value="table" aria-label="Table">
                  <LayoutDashboardIcon />
                </Tabs.Tab>
                <Tabs.Tab value="board" aria-label="Board">
                  <FolderKanbanIcon />
                </Tabs.Tab>
              </Tabs.List>
              <Tabs.Panel value="table" className="text-sm">
                Table view
              </Tabs.Panel>
              <Tabs.Panel value="board" className="text-sm">
                Board view
              </Tabs.Panel>
            </Tabs.Root>
            <Button size={size} variant="outline" disabled>
              Button
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function IconTabs() {
  return (
    <Tabs.Root defaultValue="overview" variant="capsule" size="default">
      <Tabs.List>
        <Tabs.Tab value="overview" aria-label="Overview">
          <LayoutDashboardIcon />
        </Tabs.Tab>
        <Tabs.Tab value="projects" aria-label="Projects">
          <FolderKanbanIcon />
        </Tabs.Tab>
        <Tabs.Tab value="settings" aria-label="Settings">
          <SettingsIcon />
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="overview">Overview content</Tabs.Panel>
      <Tabs.Panel value="projects">Projects content</Tabs.Panel>
      <Tabs.Panel value="settings">Settings content</Tabs.Panel>
    </Tabs.Root>
  );
}
