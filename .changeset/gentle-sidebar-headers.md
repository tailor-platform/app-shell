---
"@tailor-platform/app-shell": minor
---

Remove `hideHeader` from `DefaultSidebar`. Use `header={null}` to hide the whole row, including the stock toggle, or omit `header` to keep the default. `header={null}` no longer falls back to the built-in header.

```tsx
// Before
<SidebarLayout.DefaultSidebar hideHeader />

// After
<SidebarLayout.DefaultSidebar header={null} />
```

`GlobalHeaderLayout.DefaultSidebar` now renders a custom `header` above navigation without bringing back the stock title and toggle row. On tablets, custom sidebar headers appear in the open drawer, not in the collapsed icon rail.
