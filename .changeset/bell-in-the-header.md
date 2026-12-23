---
"@tailor-platform/app-shell": minor
---

Add `NotificationMenu`, a header bell with an unread count that opens a panel of the latest notifications. Choosing one marks it read and goes to its `href`. Your app supplies the data from any backend, and `onRefresh` is called every minute, on return to the tab and when the menu opens, so new notifications appear without a reload.

```tsx
import {
  AppearanceSwitcher,
  GlobalHeaderLayout,
  NotificationMenu,
} from "@tailor-platform/app-shell";

<GlobalHeaderLayout.DefaultHeader
  actions={[
    <NotificationMenu
      key="notifications"
      items={items}
      unreadCount={unreadCount}
      onRefresh={refetch}
      onMarkRead={markRead}
      viewAllHref="/notifications"
    />,
    <AppearanceSwitcher key="appearance" />,
  ]}
/>;
```
