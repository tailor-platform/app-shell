import {
  Avatar,
  Calendar,
  DateField,
  DatePicker,
  Field,
  Link,
  Spinner,
  Tabs,
  parseDate,
} from "@tailor-platform/app-shell";
import { ExternalLinkIcon } from "lucide-react";
import { orderTabs, people } from "./data.ts";
import { Group, Section } from "./group.tsx";

const tabPanels = (
  <>
    {orderTabs.map((t) => (
      <Tabs.Panel key={t.value} value={t.value} className="pt-3 text-sm text-muted-foreground">
        {t.body}
      </Tabs.Panel>
    ))}
  </>
);

const tabList = (
  <Tabs.List>
    {orderTabs.map((t) => (
      <Tabs.Tab key={t.value} value={t.value}>
        {t.label}
      </Tabs.Tab>
    ))}
    <Tabs.Tab value="archived" disabled>
      Archived
    </Tabs.Tab>
  </Tabs.List>
);

export const DatesSection = () => (
  <Section title="Dates" description="Calendar, DateField and DatePicker">
    <Group name="Calendar" note="inline, selected day and unavailable days" className="flex">
      <Calendar
        aria-label="Delivery date"
        defaultValue={parseDate("2026-11-18")}
        defaultFocusedValue={parseDate("2026-11-18")}
        isDateUnavailable={(d) => d.day === 11 || d.day === 25}
      />
    </Group>
    <Group
      name="DateField / DatePicker"
      note="value / invalid / disabled / read-only"
      className="flex flex-col gap-4"
    >
      <Field.Root name="orderDate">
        <Field.Label>Order date</Field.Label>
        <DateField defaultValue={parseDate("2026-11-18")} />
      </Field.Root>
      <Field.Root name="deliveryDate">
        <Field.Label>Delivery date</Field.Label>
        <DatePicker defaultValue={parseDate("2026-12-05")} />
      </Field.Root>
      <Field.Root name="dueDate" invalid>
        <Field.Label>Payment due date</Field.Label>
        <DateField isInvalid placeholderValue={parseDate("2026-12-31")} />
        <Field.Error match>Due date must be after the order date.</Field.Error>
      </Field.Root>
      <Field.Root name="closedDate" disabled>
        <Field.Label>Closed on</Field.Label>
        <DateField defaultValue={parseDate("2026-11-02")} isDisabled />
      </Field.Root>
      <Field.Root name="receivedDate">
        <Field.Label>Received on</Field.Label>
        <DateField defaultValue={parseDate("2026-11-10")} isReadOnly />
      </Field.Root>
    </Group>
  </Section>
);

export const NavigationSection = () => (
  <Section title="Navigation and identity" description="Tabs, Avatar, Spinner and Link">
    {(["default", "line", "capsule"] as const).map((variant) => (
      <Group
        key={variant}
        name={`Tabs · ${variant}`}
        note="active tab, disabled tab"
        className="block"
      >
        <Tabs.Root defaultValue="open" variant={variant}>
          {tabList}
          {tabPanels}
        </Tabs.Root>
      </Group>
    ))}
    <Group name="Avatar" note="xs / sm / default / lg and a group">
      <Avatar.Root size="xs">
        <Avatar.Fallback>A</Avatar.Fallback>
      </Avatar.Root>
      <Avatar.Root size="sm">
        <Avatar.Fallback>AT</Avatar.Fallback>
      </Avatar.Root>
      <Avatar.Root>
        <Avatar.Fallback>BC</Avatar.Fallback>
      </Avatar.Root>
      <Avatar.Root size="lg">
        <Avatar.Fallback>CN</Avatar.Fallback>
      </Avatar.Root>
      <div className="ml-4 flex -space-x-1">
        {people.map((p) => (
          <Avatar.Root key={p.initials} className="ring-2 ring-background">
            <Avatar.Fallback>{p.initials}</Avatar.Fallback>
          </Avatar.Root>
        ))}
      </div>
    </Group>
    <Group name="Spinner" note="xs / sm / default / lg, muted and primary">
      <Spinner size="xs" aria-label="Loading xs" />
      <Spinner size="sm" aria-label="Loading sm" />
      <Spinner aria-label="Loading" />
      <Spinner size="lg" aria-label="Loading lg" />
      <Spinner className="text-muted-foreground" aria-label="Loading muted" />
      <Spinner size="lg" className="text-primary" aria-label="Loading primary" />
    </Group>
    <Group
      name="Link"
      note="text-primary, underline on hover"
      className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm"
    >
      <Link to="/components" className="text-primary underline-offset-4 hover:underline">
        View purchase order
      </Link>
      <Link to="/components" className="font-mono text-primary underline-offset-4 hover:underline">
        PO-2043
      </Link>
      <a
        href="https://example.com"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
      >
        Supplier portal
        <ExternalLinkIcon className="size-3" aria-hidden />
      </a>
    </Group>
  </Section>
);
