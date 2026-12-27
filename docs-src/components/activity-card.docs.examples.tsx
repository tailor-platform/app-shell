import { useState } from "react";
import { CircleAlert } from "lucide-react";
import { ActivityCard, Badge, Button, Text } from "@tailor-platform/app-shell";

const items = [
  {
    id: "1",
    actor: { name: "Hanna", avatarUrl: "/avatars/hanna.jpg" },
    description: "changed the status from DRAFT to CONFIRMED",
    timestamp: new Date("2025-03-21T09:00:00"),
  },
  {
    id: "2",
    actor: { name: "Pradeep Kumar" },
    description: "created this PO",
    timestamp: new Date("2025-03-21T15:16:00"),
  },
  {
    id: "3",
    description: "Status automatically changed to EXPIRED",
    timestamp: new Date("2025-03-20T10:00:00"),
  },
];

export function BasicUsage() {
  return <ActivityCard items={items} title="Updates" />;
}

export function OverflowAndDialog() {
  const descriptions = [
    "sent the order confirmation",
    "confirmed the order",
    "approved the order",
    "updated the delivery date",
    "added a note",
    "changed the shipping address",
    "added a line item",
    "created the order",
  ];
  const items = descriptions.map((description, index) => ({
    id: String(index),
    actor: { name: index % 2 === 0 ? "Avery" : "Morgan" },
    description,
    timestamp: new Date(2026, 2, 21 - Math.floor(index / 3), 17 - (index % 3)),
  }));

  return <ActivityCard items={items} title="Order updates" maxVisible={6} groupBy="day" />;
}

export function GroupingByDay() {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const earlier = new Date(today);
  earlier.setDate(earlier.getDate() - 3);

  const items = [
    {
      id: "confirmed",
      actor: { name: "Avery" },
      description: "confirmed the order",
      timestamp: today,
    },
    {
      id: "updated",
      actor: { name: "Morgan" },
      description: "updated the delivery date",
      timestamp: yesterday,
    },
    {
      id: "created",
      actor: { name: "Avery" },
      description: "created the order",
      timestamp: earlier,
    },
  ];

  return <ActivityCard items={items} title="Updates by day" groupBy="day" />;
}

export function CompoundItems() {
  const [submitted, setSubmitted] = useState(false);
  const items = [
    { id: "rejected", timestamp: new Date(2026, 2, 21, 9), label: "Order rejected" },
    { id: "delivery", timestamp: new Date(2026, 2, 20, 15), label: "Delivery date changed" },
    { id: "created", timestamp: new Date(2026, 2, 20, 10), label: "Order created" },
  ];
  const formatTime = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });

  return (
    <div className="max-w-md space-y-3">
      <ActivityCard.Root items={items} title="Updates" groupBy="day" maxVisible={2}>
        <ActivityCard.Items<(typeof items)[number]>>
          {(item) => (
            <ActivityCard.Item
              indicator={
                item.id === "rejected" ? <CircleAlert aria-hidden className="size-4" /> : undefined
              }
            >
              <div className="flex flex-wrap items-center gap-2">
                <Text.span>{item.label}</Text.span>
                {item.id === "rejected" && (
                  <Badge variant={submitted ? "outline-info" : "danger"}>
                    {submitted ? "Awaiting review" : "Action required"}
                  </Badge>
                )}
              </div>
              <Text.p variant="body-sm" className="text-muted-foreground">
                <time dateTime={item.timestamp.toISOString()}>
                  {formatTime.format(item.timestamp)}
                </time>
              </Text.p>
              {item.id === "rejected" && (
                <div className="mt-1 space-y-1">
                  <Text.p variant="body-sm">The revised schedule needs a second review.</Text.p>
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={submitted}
                    onClick={() => setSubmitted(true)}
                  >
                    Resubmit for review
                  </Button>
                  <Text.p role="status" variant="body-sm">
                    {submitted ? "Resubmitted for review." : ""}
                  </Text.p>
                </div>
              )}
              {item.id === "delivery" && (
                <details className="text-sm">
                  <summary className="cursor-pointer text-primary">View delivery note</summary>
                  <Text.p variant="body-sm">Moved from March 23 to March 25.</Text.p>
                </details>
              )}
            </ActivityCard.Item>
          )}
        </ActivityCard.Items>
      </ActivityCard.Root>
    </div>
  );
}
