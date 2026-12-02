---
"@tailor-platform/app-shell": patch
---

DataTable's built-in header now shows a faint up/down caret pair on every unsorted sortable column, which gets stronger on hover and keyboard focus, so you can tell sortable columns from non-sortable ones without clicking. A sorted column shows a single larger caret pointing in the sort direction. In a multi-sort, the primary key's caret uses the foreground color and secondary keys use the faint gray, and `DataTable.SortSettings` shows their order. Custom `header(ctx)` renderers are unaffected.
