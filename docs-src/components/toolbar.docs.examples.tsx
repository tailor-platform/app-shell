import { useRef, useState } from "react";
import { Button, Combobox, Input, Select, Tabs, Toolbar } from "@tailor-platform/app-shell";

export function BasicUsage() {
  return (
    <Toolbar.Root>
      <Toolbar.Row justify="between" aria-label="Order actions">
        <Toolbar.Group>
          <Button variant="outline">Export</Button>
        </Toolbar.Group>
        <Toolbar.Group>
          <Button>New order</Button>
        </Toolbar.Group>
      </Toolbar.Row>
    </Toolbar.Root>
  );
}

export function Structure() {
  return (
    <Toolbar.Root>
      <Toolbar.Row justify="between" aria-label="Text formatting">
        <Toolbar.Group>
          <Button variant="outline">Bold</Button>
          <Button variant="outline">Italic</Button>
          <Toolbar.Separator />
          <Button variant="outline">Copy</Button>
        </Toolbar.Group>
        <Toolbar.Group>
          <Button>Save</Button>
        </Toolbar.Group>
      </Toolbar.Row>
      <Toolbar.Row aria-label="Active filters">
        <Toolbar.Group>
          <Button variant="secondary">Status: Open</Button>
        </Toolbar.Group>
      </Toolbar.Row>
    </Toolbar.Root>
  );
}

export function EditorControls() {
  const [bold, setBold] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  return (
    <div className="space-y-3">
      <Toolbar.Root>
        <Toolbar.Row aria-label="Text formatting">
          <Toolbar.Group>
            <Button
              variant={bold ? "secondary" : "outline"}
              aria-pressed={bold}
              onClick={() => {
                setBold(!bold);
                setAnnouncement(bold ? "Bold removed." : "Bold applied.");
              }}
            >
              Bold
            </Button>
            <Toolbar.Separator />
            <Button
              onClick={() => {
                setBold(false);
                setAnnouncement("Formatting reset.");
              }}
            >
              Reset
            </Button>
          </Toolbar.Group>
        </Toolbar.Row>
      </Toolbar.Root>
      <p className={bold ? "font-bold" : undefined}>Purchase order notes</p>
      <p role="status" className="text-sm text-muted-foreground">
        {announcement}
      </p>
    </div>
  );
}

export function ListControls() {
  const orders = [
    { name: "ORD-101 Brackets", status: "Open", assignee: "Ada" },
    { name: "ORD-102 Washers", status: "Closed", assignee: "Grace" },
    { name: "ORD-103 Screws", status: "Open", assignee: "Grace" },
  ];
  const [view, setView] = useState("All");
  const [search, setSearch] = useState("");
  const [assignee, setAssignee] = useState<string | null>(null);
  const [sort, setSort] = useState("Newest first");
  const views = ["All", "Open", "Closed"];
  const results = orders.filter(
    (order) =>
      (view === "All" || view === order.status) &&
      (!assignee || assignee === order.assignee) &&
      order.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  if (sort === "Newest first") results.reverse();
  const clearRef = useRef<HTMLButtonElement>(null);

  return (
    <Tabs.Root value={view} onValueChange={setView} variant="capsule" size="sm">
      <Toolbar.Root>
        <Toolbar.Row aria-label="Order views">
          <Toolbar.Group>
            <Tabs.List aria-label="Order status">
              {views.map((status) => (
                <Tabs.Tab key={status} value={status}>
                  {status}
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Toolbar.Group>
        </Toolbar.Row>
        <Toolbar.Row aria-label="Order filters">
          <Toolbar.Group>
            <div className="w-36">
              <Input
                aria-label="Search orders"
                placeholder="Search orders"
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
              />
            </div>
            <Combobox
              aria-label="Assignee"
              placeholder="Assignee"
              className="w-28"
              items={["Ada", "Grace"]}
              value={assignee}
              onValueChange={setAssignee}
            />
            <Select
              aria-label="Sort orders"
              className="w-36"
              items={["Newest first", "Oldest first"]}
              value={sort}
              onValueChange={(value) => setSort(value ?? "Newest first")}
            />
          </Toolbar.Group>
        </Toolbar.Row>
        <Toolbar.Row aria-label="Active filters">
          <Toolbar.Group>
            {assignee && (
              <Button
                size="sm"
                variant="secondary"
                aria-label={`Remove assignee filter: ${assignee}`}
                onClick={() => {
                  setAssignee(null);
                  clearRef.current?.focus();
                }}
              >
                {assignee} ×
              </Button>
            )}
            {view !== "All" && (
              <Button
                size="sm"
                variant="secondary"
                aria-label={`Remove status filter: ${view}`}
                onClick={() => {
                  setView("All");
                  clearRef.current?.focus();
                }}
              >
                {view} ×
              </Button>
            )}
            <Button
              ref={clearRef}
              size="sm"
              variant="ghost"
              onClick={() => {
                setView("All");
                setSearch("");
                setAssignee(null);
              }}
            >
              Clear filters
            </Button>
          </Toolbar.Group>
        </Toolbar.Row>
      </Toolbar.Root>
      {views.map((status) => (
        <Tabs.Panel key={status} value={status} className="text-sm">
          <p role="status">
            {results.length} {results.length === 1 ? "order" : "orders"}
          </p>
          <ul className="list-disc ps-5">
            {results.map(({ name, assignee }) => (
              <li key={name}>
                {name} · {assignee}
              </li>
            ))}
          </ul>
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}

export function RowAlignment() {
  return (
    <Toolbar.Root>
      <Toolbar.Row justify="between" aria-label="List actions">
        <Toolbar.Group>
          <div className="w-44">
            <Input aria-label="Search orders" placeholder="Search orders" />
          </div>
          <Button variant="outline">Filters</Button>
        </Toolbar.Group>
        <Toolbar.Group>
          <Button variant="outline">Export</Button>
          <Button>New order</Button>
        </Toolbar.Group>
      </Toolbar.Row>
    </Toolbar.Root>
  );
}
