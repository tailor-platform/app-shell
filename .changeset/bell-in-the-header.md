---
"@tailor-platform/app-shell": minor
---

Add `NotificationMenu`, a header bell with an unread count that opens a panel of the latest notifications. Items have a title and optional inline React content. Choosing one marks it read and can follow a link or run a callback when you supply `itemInteraction`. A failed refresh keeps previously loaded notifications visible and explains that they may be out of date.

AppShell doesn't fetch notifications. Write a hook in your app that loads them from your backend and returns a `NotificationInbox`, then pass its result as `inbox`:

```tsx
import {
  AppearanceSwitcher,
  GlobalHeaderLayout,
  NotificationMenu,
} from "@tailor-platform/app-shell";
// Your own hook, not part of AppShell. Its items include a `destination` field.
import { useAppInbox } from "./use-app-inbox";

function AppHeader() {
  const inbox = useAppInbox();
  return (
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
  );
}
```

`NotificationInbox` is exported as a type. It holds the notifications, the unread count and the operations, such as `onMarkRead`. Your app controls polling and updates the inbox after read mutations. Include `onRetry` to show a Retry button after a failed fetch. The `NotificationMenu` docs describe the inbox contract and have a complete example hook, including polling.
