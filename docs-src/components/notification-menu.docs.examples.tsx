import { useState } from "react";
import {
  AppearanceSwitcher,
  Badge,
  NotificationMenu,
  Text,
  useLocation,
  type NotificationInbox,
  type NotificationMenuItem,
} from "@tailor-platform/app-shell";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

type DemoItem = NotificationMenuItem & { destination: string };

const createNotifications = (): DemoItem[] => [
  {
    id: "po-1042",
    title: "PO-1042 needs your approval",
    content: (
      <>
        <Badge variant="subtle-warning">Approval required</Badge> Total $12,400.
      </>
    ),
    arrivedAt: minutesAgo(4),
    destination: "/purchase-orders/1042",
  },
  {
    id: "stock-88",
    title: "SKU-88 is out of stock",
    content: "3 open orders are affected.",
    arrivedAt: minutesAgo(95),
    destination: "/inventory/88",
  },
  {
    id: "import-7",
    title: "Supplier import finished",
    content: "214 rows added, 0 failed.",
    arrivedAt: minutesAgo(60 * 26),
    readAt: minutesAgo(60 * 25),
    destination: "/imports/7",
  },
];

// Stands in for your queries and mutations.
function useDemoInbox() {
  const [items, setItems] = useState(createNotifications);
  const inbox: NotificationInbox<DemoItem> = {
    items,
    unreadCount: items.filter((item) => !item.readAt).length,
    onMarkRead: async (id: string) => {
      setItems((current) =>
        current.map((item) => (item.id === id ? { ...item, readAt: new Date() } : item)),
      );
    },
    onMarkAllRead: async () => {
      setItems((current) =>
        current.map((item) => ({ ...item, readAt: item.readAt ?? new Date() })),
      );
    },
  };
  return { inbox, setItems };
}

export function BasicUsage() {
  const { inbox } = useDemoInbox();
  const { pathname } = useLocation();

  return (
    <div className="flex items-center justify-between gap-4">
      <Text.p>Current page: {pathname}</Text.p>
      <div className="flex items-center gap-2">
        <NotificationMenu
          inbox={inbox}
          itemInteraction={{ type: "link", href: (item) => item.destination }}
          viewAllHref="/notifications"
        />
        <AppearanceSwitcher />
      </div>
    </div>
  );
}

export function ArrivingNotifications() {
  const { inbox, setItems } = useDemoInbox();

  // Your app would refetch here. This demo adds one notification, up to 10.
  const refresh = () =>
    setItems((current) => {
      if (current.length >= 10) return current;
      const number = 1040 + current.length;
      const arrival: DemoItem = {
        id: `so-${number}`,
        title: `SO-${number} was confirmed`,
        arrivedAt: new Date(),
        destination: `/sales-orders/${number}`,
      };
      return [arrival, ...current];
    });

  return (
    <div className="flex justify-end">
      <NotificationMenu
        inbox={{ ...inbox, onRefresh: refresh, refreshInterval: 5_000 }}
        itemInteraction={{ type: "link", href: (item) => item.destination }}
      />
    </div>
  );
}

function FailedMenu({ inbox, keepItems }: { inbox: NotificationInbox; keepItems: boolean }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(true);
  return (
    <NotificationMenu
      inbox={{
        ...inbox,
        ...(!keepItems && failed ? { items: [], unreadCount: 0 } : {}),
        error: failed ? new Error("Network error") : null,
        refreshInterval: false,
        // The fetch on opening fails, and Retry succeeds.
        onRefresh: () => setFailed(!open),
      }}
      onOpenChange={setOpen}
    />
  );
}

export function PanelStates() {
  const { inbox } = useDemoInbox();
  const emptyInbox: NotificationInbox = { ...inbox, items: [], unreadCount: 0 };

  return (
    <div className="flex flex-wrap gap-8">
      <div className="flex items-center gap-2">
        <Text.span>Loading</Text.span>
        <NotificationMenu inbox={{ ...emptyInbox, loading: true }} />
      </div>
      <div className="flex items-center gap-2">
        <Text.span>Empty</Text.span>
        <NotificationMenu inbox={emptyInbox} />
      </div>
      <div className="flex items-center gap-2">
        <Text.span>Failed load</Text.span>
        <FailedMenu inbox={inbox} keepItems={false} />
      </div>
      <div className="flex items-center gap-2">
        <Text.span>Failed refresh</Text.span>
        <FailedMenu inbox={inbox} keepItems />
      </div>
    </div>
  );
}
