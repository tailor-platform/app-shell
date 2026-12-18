import type { ReactNode } from "react";
import { GripVerticalIcon } from "lucide-react";
import { Table } from "@/components/table";
import { Text } from "@/components/text";
import {
  StatusContent,
  hasStatusContent,
  resolveStatusContent,
} from "@/components/internals/status-content";
import { useTimeZone } from "@/contexts/appshell-context";
import { cn } from "@/lib/utils";
import { LineItemsContext, useLineItemsContext } from "./line-items-context";
import { useLineItemsT } from "./i18n";
import { useLineItemsReorder } from "./use-line-items-reorder";
import { clientKeyOf } from "./document/identity";
import { getLineItemsEditing } from "./editing";
import {
  LineItemsDisplayCell,
  LineItemsEditableCell,
  useLineItemsCellRenderersByColumn,
} from "./line-items-cell";
import type { UseLineItemsReturn } from "./types";

export type LineItemsRootProps<T extends Record<string, unknown>> = {
  value: UseLineItemsReturn<T>;
  children: ReactNode;
  className?: string;
};

function Root<T extends Record<string, unknown>>({
  value,
  children,
  className,
}: LineItemsRootProps<T>) {
  return (
    <LineItemsContext.Provider value={value}>
      <div
        data-slot="line-items"
        aria-busy={value.isSaveLocked}
        className={cn(
          "astw:min-w-0 astw:overflow-clip astw:rounded-md astw:border astw:border-border astw:bg-card",
          className,
        )}
      >
        {children}
      </div>
    </LineItemsContext.Provider>
  );
}

export type LineItemsTableProps = {
  className?: string;
  /**
   * Content shown when there are no lines. Defaults to a localized message.
   * Strings use the default muted styling; other React nodes render unchanged.
   * Pass null to render no empty row.
   */
  emptyContent?: ReactNode;
  "aria-label"?: string;
};

function LineItemsTable({ className, emptyContent, "aria-label": label }: LineItemsTableProps) {
  const value = useLineItemsContext<Record<string, unknown>>("LineItems.Table");
  const { value: timeZone } = useTimeZone();
  const t = useLineItemsT();
  const reorder = useLineItemsReorder(value);
  const cellsByColumn = useLineItemsCellRenderersByColumn(value.columns, timeZone);
  const canReorderManually = value.reordering === "manual";
  return (
    <Table.Root data-slot="line-items-table" className={className}>
      <Table.Caption className="astw:sr-only">{label ?? t("title")}</Table.Caption>
      <Table.Header>
        <Table.Row>
          {canReorderManually && (
            <Table.Head scope="col" className="astw:w-0 astw:px-0 astw:first:pl-0">
              <Text.span className="astw:sr-only">{t("order")}</Text.span>
            </Table.Head>
          )}
          {cellsByColumn.map(({ column, id, align }) => {
            const headerProps = column.headerProps?.();
            return (
              <Table.Head
                key={id}
                data-col-key={id}
                scope="col"
                align={align}
                className={headerProps?.className}
                title={headerProps?.title}
                style={{
                  ...headerProps?.style,
                  ...(column.width !== undefined ? { width: column.width } : {}),
                }}
              >
                {column.label}
              </Table.Head>
            );
          })}
        </Table.Row>
      </Table.Header>
      <Table.Body {...reorder.bodyProps}>
        {value.lines.map((row, index) => (
          <Table.Row
            key={clientKeyOf(row)}
            {...reorder.getRowProps(index)}
            className="astw:data-dragging:opacity-40 astw:data-[drop-position=before]:[&>td]:shadow-[inset_0_2px_0_var(--primary)] astw:data-[drop-position=after]:[&>td]:shadow-[inset_0_-2px_0_var(--primary)]"
          >
            {canReorderManually && (
              <Table.Cell className="astw:w-0 astw:py-1.5 astw:px-0 astw:first:pl-0">
                {/* shortcut: native dragging is desktop-only, add pointer dragging if touch dragging is required. */}
                <button
                  type="button"
                  data-slot="line-items-reorder-handle"
                  aria-label={t("reorder", { line: index + 1 })}
                  title={t("dragToReorder")}
                  {...reorder.getHandleProps(index)}
                  className="astw:flex astw:size-6 astw:items-center astw:justify-center astw:rounded-sm astw:border-0 astw:bg-transparent astw:p-0 astw:cursor-grab astw:active:cursor-grabbing astw:text-muted-foreground astw:focus-visible:outline-2 astw:focus-visible:outline-ring astw:aria-disabled:cursor-default astw:aria-disabled:opacity-50"
                >
                  <GripVerticalIcon className="astw:size-4" aria-hidden="true" />
                </button>
              </Table.Cell>
            )}
            {cellsByColumn.map(
              ({ column, renderCell, id, align, renderDisplay, reserveIconSpace }) => {
                const edit = column.edit;
                const customCellProps = column.cellProps?.(row);
                const cellProps = {
                  align,
                  "data-col-key": id,
                  className: customCellProps?.className,
                  style: customCellProps?.style,
                  title: customCellProps?.title,
                };
                if (!edit || !renderCell || !(edit.canEdit?.(row) ?? true))
                  return (
                    <LineItemsDisplayCell
                      key={id}
                      {...cellProps}
                      reserveIconSpace={reserveIconSpace}
                    >
                      {renderDisplay(row, false)}
                    </LineItemsDisplayCell>
                  );
                return (
                  <LineItemsEditableCell
                    key={id}
                    row={row}
                    column={column}
                    edit={edit}
                    renderCell={renderCell}
                    index={index}
                    editing={getLineItemsEditing(value)}
                    display={renderDisplay(row, true)}
                    cellProps={cellProps}
                  />
                );
              },
            )}
          </Table.Row>
        ))}
        {value.lines.length === 0 &&
          hasStatusContent(resolveStatusContent(emptyContent, t("empty"))) && (
            <Table.Row>
              <Table.Cell
                colSpan={Math.max(1, cellsByColumn.length + (canReorderManually ? 1 : 0))}
              >
                <div
                  data-slot="line-items-empty"
                  className="astw:py-6 astw:text-center astw:text-body-sm"
                >
                  <StatusContent content={emptyContent} fallback={t("empty")} />
                </div>
              </Table.Cell>
            </Table.Row>
          )}
      </Table.Body>
    </Table.Root>
  );
}

Root.displayName = "LineItems.Root";
LineItemsTable.displayName = "LineItems.Table";
export const LineItems = { Root, Table: LineItemsTable };
