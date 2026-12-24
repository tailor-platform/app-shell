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

The component doesn't fetch anything. Your app supplies the notifications from any backend, and `NotificationMenu` decides when to ask for them again. For brief feedback on something the user just did, use a [toast](../patterns/interaction/toast.md) instead.

## Import

```tsx
import { NotificationMenu } from "@tailor-platform/app-shell";
```

## Basic Usage

Pass it to the `actions` of [`GlobalHeaderLayout.DefaultHeader`](./global-header-layout.md) or [`SidebarLayout.DefaultHeader`](./default-header.md). `actions` replaces the whole right-hand cluster, so include `AppearanceSwitcher` to keep it.

<!-- example: basic-usage -->

In an app, one hook usually holds the queries and mutations. You write this hook in your app; AppShell doesn't provide one. Pass what it returns as `inbox`:

```tsx
function AppLayout() {
  const inbox = useAppInbox(); // your hook, see "Connecting a backend"

  return (
    <GlobalHeaderLayout
      header={
        <GlobalHeaderLayout.DefaultHeader
          actions={[
            <NotificationMenu key="notifications" inbox={inbox} viewAllHref="/notifications" />,
            <AppearanceSwitcher key="appearance" />,
          ]}
        />
      }
    />
  );
}
```

## Item content and actions

Supply a `title` and optional `content` below it. Use plain text or inline React content such as a badge or a `<time>` element. The menu doesn't prescribe which details to show or truncate the content. Don't put links, buttons, or other controls inside it: the row is already a link or button.

Use `itemInteraction` to decide what choosing an item does. Use `type: "link"` for navigation so keyboard activation and browser link shortcuts work normally. Use `type: "click"` for a non-navigation action, such as opening a detail dialog:

```tsx
<NotificationMenu
  inbox={inbox}
  itemInteraction={{ type: "click", onClick: (item) => openDetails(item.id) }}
/>
```

The menu closes when running the callback. If it opens an overlay, move focus into that overlay and return it to the bell when the overlay closes. If you omit `itemInteraction`, choosing an unread notification just marks it read and leaves the menu open.

## Showing new notifications

Include `onRefresh` in the inbox, and notifications that arrive after the page loads appear without a reload. It should refetch both the list and the unread count. `NotificationMenu` calls it:

- every 60 seconds while the browser tab is visible (change this with `refreshInterval`)
- when the user returns to the tab
- when the menu opens
- when the user presses Retry
- after a notification, or all of them, is marked read

In this example a notification arrives on every refresh, and `refreshInterval` is 5 seconds so you can watch the count change.

<!-- example: arriving-notifications -->

Leave `onRefresh` out if your data layer already polls or receives pushed updates. The menu shows whatever `items` and `unreadCount` you pass. `refreshInterval: false` turns off only the timer.

New arrivals change the count and the list. They don't show a toast.

## Loading, empty and error states

The spinner and the empty message appear only when there are no items. If a refresh fails, the error appears above the items you pass.

Keep passing the last loaded `items` and `unreadCount` when a refresh fails. Otherwise the list empties and the bell looks as if nothing is unread. Some clients, such as urql, clear their data on an error; the [erp-kit hook](#notifications-from-your-application-erp-kit) shows how to keep it.

<!-- example: panel-states -->

## Props

| Prop              | Type                                                                                                                  | Default  | Description                                                            |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------- |
| `inbox`           | [`NotificationInbox`](#notificationinbox)                                                                             | Required | The notifications and their operations, usually from your hook         |
| `viewAllHref`     | `string`                                                                                                              | -        | Your page that lists every notification. The link is hidden without it |
| `onOpenChange`    | `(open: boolean) => void`                                                                                             | -        | Called when the menu opens or closes                                   |
| `itemInteraction` | `{ type: "link"; href: (item: T) => string \| null \| undefined }` or `{ type: "click"; onClick: (item: T) => void }` | -        | Optional primary action; `T` is inferred from `inbox.items`.           |

### NotificationInbox

| Field             | Type                              | Default  | Description                                                                          |
| ----------------- | --------------------------------- | -------- | ------------------------------------------------------------------------------------ |
| `items`           | `readonly NotificationMenuItem[]` | Required | The latest notifications, in the order to show them                                  |
| `unreadCount`     | `number`                          | Required | Unread notifications in the whole inbox, not only in `items`. Shown as `99+` over 99 |
| `onMarkRead`      | `(id: string) => Promise<void>`   | Required | Marks one notification read. Must reject on failure                                  |
| `onMarkAllRead`   | `() => Promise<void>`             | -        | Marks the whole inbox read. The button is hidden without it. Must reject on failure  |
| `onRefresh`       | `() => void`                      | -        | Refetches the list and the count                                                     |
| `refreshInterval` | `number \| false`                 | `60000`  | Milliseconds between refreshes, or `false` for no timer                              |
| `loading`         | `boolean`                         | `false`  | The list is being fetched                                                            |
| `error`           | `Error \| null`                   | -        | The last fetch failed. Keep passing the loaded items. The message itself isn't shown |

### NotificationMenuItem

| Field     | Type                     | Description                                                 |
| --------- | ------------------------ | ----------------------------------------------------------- |
| `id`      | `string`                 | Passed to `onMarkRead`                                      |
| `title`   | `string`                 | Bold while unread                                           |
| `content` | `ReactNode`              | Optional inline content below the title; no nested controls |
| `readAt`  | `Date \| string \| null` | Empty while unread                                          |

## Behavior

- **Opening the menu marks nothing read.** Only choosing a notification or pressing "Mark all as read" does.
- **Actions don't wait for the write.** Navigation and click callbacks run while `onMarkRead` is pending. If it rejects, a toast says so and the notification stays unread. Actions also work on already-read notifications without starting another write.
- **Link actions use native links.** A modified or middle click marks the notification read and leaves the menu open. `https://` URLs always open in a new tab, and a plain click on one closes the menu.
- **Missing or invalid URLs fall back to marking read.** If `itemInteraction.href(item)` doesn't return an app path or an `https://` URL, the item is a button that marks the notification read and keeps the menu open.
- **Menu labels** follow the AppShell `locale`. English and Japanese are built in. Localize any dates or other details you put in `content` in your app.

## Connecting a backend

Map your records to `NotificationMenuItem` in one hook that returns a `NotificationInbox`. If `itemInteraction` needs fields from your backend, keep them on the item and use `NotificationInbox<YourItem>` so the callback can access them. The hook's name, arguments and data fetching are up to you.

| `NotificationMenu`     | erp-kit notification module              | Tailor Platform notification service                                             |
| ---------------------- | ---------------------------------------- | -------------------------------------------------------------------------------- |
| `title`                | `subject`                                | `title`                                                                          |
| `content`              | `body`                                   | `bodyMarkdown`, converted to plain text or rendered as safe inline React content |
| `readAt`               | `readAt`                                 | `readAt`                                                                         |
| `itemInteraction.href` | No standard field; your resolver adds it | `actions[0].url`, or your detail page                                            |
| `unreadCount`          | Returned by `listInboxNotifications`     | `CountMyUnreadNotifications`                                                     |
| `onMarkRead`           | `markNotificationAsRead`                 | `MarkMyNotificationsRead`                                                        |
| `onMarkAllRead`        | `markAllNotificationsAsRead`             | Not available; leave it out                                                      |

### Notifications from your application (erp-kit)

Use the erp-kit notification module for events in your own app, such as an approval request. This hook assumes your backend exposes the module through resolvers with these names; adjust them to yours.

```tsx
import { useState } from "react";
import { useMutation, useQuery } from "urql";
import type { NotificationInbox, NotificationMenuItem } from "@tailor-platform/app-shell";

type InboxItem = NotificationMenuItem & { destination?: string | null };

export function useAppInbox(): NotificationInbox<InboxItem> {
  const [{ data, fetching, error }, refetch] = useQuery({ query: InboxQuery });
  const [, markRead] = useMutation(MarkReadMutation);
  const [, markAllRead] = useMutation(MarkAllReadMutation);

  // urql clears `data` when a refresh fails, so keep the last inbox that loaded.
  const latest = data?.listInboxNotifications;
  const [inbox, setInbox] = useState(latest);
  if (latest && latest !== inbox) setInbox(latest);

  return {
    items: (inbox?.items ?? []).map((notification) => ({
      id: notification.id,
      title: notification.subject,
      content: notification.body,
      readAt: notification.readAt,
      destination: notification.deepLinkUrl, // a field your resolver adds
    })),
    unreadCount: inbox?.unreadCount ?? 0,
    loading: fetching,
    error,
    onRefresh: () => refetch({ requestPolicy: "network-only" }),
    onMarkRead: async (id) => {
      const result = await markRead({ notificationId: id });
      // urql resolves with the error instead of rejecting.
      if (result.error) throw result.error;
    },
    onMarkAllRead: async () => {
      const result = await markAllRead({});
      if (result.error) throw result.error;
    },
  };
}
```

Pass `itemInteraction={{ type: "link", href: (item) => item.destination }}` to use the destination.

### Notifications from Tailor Platform

The platform notification service carries messages from Tailor Platform to platform users, such as maintenance notices. It doesn't carry your application's own events. Its timestamps are protobuf `Timestamp` messages, and its unread count is a separate call.

```tsx
import { timestampDate } from "@bufbuild/protobuf/wkt";
import type { NotificationMenuItem } from "@tailor-platform/app-shell";
// Types generated from the platform API.
import type { Notification } from "./gen/notification_resource_pb";

type InboxItem = NotificationMenuItem & { destination?: string };

export function toMenuItem(notification: Notification): InboxItem {
  return {
    id: notification.id,
    title: notification.title,
    content: markdownToPlainText(notification.bodyMarkdown), // your helper
    readAt: notification.readAt && timestampDate(notification.readAt),
    destination: notification.actions[0]?.url,
  };
}
```

`MarkMyNotificationsRead` takes a list, so call it with `{ notificationIds: [id] }`.

## Related

- [GlobalHeaderLayout](./global-header-layout.md) and [DefaultHeader](./default-header.md) - the headers that take `actions`
- [AppearanceSwitcher](./appearance-switcher.md) - the default header action
- [Toast](../patterns/interaction/toast.md) - brief feedback after an action
