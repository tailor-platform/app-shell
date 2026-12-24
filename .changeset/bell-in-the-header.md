---
"@tailor-platform/app-shell": minor
---

Add `NotificationMenu`, a header bell with an unread count that opens a panel of the latest notifications. Choosing one marks it read and goes to its `href`. Your app supplies the data and operations from any backend as one `inbox`, which the exported `NotificationInbox` type describes. `inbox.onRefresh` is called every minute, on return to the tab and when the menu opens, so new notifications appear without a reload.

```tsx
import {
  AppearanceSwitcher,
  GlobalHeaderLayout,
  NotificationMenu,
} from "@tailor-platform/app-shell";

<GlobalHeaderLayout.DefaultHeader
  actions={[
    <NotificationMenu key="notifications" inbox={inbox} viewAllHref="/notifications" />,
    <AppearanceSwitcher key="appearance" />,
  ]}
/>;
```
