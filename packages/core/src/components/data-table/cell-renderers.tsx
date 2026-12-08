import type { MouseEventHandler, ReactNode } from "react";
import {
  createValueRenderer,
  type ValueRenderer,
  type ValueRendererContext,
} from "@/components/internals/table-core";
import { optionLabel, resolveBadgeOptions } from "./cell-values";
import type { Column } from "./types";

/**
 * Read the raw cell value for a column. Used by the built-in `type`
 * renderers and by `truncate`'s tooltip so they share one precedence
 * rule: explicit `accessor` wins, otherwise fall back to `row[col.id]`
 * when `id` is set.
 *
 * @internal
 */
export function getCellValue<TRow extends Record<string, unknown>>(
  row: TRow,
  col: Column<TRow>,
): unknown {
  if (col.accessor) return col.accessor(row);
  if (col.id) return row[col.id];
  return undefined;
}

/** Bind DataTable's choice-label and editable-link policies before rendering rows. */
export function createTypedValueRenderer<TRow extends Record<string, unknown>>(
  col: Column<TRow>,
  context: ValueRendererContext,
  options?: { linkAsText?: boolean; onControlClick?: MouseEventHandler<HTMLElement> },
): ValueRenderer<TRow> {
  const rendererContext = options?.onControlClick
    ? { ...context, onControlClick: options.onControlClick }
    : context;
  switch (col.type) {
    case "badge": {
      const choices = col.edit
        ? resolveBadgeOptions(col.edit.options, col.typeOptions, col.filter)
        : undefined;
      return createValueRenderer(col, {
        ...rendererContext,
        resolveBadgeLabel: choices ? (item) => String(optionLabel(choices, item)) : undefined,
      });
    }
    case "link":
    case "text": {
      const descriptor =
        col.type === "link" && options?.linkAsText ? ({ type: "text" } as const) : col;
      const renderValue = createValueRenderer(descriptor, rendererContext);
      return (value, row) => renderValue(optionLabel(col.edit?.options, value), row);
    }
    default:
      return createValueRenderer(col, rendererContext);
  }
}

/**
 * Prepare a column's built-in renderer once and reuse it across rows.
 * Callers should prefer `col.render` when it is defined.
 *
 * @internal
 */
export function createTypedCellRenderer<TRow extends Record<string, unknown>>(
  col: Column<TRow>,
  timeZone: string,
  options?: { linkAsText?: boolean; onControlClick?: MouseEventHandler<HTMLElement> },
): (row: TRow) => ReactNode {
  const renderValue = createTypedValueRenderer(col, { timeZone }, options);
  return (row) => renderValue(getCellValue(row, col), row);
}

/**
 * Render the consumer's current value with the column's built-in renderer.
 * Editable cells pass `linkAsText` because an editable link is an input,
 * not a navigation target.
 *
 * @internal
 */
export function renderTypedValue<TRow extends Record<string, unknown>>(
  row: TRow,
  col: Column<TRow>,
  value: unknown,
  options?: {
    linkAsText?: boolean;
    timeZone?: string;
    onControlClick?: MouseEventHandler<HTMLElement>;
  },
): ReactNode {
  return createTypedValueRenderer(
    col,
    { timeZone: options?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone },
    options,
  )(value, row);
}
