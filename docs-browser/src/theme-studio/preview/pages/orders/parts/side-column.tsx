import {
  ActionPanel,
  Alert,
  Avatar,
  Button,
  Card,
  DocumentProgressCard,
  Text,
  type ActionPanelProps,
} from "@tailor-platform/app-shell";
import { Copy, Download, Mail, PackagePlus, Phone, XCircle } from "lucide-react";
import { LINES, SUPPLIER_CONTACT } from "../data";

const ordered = LINES.reduce((n, l) => n + l.qty, 0);
const received = LINES.reduce((n, l) => n + l.received, 0);
const returned = 120;

type Props = { onCreateReceipt: () => void; onCancel: () => void };

export const SideColumn = ({ onCreateReceipt, onCancel }: Props) => {
  const actions: ActionPanelProps["actions"] = [
    {
      key: "receipt",
      label: "Create goods receipt",
      icon: <PackagePlus />,
      onClick: onCreateReceipt,
    },
    { key: "pdf", label: "Download PDF", icon: <Download />, onClick: () => {} },
    { key: "duplicate", label: "Duplicate", icon: <Copy />, onClick: () => {} },
    {
      key: "cancel",
      label: "Cancel order",
      icon: <XCircle />,
      variant: "destructive",
      onClick: onCancel,
    },
  ];
  return (
    <>
      <Alert.Root
        variant="error"
        action={
          <Button size="sm" variant="outline">
            Review invoice
          </Button>
        }
      >
        <Alert.Title>Invoice does not match</Alert.Title>
        <Alert.Description>
          Supplier invoice INV-8841 is $120.00 above the order total.
        </Alert.Description>
      </Alert.Root>

      <DocumentProgressCard
        title="Receiving status"
        percent={Math.round(((received - returned) / ordered) * 100)}
        total={ordered}
        segments={[
          { label: "Received items", value: received - returned, color: "indigo" },
          { label: "Returned items", value: returned, color: "pink" },
        ]}
        legend={[
          { label: "Received items", value: received, color: "indigo" },
          { label: "Returned items", value: returned, color: "pink" },
          { label: "Yet to receive", value: ordered - received, color: "neutral" },
        ]}
      />

      <ActionPanel title="Actions" actions={actions} />

      <Card.Root>
        <Card.Header title="Supplier contact" />
        <Card.Content className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Avatar.Root size="lg">
              <Avatar.Fallback>MT</Avatar.Fallback>
            </Avatar.Root>
            <div className="min-w-0">
              <Text.p variant="label-md" className="text-foreground">
                {SUPPLIER_CONTACT.name}
              </Text.p>
              <Text.p variant="body-sm" className="text-muted-foreground">
                {SUPPLIER_CONTACT.role}
              </Text.p>
            </div>
          </div>
          <a
            href={`mailto:${SUPPLIER_CONTACT.email}`}
            className="flex min-w-0 items-center gap-2 text-body-md text-primary underline-offset-4 hover:underline"
          >
            <Mail className="size-4 shrink-0" />
            <span className="truncate">{SUPPLIER_CONTACT.email}</span>
          </a>
          <Text.span variant="body-md" className="inline-flex items-center gap-2 text-foreground">
            <Phone className="size-4 shrink-0 text-muted-foreground" />
            {SUPPLIER_CONTACT.phone}
          </Text.span>
        </Card.Content>
      </Card.Root>
    </>
  );
};
