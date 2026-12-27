---
"@tailor-platform/app-shell": patch
---

Components no longer set a margin on their own root, so a parent's `gap` spaces them. `Table.Caption` uses top padding instead of a top margin. `SidebarSeparator` and `ItemList.Separator` keep their space above and below the line as their own padding and draw the line inside it. The rendered spacing does not change.
