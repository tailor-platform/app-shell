import { ActivityCard } from "@tailor-platform/app-shell";
import { useT } from "./i18n-labels";
import type { Order } from "./mocks/purchasing";

export function OrderActivity({ order }: { order: Order }) {
  const t = useT();
  const items = [
    { id: "created", description: t("createdEvent"), timestamp: `${order.placedOn}T09:00:00Z` },
    ...(order.approvedOn
      ? [
          {
            id: "approved",
            description: t("approvedEvent"),
            timestamp: `${order.approvedOn}T10:00:00Z`,
          },
        ]
      : []),
    ...order.deliveries.flatMap(({ date, receivedOn, quantity }) =>
      receivedOn
        ? [
            {
              id: date,
              description: t("receiptEvent", { quantity }),
              timestamp: `${receivedOn}T12:00:00Z`,
            },
          ]
        : [],
    ),
  ];
  items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return <ActivityCard title={t("activity")} items={items} />;
}
