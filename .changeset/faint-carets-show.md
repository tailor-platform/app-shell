---
"@tailor-platform/app-shell": patch
---

DataTable's built-in header now shows a faint sort caret on every sortable column, which gets stronger on hover and keyboard focus, so you can tell sortable columns from non-sortable ones without clicking. Only the primary sort key shows a direction. Secondary keys of a multi-sort keep the unsorted look in the header, and `DataTable.SortSettings` shows their order. Custom `header(ctx)` renderers are unaffected.
