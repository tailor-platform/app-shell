---
"@tailor-platform/app-shell": patch
---

Move the space between sibling elements to the 4px scale. Gaps and margins of 2, 6 and 10px between siblings become 4, 8 and 12px: capsule `Tabs` (2 to 4px), `Toolbar.Group` (6 to 8px), breadcrumb items (6 to 8px, and 10 to 12px from the `sm` breakpoint), sidebar header and icon-rail flyout items, AI chat actions, suggestions, history groups and list items, `FilterRail` controls, DataTable filter editors, the selection bar separators, the column settings footer, and the command palette search prefix. Elements move by 2px. Spacing inside a component, such as between an icon and its label, does not change.
