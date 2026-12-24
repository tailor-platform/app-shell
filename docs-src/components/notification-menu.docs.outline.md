---
kind: code-backed
slug: notification-menu
title: NotificationMenu
description: Header bell with an unread count that opens a panel of the latest notifications
sources:
  - packages/core/src/components/notification-menu/**
---

# NotificationMenu

`NotificationMenu` is a bell button for the header `actions`. It shows how many notifications are unread and opens a panel of the latest ones. Choosing a notification marks it read and goes to the page it is about.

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

| Prop           | Type                                      | Default  | Description                                                            |
| -------------- | ----------------------------------------- | -------- | ---------------------------------------------------------------------- |
| `inbox`        | [`NotificationInbox`](#notificationinbox) | Required | The notifications and their operations, usually from your hook         |
| `viewAllHref`  | `string`                                  | -        | Your page that lists every notification. The link is hidden without it |
| `onOpenChange` | `(open: boolean) => void`                 | -        | Called when the menu opens or closes                                   |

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

| Field       | Type                                | Description                                                                 |
| ----------- | ----------------------------------- | --------------------------------------------------------------------------- |
| `id`        | `string`                            | Passed to `onMarkRead`                                                      |
| `title`     | `string`                            | Bold while unread                                                           |
| `body`      | `string \| null`                    | Optional plain text, cut after two lines. Markdown and HTML aren't rendered |
| `arrivedAt` | `Date \| string`                    | A `Date` or an ISO 8601 string. Shown as relative time for a week           |
| `readAt`    | `Date \| string \| null`            | Empty while unread                                                          |
| `severity`  | `"info" \| "warning" \| "critical"` | Optional badge                                                              |
| `href`      | `string \| null`                    | Where a click leads: an app path or an `https://` URL                       |

## Behavior

- **Opening the menu marks nothing read.** Only choosing a notification or pressing "Mark all as read" does.
- **Navigation doesn't wait for the write.** The menu closes and the page changes at once, while `onMarkRead` runs. If it rejects, a toast says so and the notification stays unread.
- **Items with an `href` are links.** A modified or middle click opens one in a new tab, marks it read and leaves the menu open. `https://` URLs always open in a new tab, and a plain click on one closes the menu.
- **An `href` that isn't an app path or an `https://` URL is ignored**, because it often comes from stored data. The item is then a button that marks the notification read and keeps the menu open, the same as an item with no `href`.
- **Labels and times** follow the AppShell `locale` and `timeZone`. English and Japanese are built in.

## Connecting a backend

Map your records to `NotificationMenuItem` in one hook that returns a `NotificationInbox`. AppShell exports the type, so TypeScript checks the hook where you declare it. The hook's name, arguments and data fetching are up to you. The field names follow the Tailor Platform notification service where the two overlap.

| `NotificationMenu` | erp-kit notification module              | Tailor Platform notification service    |
| ------------------ | ---------------------------------------- | --------------------------------------- |
| `title`            | `subject`                                | `title`                                 |
| `body`             | `body`                                   | `bodyMarkdown`, converted to plain text |
| `arrivedAt`        | `createdAt`                              | `arrivedAt`                             |
| `readAt`           | `readAt`                                 | `readAt`                                |
| `severity`         | -                                        | `severity`                              |
| `href`             | No standard field; your resolver adds it | `actions[0].url`, or your detail page   |
| `unreadCount`      | Returned by `listInboxNotifications`     | `CountMyUnreadNotifications`            |
| `onMarkRead`       | `markNotificationAsRead`                 | `MarkMyNotificationsRead`               |
| `onMarkAllRead`    | `markAllNotificationsAsRead`             | Not available; leave it out             |

### Notifications from your application (erp-kit)

Use the erp-kit notification module for events in your own app, such as an approval request. This hook assumes your backend exposes the module through resolvers with these names; adjust them to yours.

```tsx
import { useState } from "react";
import { useMutation, useQuery } from "urql";
import type { NotificationInbox } from "@tailor-platform/app-shell";

export function useAppInbox(): NotificationInbox {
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
      body: notification.body,
      arrivedAt: notification.createdAt,
      readAt: notification.readAt,
      href: notification.deepLinkUrl, // a field your resolver adds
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

### Notifications from Tailor Platform

The platform notification service carries messages from Tailor Platform to platform users, such as maintenance notices. It doesn't carry your application's own events. Its timestamps are protobuf `Timestamp` messages, and its unread count is a separate call.

```tsx
import { timestampDate } from "@bufbuild/protobuf/wkt";
import type { NotificationMenuItem } from "@tailor-platform/app-shell";
// Types generated from the platform API.
import { NotificationSeverity, type Notification } from "./gen/notification_resource_pb";

const SEVERITY: Partial<Record<NotificationSeverity, NotificationMenuItem["severity"]>> = {
  [NotificationSeverity.INFO]: "info",
  [NotificationSeverity.WARNING]: "warning",
  [NotificationSeverity.CRITICAL]: "critical",
};

export function toMenuItem(notification: Notification): NotificationMenuItem | null {
  const arrivedAt = notification.arrivedAt ?? notification.createdAt;
  if (!arrivedAt) return null;
  return {
    id: notification.id,
    title: notification.title,
    body: markdownToPlainText(notification.bodyMarkdown), // your helper
    arrivedAt: timestampDate(arrivedAt),
    readAt: notification.readAt && timestampDate(notification.readAt),
    severity: SEVERITY[notification.severity],
    href: notification.actions[0]?.url,
  };
}
```

`MarkMyNotificationsRead` takes a list, so call it with `{ notificationIds: [id] }`.

## Related

- [GlobalHeaderLayout](./global-header-layout.md) and [DefaultHeader](./default-header.md) - the headers that take `actions`
- [AppearanceSwitcher](./appearance-switcher.md) - the default header action
- [Toast](../patterns/interaction/toast.md) - brief feedback after an action
