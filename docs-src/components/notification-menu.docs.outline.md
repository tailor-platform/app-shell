---
kind: code-backed
slug: notification-menu
title: NotificationMenu
description: Header bell with an unread count that opens a panel of the latest notifications
sources:
  - packages/core/src/components/notification-menu/**
---

# NotificationMenu

`NotificationMenu` is a bell button for the header `actions`. It shows how many notifications are unread and opens a panel of the latest ones. Choosing a notification marks it read and optionally follows a link or runs an action.

Your app fetches notifications and passes them to `NotificationMenu`. The menu displays that data and calls your handlers when the user marks a notification read or retries a failed fetch. For brief feedback on something the user just did, use a [toast](../patterns/interaction/toast.md) instead.

## Import

```tsx
import { NotificationMenu } from "@tailor-platform/app-shell";
```

## Basic Usage

Pass it to the `actions` of [`GlobalHeaderLayout.DefaultHeader`](./global-header-layout.md) or [`SidebarLayout.DefaultHeader`](./default-header.md). `actions` replaces the whole right-hand cluster, so include `AppearanceSwitcher` to keep it.

<!-- example: basic-usage -->

Your app loads notifications and implements the inbox operations. For example, you can put that logic in a hook and pass its result as `inbox`:

```tsx
function AppLayout() {
  const inbox = useAppInbox(); // see "Connecting a backend"

  return (
    <GlobalHeaderLayout
      header={
        <GlobalHeaderLayout.DefaultHeader
          actions={[
            <NotificationMenu
              key="notifications"
              inbox={inbox}
              itemInteraction={{ type: "link", href: (item) => item.destination }}
              viewAllHref="/notifications"
            />,
            <AppearanceSwitcher key="appearance" />,
          ]}
        />
      }
    />
  );
}
```

`destination` is a field this app adds to each item. AppShell only reads it through `itemInteraction`.

## Item content and actions

Supply a `title` and optional `content` below it. Use plain text or inline React content such as a badge. The menu doesn't prescribe which details to show or truncate the content. Don't put links, buttons, or other controls inside it: the row is already a link or button.

Pass `arrivedAt` to show when the notification arrived, at the end of the title row. The menu shows relative time (such as “5 minutes ago”) for the first week, then the date, using the AppShell locale and time zone. Leave it out to hide the timestamp; it does not affect item order.

Use `itemInteraction` to decide what choosing an item does. Use `type: "link"` for navigation so keyboard activation and browser link shortcuts work normally. Use `type: "click"` for a non-navigation action, such as opening a detail dialog:

```tsx
<NotificationMenu
  inbox={inbox}
  itemInteraction={{ type: "click", onClick: (item) => openDetails(item.id) }}
/>
```

The menu closes when running the callback. If it opens an overlay, move focus into that overlay and return it to the bell when the overlay closes. If you omit `itemInteraction`, choosing an unread notification just marks it read and leaves the menu open.

## Showing new notifications

To show new notifications without a page reload, have your app poll or subscribe to updates and pass the latest `items` and `unreadCount`. The bell updates even while the menu is closed. New arrivals don't show a toast.

If you poll, pause while the tab is hidden and refetch when the user returns to it. The hook in [Connecting a backend](#connecting-a-backend) does both.

This example uses an app-owned timer to simulate a new notification every five seconds.

<!-- example: arriving-notifications -->

## Loading, empty and error states

The spinner and the empty message appear only when there are no items and no error. The preview shows both kinds of fetch failure:

- **Failed load**: With no items to show, the panel displays a centered error.
- **Failed refresh**: With items to show, a compact notice explains that the panel is showing previously loaded notifications. Pass `error` alongside the last loaded `items` and `unreadCount` so they stay visible.

Select **Retry** in either example to try the fetch again. The button appears when you provide `onRetry`, which is called only when the user presses it.

<!-- example: panel-states -->

## Props

| Prop              | Type                                                                                                                  | Default  | Description                                                            |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------- |
| `inbox`           | [`NotificationInbox`](#notificationinbox)                                                                             | Required | The notifications and their operations, usually from your hook         |
| `viewAllHref`     | `string`                                                                                                              | -        | Your page that lists every notification. The link is hidden without it |
| `onOpenChange`    | `(open: boolean) => void`                                                                                             | -        | Called when the menu opens or closes                                   |
| `itemInteraction` | `{ type: "link"; href: (item: T) => string \| null \| undefined }` or `{ type: "click"; onClick: (item: T) => void }` | -        | Optional primary action; `T` is inferred from `inbox.items`.           |

### NotificationInbox

If `itemInteraction` needs extra fields from your app, keep them on the item and use `NotificationInbox<YourItem>` so the callback can access them.

| Field           | Type                              | Default  | Description                                                                          |
| --------------- | --------------------------------- | -------- | ------------------------------------------------------------------------------------ |
| `items`         | `readonly NotificationMenuItem[]` | Required | The latest notifications, in the order to show them                                  |
| `unreadCount`   | `number`                          | Required | Unread notifications in the whole inbox, not only in `items`. Shown as `99+` over 99 |
| `onMarkRead`    | `(id: string) => Promise<void>`   | Required | Marks one notification read. Must reject on failure                                  |
| `onMarkAllRead` | `() => Promise<void>`             | -        | Marks the whole inbox read. The button is hidden without it. Must reject on failure  |
| `onRetry`       | `() => void`                      | -        | Retries the failed fetch. The Retry button is hidden without it                      |
| `loading`       | `boolean`                         | `false`  | The list is being fetched                                                            |
| `error`         | `Error \| null`                   | -        | The last fetch failed. Keep passing the loaded items. The message itself isn't shown |

### NotificationMenuItem

| Field       | Type                     | Description                                                 |
| ----------- | ------------------------ | ----------------------------------------------------------- |
| `id`        | `string`                 | Passed to `onMarkRead`                                      |
| `title`     | `string`                 | Bold while unread                                           |
| `content`   | `ReactNode`              | Optional inline content below the title; no nested controls |
| `arrivedAt` | `Date \| string \| null` | Optional arrival timestamp as a `Date` or ISO 8601 string   |
| `readAt`    | `Date \| string \| null` | Empty while unread                                          |

## Behavior

- **Opening the menu doesn't fetch notifications or mark them read.** To fetch on open, use `onOpenChange`. Only choosing a notification or pressing "Mark all as read" marks notifications read.
- **Actions don't wait for the write.** Navigation and click callbacks run while `onMarkRead` is pending. If it rejects, a toast says so and the notification stays unread. Actions also work on already-read notifications without starting another write.
- **Link actions use native links.** A modified or middle click marks the notification read and leaves the menu open. `https://` URLs always open in a new tab, and a plain click on one closes the menu.
- **Missing or invalid URLs fall back to marking read.** If `itemInteraction.href(item)` doesn't return an app path or an `https://` URL, the item is a button that marks the notification read and keeps the menu open.
- **Menu labels and arrival times** follow the AppShell `locale`. Arrival dates also follow its `timeZone`. Localize any additional details you put in `content` in your app.

## Connecting a backend

Your app decides where notifications come from and how to fetch and update them. This example uses `useQuery` and `useMutation` with operations defined by your app. Adapt the operation and field names to your schema; `NotificationMenu` doesn't depend on GraphQL or any specific client.

```tsx
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "urql";
import type { NotificationInbox, NotificationMenuItem } from "@tailor-platform/app-shell";
import { InboxQuery, MarkAllReadMutation, MarkReadMutation } from "./notification-operations";

// Where choosing a notification leads: an app path or an `https://` URL.
type AppNotification = NotificationMenuItem & { destination?: string | null };

export function useAppInbox(): NotificationInbox<AppNotification> {
  const [{ data, fetching, error }, refetch] = useQuery({ query: InboxQuery });
  const [, markRead] = useMutation(MarkReadMutation);
  const [, markAllRead] = useMutation(MarkAllReadMutation);
  const refetchInbox = () => refetch({ requestPolicy: "network-only" });

  // Poll every minute while the tab is visible, and refetch when the user returns to it.
  useEffect(() => {
    const refetchIfVisible = () => {
      if (document.visibilityState === "visible") refetch({ requestPolicy: "network-only" });
    };
    const timer = window.setInterval(refetchIfVisible, 60_000);
    document.addEventListener("visibilitychange", refetchIfVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refetchIfVisible);
    };
  }, [refetch]);

  // Keep the last successful list and count if a refresh clears the query data.
  const latest = data?.notificationInbox;
  const [lastInbox, setLastInbox] = useState(latest);
  if (!error && latest && latest !== lastInbox) setLastInbox(latest);
  const inbox = error ? lastInbox : (latest ?? lastInbox);

  return {
    items: (inbox?.items ?? []).map((notification) => ({
      id: notification.id,
      title: notification.title,
      content: notification.summary,
      arrivedAt: notification.arrivedAt,
      readAt: notification.readAt,
      destination: notification.destination,
    })),
    unreadCount: inbox?.unreadCount ?? 0,
    loading: fetching,
    error,
    onRetry: refetchInbox,
    onMarkRead: async (id) => {
      const result = await markRead({ id });
      if (result.error) throw result.error;
      refetchInbox();
    },
    onMarkAllRead: async () => {
      const result = await markAllRead({});
      if (result.error) throw result.error;
      refetchInbox();
    },
  };
}
```

The query fetches both the list and the total unread count. If your data layer already polls or subscribes to updates, leave out the effect. The mutation callbacks reject on failure so the menu can show an error. After a successful write, refetch the list and unread count or update them in your cache, as the menu doesn't do it for you. If your backend doesn't support marking all notifications read, omit `onMarkAllRead`.

## Related

- [GlobalHeaderLayout](./global-header-layout.md) and [DefaultHeader](./default-header.md) - the headers that take `actions`
- [AppearanceSwitcher](./appearance-switcher.md) - the default header action
- [Toast](../patterns/interaction/toast.md) - brief feedback after an action
