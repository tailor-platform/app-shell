---
"@tailor-platform/app-shell": major
---

Add `useDataTable({ rowInteraction })` to render a primary link or button as a right chevron in the pinned actions column, to the right of the optional secondary actions menu. Ordinary row clicks activate the same control using normal React event bubbling, without extra column interaction settings. Built-in controls and `edit` columns keep their clicks independent. Set `skipRowClick: true` to exclude an entire column's cells from the row shortcut without stopping event propagation, or stop propagation on a single custom control to keep the rest of its cell clickable. Primary controls remain independent of data-column layout. Tables using `rowInteraction` follow native Tab order while retaining editor confirmation and validation. Set `label` for the icon's tooltip and accessible name, with optional `getLabel` and `canApply` for per-row naming and eligibility.

```tsx
rowInteraction: {
  type: "link",
  label: "Open",
  getLabel: (row) => row.orderNumber,
  href: (row) => `/orders/${row.id}`,
}
```

For link rows, Cmd/Ctrl-click, Shift-click, and middle-click on ordinary row content open the primary destination in a new tab. The data-cell context menu also offers **Open row in new tab** for enabled link rows.

The existing `onClickRow` input remains supported with its previous propagation behavior, including built-in links and badge overflow, but is deprecated and cannot be combined with `rowInteraction`.

**Breaking for direct consumers of `UseDataTableReturn`:** The return value groups row activation under `rowActivation` instead of exposing separate `onClickRow` and `rowInteraction` fields. Replace `table.onClickRow` with `table.rowActivation?.type === "legacy" ? table.rowActivation.onClick : undefined`; other modes return the `RowInteraction` object directly. Apps that pass the hook's return value straight to `DataTable.Root` need no changes. The hook's input names and `useDataTableContext()` fields are unchanged.
