import { Alert, Badge, Button, Spinner, type BadgeVariant } from "@tailor-platform/app-shell";
import { CheckIcon, DownloadIcon, PlusIcon, TrashIcon } from "lucide-react";
import { Group, Section } from "./group.tsx";

const buttonVariants = ["default", "secondary", "outline", "ghost", "destructive", "link"] as const;
const buttonSizes = ["xs", "sm", "default", "lg"] as const;

const solid: [BadgeVariant, string][] = [
  ["default", "Default"],
  ["success", "Approved"],
  ["warning", "Pending"],
  ["error", "Rejected"],
  ["info", "New"],
  ["neutral", "Draft"],
];
const subtle: [BadgeVariant, string][] = [
  ["subtle-success", "Matched"],
  ["subtle-warning", "Needs attention"],
  ["subtle-error", "Needs review"],
  ["subtle-info", "In progress"],
  ["subtle-neutral", "Archived"],
];
const outline: [BadgeVariant, string][] = [
  ["outline-success", "Active"],
  ["outline-warning", "Scheduled"],
  ["outline-error", "Failed"],
  ["outline-info", "Processing"],
  ["outline-neutral", "Inactive"],
];

export const ButtonsSection = () => (
  <Section title="Buttons" description="Variants, sizes and states">
    <Group name="Button · variant" note="default size">
      {buttonVariants.map((v) => (
        <Button key={v} variant={v}>
          {v === "default" ? "Create order" : v[0].toUpperCase() + v.slice(1)}
        </Button>
      ))}
    </Group>
    <Group name="Button · size" note="xs / sm / default / lg / icon">
      {buttonSizes.map((s) => (
        <Button key={s} size={s}>
          {s}
        </Button>
      ))}
      <Button size="icon" aria-label="Add">
        <PlusIcon aria-hidden />
      </Button>
      <Button size="icon" variant="outline" aria-label="Approve">
        <CheckIcon aria-hidden />
      </Button>
    </Group>
    <Group name="Button · disabled" note="every variant">
      {buttonVariants.map((v) => (
        <Button key={v} variant={v} disabled>
          {v}
        </Button>
      ))}
    </Group>
    <Group
      name="Button · icon and loading"
      note="no loading prop: Spinner inside a disabled button"
    >
      <Button>
        <PlusIcon aria-hidden /> New PO
      </Button>
      <Button variant="outline">
        <DownloadIcon aria-hidden /> Export CSV
      </Button>
      <Button variant="destructive">
        <TrashIcon aria-hidden /> Delete
      </Button>
      <Button disabled>
        <Spinner size="sm" aria-hidden /> Saving
      </Button>
      <Button variant="outline" disabled>
        <Spinner size="sm" aria-hidden /> Syncing
      </Button>
    </Group>
  </Section>
);

export const BadgesSection = () => (
  <Section title="Badges" description="Status labels for orders and invoices">
    <Group name="Badge · solid" className="flex flex-wrap items-center gap-2">
      {solid.map(([v, label]) => (
        <Badge key={v} variant={v}>
          {label}
        </Badge>
      ))}
    </Group>
    <Group name="Badge · subtle-*">
      {subtle.map(([v, label]) => (
        <Badge key={v} variant={v}>
          {label}
        </Badge>
      ))}
    </Group>
    <Group name="Badge · outline-*" note="with status dot">
      {outline.map(([v, label]) => (
        <Badge key={v} variant={v}>
          {label}
        </Badge>
      ))}
    </Group>
  </Section>
);

export const AlertsSection = () => (
  <Section title="Alerts" description="Contextual messages with automatic icons">
    <Group name="Alert · variant" className="flex flex-col gap-3">
      <Alert.Root variant="neutral">
        <Alert.Title>Note</Alert.Title>
        <Alert.Description>Prices are shown in JPY excluding tax.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="success">
        <Alert.Title>Order approved</Alert.Title>
        <Alert.Description>PO-2043 was sent to Hoshino Steel Works.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="warning">
        <Alert.Title>Delivery date at risk</Alert.Title>
        <Alert.Description>Supplier moved PO-2038 by 3 days.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="error">
        <Alert.Title>Invoice mismatch</Alert.Title>
        <Alert.Description>INV-8841 differs from the PO by JPY 12,400.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="info">
        <Alert.Title>New price list</Alert.Title>
        <Alert.Description>Meridian Fasteners updated prices from 1 December.</Alert.Description>
      </Alert.Root>
    </Group>
    <Group name="Alert · action and dismissible" className="flex flex-col gap-3">
      <Alert.Root
        variant="warning"
        action={
          <Button size="sm" variant="outline">
            Review
          </Button>
        }
      >
        <Alert.Title>Review required</Alert.Title>
        <Alert.Description>3 receipts are waiting for quality check.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="info" dismissible>
        <Alert.Title>Tip</Alert.Title>
        <Alert.Description>Press the close button to dismiss this alert.</Alert.Description>
      </Alert.Root>
    </Group>
  </Section>
);
