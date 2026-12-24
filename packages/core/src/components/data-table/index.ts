// DataTable compound component
export { DataTable, type DataTablePaginationProps, type DataTableRootProps } from "./data-table";

export { CellEditError } from "@/components/internals/table-core/cell-edit-error";
export { useDataTable } from "./use-data-table";
export { useDataTableContext, type DataTableContextValue } from "./context";

// Field helpers
export { createColumnHelper } from "./field-helpers";

// Types — DataTable-specific
export type {
  BadgeCellEditOptions,
  BadgeCellOptions,
  BadgeVariant,
  CellEditState,
  Column,
  ColumnBase,
  ColumnCellType,
  ColumnTypeBranch,
  HeaderRenderContext,
  FooterRenderContext,
  DataTableData,
  DataTableFilterConfig,
  DataTableTreeRow,
  DateCellEditOptions,
  DateCellOptions,
  DateTimeDraft,
  LinkCellOptions,
  MetadataFieldOptions,
  MoneyCellOptions,
  NumberCellEditOptions,
  NumberCellOptions,
  DataTableAction,
  RowAction,
  RowInteraction,
  RowSelectionOptions,
  TextCellEditOptions,
  SelectionAction,
  SelectionActionHelpers,
  SubRowsOptions,
  HierarchyColumn,
  UseDataTableOptions,
  UseDataTableReturn,
} from "./types";
