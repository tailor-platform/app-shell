import { useContext, useMemo, type ReactNode } from "react";
import { Table } from "@/components/table";
import {
  DataTableContext,
  PinMeasureContext,
  hasTreeColumn,
  selectionInTreeColumn,
} from "./context";
import { buildColumnKeys, computePinLayout } from "./column-layout";
import { StatusContent } from "@/components/internals/status-content";
import { DataTableLoaderRows, DataTableStatusRow } from "./status-rows";
import { DataTableRows } from "./rows";
import { useDataTableT } from "./i18n";

// Fallback row count when no pageSize is configured (static / uncontrolled tables)
const DEFAULT_ROWS = 5;

/** @internal */
function DataTableBody({
  className,
  emptyContent,
  errorContent,
}: {
  className?: string;
  emptyContent?: ReactNode;
  errorContent?: ReactNode;
}) {
  const ctx = useContext(DataTableContext);
  if (!ctx) {
    throw new Error("<DataTable.Body> must be used within <DataTable.Root>");
  }
  const {
    columns: allColumns,
    visibleColumns: columns,
    hierarchyColumn,
    pinnedColumns,
    rows,
    loading,
    error,
    rowActivation,
    rowActions,
    hasActionsColumn,
    isRowSelected,
    toggleRowSelection,
    pageSize,
    rowExpansion,
    isRowExpanded,
    toggleRowExpansion,
    visibleRows,
    treeColumnKey,
    toggleSubRows,
    getRowCheckState,
  } = ctx;
  const t = useDataTableT();
  const widths = useContext(PinMeasureContext);
  // The selection column; with propagating sub-rows the checkboxes move into the tree column.
  const hasSelection = !!toggleRowSelection && !selectionInTreeColumn(ctx);
  const besideTree = hasTreeColumn(ctx);
  const hasExpand = !!rowExpansion;
  const totalColSpan =
    (columns?.length ?? 1) +
    (hasActionsColumn ? 1 : 0) +
    (hasSelection ? 1 : 0) +
    (hasExpand ? 1 : 0);
  const rowCount = pageSize > 0 ? pageSize : DEFAULT_ROWS;
  const columnKeys = useMemo(
    () => buildColumnKeys(allColumns, hierarchyColumn),
    [allColumns, hierarchyColumn],
  );
  const pinLayout = useMemo(
    () =>
      computePinLayout(columns, pinnedColumns, {
        hasSelection,
        hasExpand,
        hasActionsColumn,
        widths,
        columnKeys,
      }),
    [columns, pinnedColumns, hasSelection, hasExpand, hasActionsColumn, widths, columnKeys],
  );
  const tableBodyProps = {
    "data-slot": "data-table-body",
    className,
  };
  if (loading) {
    return (
      <Table.Body {...tableBodyProps}>
        <DataTableLoaderRows
          rowCount={rowCount}
          pinLayout={pinLayout}
          hasSelection={hasSelection}
          besideTree={besideTree}
          hasExpand={hasExpand}
          hasActionsColumn={hasActionsColumn}
        />
      </Table.Body>
    );
  }

  if (error) {
    return (
      <Table.Body {...tableBodyProps}>
        <DataTableStatusRow totalColSpan={totalColSpan} state="error">
          <StatusContent
            content={errorContent}
            fallback={`${t("errorPrefix")} ${error.message}`}
            tone="danger"
          />
        </DataTableStatusRow>
      </Table.Body>
    );
  }

  if (!rows || rows.length === 0) {
    return (
      <Table.Body {...tableBodyProps}>
        <DataTableStatusRow totalColSpan={totalColSpan} state="empty">
          <StatusContent content={emptyContent} fallback={t("noData")} />
        </DataTableStatusRow>
      </Table.Body>
    );
  }

  return (
    <Table.Body {...tableBodyProps}>
      <DataTableRows
        rows={rows}
        pinLayout={pinLayout}
        hasSelection={hasSelection}
        hasActionsColumn={hasActionsColumn}
        isRowSelected={isRowSelected}
        toggleRowSelection={toggleRowSelection}
        rowActions={rowActions}
        rowActivation={rowActivation}
        totalColSpan={totalColSpan}
        rowExpansion={rowExpansion}
        isRowExpanded={isRowExpanded}
        toggleRowExpansion={toggleRowExpansion}
        treeRows={besideTree ? visibleRows : undefined}
        treeColumnKey={treeColumnKey}
        toggleSubRows={toggleSubRows}
        selectionInTree={selectionInTreeColumn(ctx)}
        getRowCheckState={getRowCheckState}
      />
    </Table.Body>
  );
}
DataTableBody.displayName = "DataTable.Body";

export { DataTableBody };
