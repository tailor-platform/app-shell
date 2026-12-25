import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  Input,
  ItemList,
  Text,
  Timeline,
  Toolbar,
  Tree,
} from "@tailor-platform/app-shell";
import { Archive, Building2, FileText, Home, Package, ShoppingCart } from "lucide-react";
import { accounts, type Account } from "./data.ts";

export function ItemListCard() {
  const [active, setActive] = useState("Purchase orders");
  return (
    <Card.Root>
      <Card.Header title="ItemList" description="Active, hover and disabled items" />
      <Card.Content>
        <ItemList.Root aria-label="Workspace views">
          <ItemList.Item
            icon={<Home />}
            isActive={active === "Overview"}
            onClick={() => setActive("Overview")}
          >
            Overview
          </ItemList.Item>
          <ItemList.Section title="Procurement">
            <ItemList.Item
              icon={<ShoppingCart />}
              isActive={active === "Purchase orders"}
              onClick={() => setActive("Purchase orders")}
            >
              Purchase orders
            </ItemList.Item>
            <ItemList.Group title="Products" icon={<Package />}>
              <ItemList.Item
                isActive={active === "All products"}
                onClick={() => setActive("All products")}
              >
                All products
              </ItemList.Item>
              <ItemList.Item onClick={() => setActive("Low stock")}>Low stock</ItemList.Item>
            </ItemList.Group>
            <ItemList.Item icon={<Building2 />} onClick={() => setActive("Suppliers")}>
              Suppliers
            </ItemList.Item>
          </ItemList.Section>
          <ItemList.Separator />
          <ItemList.Item icon={<Archive />} render={<button type="button" />} disabled>
            Archive (unavailable)
          </ItemList.Item>
        </ItemList.Root>
      </Card.Content>
    </Card.Root>
  );
}

export function BadgeListCard() {
  return (
    <Card.Root>
      <Card.Header
        title="Badges"
        description="AppShell has no separate BadgeList. This is the Badge variant set."
      />
      <Card.Content>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge variant="info">Info</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="error">Error</Badge>
            <Badge variant="neutral">Neutral</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="subtle-info">Info</Badge>
            <Badge variant="subtle-success">Success</Badge>
            <Badge variant="subtle-warning">Warning</Badge>
            <Badge variant="subtle-error">Error</Badge>
            <Badge variant="subtle-neutral">Neutral</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline-info">Info</Badge>
            <Badge variant="outline-success">Success</Badge>
            <Badge variant="outline-warning">Warning</Badge>
            <Badge variant="outline-error">Error</Badge>
            <Badge variant="outline-neutral">Neutral</Badge>
          </div>
        </div>
      </Card.Content>
    </Card.Root>
  );
}

export function TreeCard() {
  const [selected, setSelected] = useState<string | null>("1220");
  return (
    <Card.Root>
      <Card.Header title="Tree" description="Chart of accounts with a selected node" />
      <Card.Content>
        <Tree
          aria-label="Chart of accounts"
          className="h-[26rem]"
          items={accounts}
          mapItem={(account: Account) => ({
            key: account.code,
            label: `${account.code} ${account.name}`,
            children: account.children,
          })}
          selectionMode="single"
          selectedKey={selected}
          onSelectedKeyChange={setSelected}
        />
      </Card.Content>
    </Card.Root>
  );
}

const DAY = 24 * 60 * 60 * 1000;
const start = new Date(2026, 10, 23).getTime();
const end = start + 14 * DAY;
const at = (d: number) => start + d * DAY;

const phases = [
  { id: "order", label: "Order placed", from: 0, to: 2, cls: "bg-primary text-primary-foreground" },
  {
    id: "prod",
    label: "Production",
    from: 2,
    to: 8,
    cls: "bg-secondary text-secondary-foreground",
  },
  { id: "ship", label: "Shipping", from: 8, to: 12, cls: "bg-accent text-accent-foreground" },
  { id: "recv", label: "Receiving", from: 12, to: 14, cls: "bg-muted text-foreground" },
];

export function TimelineCard() {
  return (
    <Card.Root>
      <Card.Header title="Timeline" description="Delivery schedule for PO-2026-0412" />
      <Card.Content>
        <Timeline.Root
          start={start}
          end={end}
          className="overflow-hidden rounded-md border border-border bg-background"
        >
          <Timeline.Viewport
            axis={{
              className: "border-b border-border bg-muted",
              guides: [0, 7, 14].map((d) => ({
                at: at(d),
                axisClassName: "bg-border",
                bodyClassName: "bg-border",
              })),
              levels: [
                {
                  kind: "spans",
                  items: [
                    { start: at(0), end: at(7), label: "Week 1" },
                    { start: at(7), end: at(14), label: "Week 2" },
                  ],
                },
              ],
            }}
            decorations={{
              bands: [{ start: at(5), end: at(6), className: "bg-muted" }],
              markers: [
                {
                  at: at(10),
                  label: "Today",
                  placement: "body",
                  color: "var(--danger-solid)",
                  labelClassName: "text-danger-text",
                },
              ],
            }}
            linkDefaults={{ arrow: true }}
          >
            {phases.map((p, index) => (
              <Timeline.Row
                key={p.id}
                height={36}
                background={index % 2 === 1 ? { className: "bg-muted/50" } : null}
              >
                <Timeline.Interval id={p.id} start={at(p.from)} end={at(p.to)} insetY={5}>
                  <div
                    className={`flex h-full items-center truncate rounded-md border border-border px-2 text-label-sm ${p.cls}`}
                  >
                    {p.label}
                  </div>
                </Timeline.Interval>
              </Timeline.Row>
            ))}
            <Timeline.Link from="order" to="prod" className="text-muted-foreground" />
            <Timeline.Link from="prod" to="ship" className="text-muted-foreground" />
            <Timeline.Link from="ship" to="recv" className="text-muted-foreground" />
          </Timeline.Viewport>
        </Timeline.Root>
      </Card.Content>
    </Card.Root>
  );
}

export function ToolbarCard() {
  return (
    <Card.Root>
      <Card.Header title="Toolbar" description="Search, filters and actions in two rows" />
      <Card.Content>
        <Toolbar.Root>
          <Toolbar.Row justify="between" aria-label="Order actions">
            <Toolbar.Group>
              <div className="w-48">
                <Input aria-label="Search orders" placeholder="Search orders" />
              </div>
              <Button variant="outline">Filters</Button>
              <Toolbar.Separator />
              <Button variant="ghost">
                <FileText /> Export
              </Button>
            </Toolbar.Group>
            <Toolbar.Group>
              <Button variant="secondary">Import</Button>
              <Button>New order</Button>
            </Toolbar.Group>
          </Toolbar.Row>
          <Toolbar.Row aria-label="Active filters">
            <Toolbar.Group>
              <Text.span variant="body-sm" className="text-muted-foreground">
                Active filters
              </Text.span>
              <Button variant="secondary" size="sm">
                Status: Open
              </Button>
              <Button variant="secondary" size="sm">
                Supplier: Nakamura
              </Button>
            </Toolbar.Group>
          </Toolbar.Row>
        </Toolbar.Root>
      </Card.Content>
    </Card.Root>
  );
}
