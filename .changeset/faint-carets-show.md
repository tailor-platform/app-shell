---
"@tailor-platform/app-shell": patch
---

DataTable's built-in header now shows a faint sort caret on every sortable column, which gets stronger on hover and keyboard focus, so you can tell sortable columns from non-sortable ones without clicking. In a multi-sort, secondary keys show their direction dimmed so the primary key stands out, and `DataTable.SortSettings` shows their order. Custom `header(ctx)` renderers are unaffected.
