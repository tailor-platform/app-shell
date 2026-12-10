---
"@tailor-platform/app-shell": patch
---

Components no longer set a margin on their own root, so a parent's `gap` or a consumer's `className` is the only thing that spaces them. `Tabs.Root` is now a vertical flex container with an 8px gap, and `Tabs.Panel` drops its `mt-2`. `Table.Caption` uses top padding instead of a top margin. `SidebarSeparator` and `ItemList.Separator` keep their space above and below the line as their own padding and draw the line inside it. The AI chat disclosure and chain-of-thought panels use top padding instead of a top margin. The rendered spacing does not change, except where a consumer's `Tabs.Root` sets its own `gap`: the panel no longer adds 8px on top of it.
