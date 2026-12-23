import { ActivityCard, Alert, Button, Card, Text } from "@tailor-platform/app-shell";
import { PackageSearchIcon } from "lucide-react";
import { activities } from "./data.ts";

export const SidePanel = () => (
  <div className="flex flex-col gap-4">
    <Alert.Root variant="warning">
      <Alert.Title>3 shipments are late</Alert.Title>
      <Alert.Description>Harbor Steel Trading missed the Nov 26 delivery window.</Alert.Description>
    </Alert.Root>
    <Alert.Root variant="info">
      <Alert.Title>Price list update</Alert.Title>
      <Alert.Description>New supplier prices take effect on Dec 1.</Alert.Description>
    </Alert.Root>
    <ActivityCard items={activities} title="Recent activity" maxVisible={5} />
    <Card.Root>
      <Card.Content className="flex flex-col items-center gap-3 py-6 text-center">
        <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <PackageSearchIcon className="size-5" aria-hidden />
        </span>
        <Text.p variant="body-md" className="font-medium">
          No returns this month
        </Text.p>
        <Text.p variant="body-sm" className="text-muted-foreground">
          Supplier returns appear here once a goods receipt is rejected.
        </Text.p>
        <Button variant="secondary" size="sm">
          Create return
        </Button>
      </Card.Content>
    </Card.Root>
  </div>
);
