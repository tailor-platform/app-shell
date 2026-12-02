import { useContext, useMemo, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Table } from "@/components/table";
import { Checkbox } from "@/components/checkbox";
import type { HeaderRenderContext } from "./types";
import {
  DataTableContext,
  PinMeasureContext,
  hasTreeColumn,
  selectionInTreeColumn,
} from "./context";
import { DataTableHeaderContextMenu } from "./context-menu";
import { useDataTableT } from "./i18n";
import { updateSortStates } from "./sort-state";
import {
  selectionCellBase,
  treeCellPadding,
  SELECTION_KEY,
  EXPAND_WIDTH,
  EXPAND_KEY,
  ACTIONS_WIDTH,
  ACTIONS_KEY,
  buildColumnKeys,
  computePinLayout,
  pinCellProps,
  resolveAlign,
} from "./column-layout";

function nextSortDirection(current: string | undefined): "Asc" | "Desc" | undefined {
  if (current === "Asc") return "Desc";
  if (current === "Desc") return undefined;
  return "Asc";
}

function renderDefaultHeader(
  content: ReactNode,
  ctx: HeaderRenderContext,
  align: "left" | "right",
  edges?: { bleedLeft?: boolean; bleedRight?: boolean },
): ReactNode {
  if (!ctx.sortable) return content;

  return (
    <button
      type="button"
      onClick={ctx.activateSort}
      className={cn(
        "astw:group/sort astw:flex astw:h-10 astw:w-full astw:cursor-pointer astw:select-none astw:items-center astw:gap-1 astw:border-0 astw:bg-transparent astw:-mx-2 astw:p-0 astw:px-2 astw:text-inherit astw:outline-none astw:focus-visible:ring-ring/50 astw:focus-visible:ring-[3px]",
        edges?.bleedLeft && "astw:-ml-6 astw:pl-6",
        edges?.bleedRight && "astw:-mr-6 astw:pr-6",
        align === "right" ? "astw:justify-end astw:text-right" : "astw:text-left",
      )}
    >
      {content}
      {/* Always rendered on sortable headers so applying a sort doesn't widen
          the column. Secondary keys are dimmed; their order is listed in
          DataTable.SortSettings. */}
      <SortIndicator
        direction={ctx.sortDirection}
        secondary={ctx.sortIndex !== undefined && ctx.sortIndex > 1}
      />
    </button>
  );
}

/** @internal */
function DataTableHeaders({ className: headerClassName }: { className?: string }) {
  const ctx = useContext(DataTableContext);
  if (!ctx) {
    throw new Error("<DataTable.Headers> must be used within <DataTable.Root>");
  }
  const {
    columns: allColumns,
    visibleColumns: columns,
    hierarchyColumn,
    pinnedColumns,
    sortStates,
    sortMultiple,
    onSortStatesChange,
    rowActions,
    setPin,
    toggleRowSelection,
    selectAllRows,
    deselectAllRows,
    clearSelection,
    isAllSelected,
    isIndeterminate,
    rowExpansion,
    treeColumnKey,
  } = ctx;
  const t = useDataTableT();
  const widths = useContext(PinMeasureContext);
  const hasSelection = !!toggleRowSelection && !selectionInTreeColumn(ctx);
  const besideTree = hasTreeColumn(ctx);
  const hasExpand = !!rowExpansion;
  const hasRowActions = !!(rowActions && rowActions.length > 0);
  // With propagating sub-rows, select-all sits in the tree column's header,
  // lined up with the rows' checkboxes.
  const selectAllInTree = selectionInTreeColumn(ctx);
  const selectAllCheckbox = (
    <Checkbox
      checked={isAllSelected}
      indeterminate={isIndeterminate}
      onCheckedChange={(checked) => {
        if (checked) {
          selectAllRows?.();
        } else {
          // Page-scoped, so rows selected on other pages survive.
          // Hand-built contexts that predate it fall back to clearing.
          (deselectAllRows ?? clearSelection)?.();
        }
      }}
      aria-label={t("selectAll")}
    />
  );
  const columnKeys = useMemo(
    () => buildColumnKeys(allColumns, hierarchyColumn),
    [allColumns, hierarchyColumn],
  );
  const { ordered, keys, placements, selection, expand, actions } = useMemo(
    () =>
      computePinLayout(columns, pinnedColumns, {
        hasSelection,
        hasExpand,
        hasRowActions,
        widths,
        columnKeys,
      }),
    [columns, pinnedColumns, hasSelection, hasExpand, hasRowActions, widths, columnKeys],
  );
  const sortCount = sortStates.length;
  const primarySortColumn = ordered.find((col) => col.sort?.field === sortStates[0]?.field);

  return (
    // Sticky within the DataTable.Table scroll container so column headers
    // stay visible while rows scroll beneath. bg-card keeps rows from showing
    // through; the inset shadow re-draws the bottom border, which Chrome drops
    // from sticky rows under `border-collapse: collapse`.
    <Table.Header
      data-slot="data-table-header"
      className={cn(
        "astw:sticky astw:top-0 astw:z-10 astw:bg-card",
        "astw:shadow-[inset_0_-1px_0_0_var(--border)] astw:[&_tr]:border-b-0",
        headerClassName,
      )}
    >
      <Table.Row className="astw:group">
        {hasSelection &&
          (() => {
            const { style, className } = pinCellProps(
              selection,
              selectionCellBase(besideTree),
              "header",
            );
            return (
              <Table.Head data-col-key={SELECTION_KEY} style={style} className={className}>
                {selectAllCheckbox}
              </Table.Head>
            );
          })()}
        {hasExpand &&
          (() => {
            const { style, className } = pinCellProps(
              expand,
              { style: { width: EXPAND_WIDTH } },
              "header",
            );
            return (
              <Table.Head data-col-key={EXPAND_KEY} style={style} className={className}>
                <span className="astw:sr-only">{t("expandColumnHeader")}</span>
              </Table.Head>
            );
          })()}
        {ordered?.map((col, index) => {
          const key = keys.get(col) as string;
          const isTreeColumn = besideTree && key === treeColumnKey;
          const label = col.label;
          const sortField = col.sort?.field;
          const sortStateIndex = sortStates.findIndex((s) => s.field === sortField);
          const currentSort = sortStates[sortStateIndex];
          const isSortable = !!sortField && !!onSortStatesChange;
          const ariaSort =
            currentSort && (currentSort.direction === "Asc" ? "ascending" : "descending");

          const changeSortDirection = (direction: "Asc" | "Desc" | undefined) => {
            if (!sortField || !onSortStatesChange) return;
            onSortStatesChange(updateSortStates(sortStates, sortField, direction, sortMultiple));
          };
          const activateSort = () => changeSortDirection(nextSortDirection(currentSort?.direction));

          const headerContext: HeaderRenderContext = isSortable
            ? {
                label,
                sortable: true,
                sortDirection: currentSort?.direction,
                sortIndex: sortStateIndex >= 0 ? sortStateIndex + 1 : undefined,
                sortCount,
                activateSort,
              }
            : { label, sortable: false };

          const customHeaderProps = col.headerProps?.(headerContext);
          const align = resolveAlign(col);
          const content = col.header
            ? col.header(headerContext)
            : renderDefaultHeader(label, headerContext, align, {
                bleedLeft: !hasSelection && !hasExpand && !isTreeColumn && index === 0,
                bleedRight: !hasRowActions && index === ordered.length - 1,
              });

          const { style, className } = pinCellProps(
            placements.get(col),
            {
              style: {
                ...customHeaderProps?.style,
                ...(col.width ? { width: col.width } : {}),
              },
              className: cn(
                align === "right" && "astw:text-right",
                isTreeColumn && treeCellPadding(!hasSelection),
              ),
            },
            "header",
          );
          return (
            <Table.Head
              key={key}
              data-col-key={key}
              aria-sort={isSortable && col === primarySortColumn ? ariaSort : undefined}
              title={customHeaderProps?.title}
              style={style}
              className={cn(className, customHeaderProps?.className)}
            >
              {isTreeColumn ? (
                // The caret's space, then select-all, line up with the rows'
                // carets and checkboxes beneath.
                <div className="astw:flex astw:items-center astw:gap-2">
                  <span className="astw:size-5 astw:shrink-0" aria-hidden />
                  {selectAllInTree ? selectAllCheckbox : null}
                  {/* No pin or sort menu: the feature owns this column's place. */}
                  <div className="astw:min-w-0 astw:flex-1">{content}</div>
                </div>
              ) : (
                <DataTableHeaderContextMenu
                  align={align}
                  column={col}
                  columnKey={key}
                  pinnedColumns={pinnedColumns}
                  setPin={setPin}
                  sortDirection={currentSort?.direction}
                  onSortDirectionChange={isSortable ? changeSortDirection : undefined}
                >
                  {content}
                </DataTableHeaderContextMenu>
              )}
            </Table.Head>
          );
        })}
        {hasRowActions &&
          (() => {
            const { style, className } = pinCellProps(
              actions,
              { style: { width: ACTIONS_WIDTH }, className: "astw:pr-2!" },
              "header",
            );
            return (
              <Table.Head data-col-key={ACTIONS_KEY} style={style} className={className}>
                <span className="astw:sr-only">{t("actionsHeader")}</span>
              </Table.Head>
            );
          })()}
      </Table.Row>
    </Table.Header>
  );
}
DataTableHeaders.displayName = "DataTable.Headers";

const SORTED_CARET = {
  Asc: "M4.1 4.4Q5 3.1 5.9 4.4L9 9Q9.7 10.2 8.4 10.2H1.6Q.3 10.2 1 9Z",
  Desc: "M4.1 9.6Q5 10.9 5.9 9.6L9 5Q9.7 3.8 8.4 3.8H1.6Q.3 3.8 1 5Z",
} as const;

/**
 * Sort marker beside a sortable header label. Unsorted, stacked up/down carets
 * in a faint gray that strengthen on hover or focus, marking the column as
 * sortable. Sorted, a single larger caret pointing in the sort direction: the
 * foreground color for the primary key, the unsorted gray for secondary keys.
 *
 * @internal
 */
function SortIndicator({
  direction,
  secondary,
}: {
  direction?: "Asc" | "Desc";
  secondary?: boolean;
}) {
  // Fill-only triangles with the corners rounded in the path itself. Every
  // state shares one box so sorting doesn't change the header's width.
  return (
    <svg
      data-slot="data-table-sort-indicator"
      data-direction={direction?.toLowerCase()}
      data-secondary={direction && secondary ? "" : undefined}
      viewBox="0 0 10 14"
      className={cn(
        "astw:ml-0.5 astw:h-3.5 astw:w-2.5 astw:shrink-0",
        direction && !secondary ? "astw:fill-foreground" : "astw:fill-muted-foreground",
        (!direction || secondary) && "astw:opacity-40",
        !direction &&
          "astw:transition-opacity astw:group-hover/sort:opacity-100 astw:group-focus-visible/sort:opacity-100",
      )}
      aria-hidden
    >
      {direction ? (
        <path d={SORTED_CARET[direction]} />
      ) : (
        <>
          <path d="M4.2 1.4Q5 .3 5.8 1.4L8.1 4.6Q8.7 5.5 7.6 5.5H2.4Q1.3 5.5 1.9 4.6Z" />
          <path d="M4.2 12.6Q5 13.7 5.8 12.6L8.1 9.4Q8.7 8.5 7.6 8.5H2.4Q1.3 8.5 1.9 9.4Z" />
        </>
      )}
    </svg>
  );
}

export { DataTableHeaders };
