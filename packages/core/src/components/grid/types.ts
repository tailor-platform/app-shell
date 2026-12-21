import type * as React from "react";

// ============================================================================
// GRID TYPES
// ============================================================================

/**
 * Responsive breakpoints, aligned with Tailwind's default breakpoints.
 * `initial` is the base (mobile-first) value applied below the `sm` breakpoint.
 */
export type Breakpoint = "initial" | "sm" | "md" | "lg" | "xl" | "2xl";

/**
 * A value that can either be a single value applied at all breakpoints, or an
 * object keyed by breakpoint for responsive behavior.
 *
 * @example
 * ```tsx
 * columns={4}                          // same at every breakpoint
 * columns={{ initial: 1, md: 2, xl: 4 }} // responsive
 * ```
 */
export type Responsive<T> = T | Partial<Record<Breakpoint, T>>;

type NoBreakpoints = { [K in Breakpoint]?: never };

/** A breakpoint map of track counts or templates (`{ initial: 1, md: 3 }`). */
export type GridColumnsByBreakpoint = Partial<Record<Breakpoint, number | string>> & {
  max?: never;
  minWidth?: never;
};

/**
 * Up to `max` equal columns that step down as the grid's **own** width shrinks
 * (one below 400px, then up to 2 / 3 / 4 from 400 / 640 / 880px). Empty tracks
 * are kept, so a short row keeps its column width.
 */
export type GridColumnsMax = { max: 1 | 2 | 3 | 4; minWidth?: never } & NoBreakpoints;

/**
 * Auto-fit columns at least `minWidth` wide (a number is pixels, or any CSS
 * length such as `"16rem"`): shorthand for
 * `"repeat(auto-fit, minmax(<minWidth>, 1fr))"`. Empty tracks collapse, so a
 * short row stretches to fill the width.
 */
export type GridColumnsMinWidth = { minWidth: number | string; max?: never } & NoBreakpoints;

/** Every way to size the columns of a {@link Grid}. */
export type GridColumns =
  | number
  | string
  | GridColumnsByBreakpoint
  | GridColumnsMax
  | GridColumnsMinWidth;

/**
 * Props for the {@link Grid} component.
 *
 * `Grid` is a generic, presentational CSS-Grid container. It does not assume
 * any data shape — children flow into the tracks defined by `columns`/`rows`.
 */
export interface GridProps extends React.ComponentProps<"div"> {
  /**
   * Column tracks. Pick one sizing strategy:
   * - a number: that many equal columns (`repeat(n, minmax(0, 1fr))`)
   * - a string: a verbatim `grid-template-columns` value (`"280px 1fr"`)
   * - a breakpoint map (`{ initial: 1, md: 3 }`): reflow by viewport width
   * - `{ max }`: up to `max` columns that reflow by the grid's **own** width,
   *   so the same markup fits a page, a dialog or a sheet. The grid renders
   *   inside a wrapper element that is the `@container` and receives `ref`,
   *   `className`, `style` and native props, so a width set there drives the
   *   reflow. Switching between `{ max }` and another strategy at runtime
   *   remounts the cells, so pick one per Grid. Auto-placed numeric
   *   `Grid.Item` spans clamp to the columns shown, and fields stretch to
   *   their cell.
   * - `{ minWidth }`: auto-fit columns at least that wide
   */
  columns?: GridColumns;
  /**
   * Row tracks. A number creates that many equal rows
   * (`repeat(n, minmax(0, 1fr))`); a string is used verbatim as a
   * `grid-template-rows` value. Responsive.
   */
  rows?: Responsive<number | string>;
  /**
   * Gap between rows and columns, in spacing-scale units (`4` = `1rem`).
   * Defaults to `3` (12px). Responsive.
   */
  gap?: Responsive<number>;
  /** Horizontal (column) gap override, in spacing-scale units. Responsive. */
  gapX?: Responsive<number>;
  /** Vertical (row) gap override, in spacing-scale units. Responsive. */
  gapY?: Responsive<number>;
  /**
   * Container-responsive columns: show **at most** this many equal columns and
   * step down to one as the grid's own container narrows (≥880px → 4,
   * ≥640px → 3, ≥400px → 2). Unlike `columns`, the thresholds follow the
   * container width, not the viewport, so the same markup reflows inside a
   * page, a dialog or a sheet.
   *
   * Tracks are fixed per container size, so a short row keeps its column
   * width instead of stretching. The grid renders inside a wrapper element
   * that is the `@container`.
   *
   * Numeric (non-responsive) `Grid.Item` `colSpan`s are clamped to the columns
   * currently shown: `colSpan={3}` covers 1, 2 or 3 columns, never creating
   * an implicit column. **Overrides `columns` and `minChildWidth`** when set.
   */
  maxColumns?: 1 | 2 | 3 | 4;
  /**
   * Auto-fit columns: each child is at least this wide and as many as fit are
   * placed per row (`repeat(auto-fit, minmax(w, 1fr))`). A number is treated as
   * pixels. **Overrides `columns`** when set, unless `columns` is `{ max }` or
   * `{ minWidth }`.
   *
   * @deprecated Use `columns={{ minWidth }}` instead; it behaves the same.
   */
  minChildWidth?: number | string;
  /** `grid-auto-flow` direction. */
  flow?: "row" | "column" | "dense" | "row-dense" | "column-dense";
  /** `align-items` — block-axis alignment of children within their tracks. */
  align?: "start" | "center" | "end" | "stretch" | "baseline";
  /** `justify-content` — inline-axis distribution of tracks within the grid. */
  justify?: "start" | "center" | "end" | "between" | "around" | "evenly";
}

/**
 * Props for {@link Grid.Item} — a grid cell that spans or is placed explicitly.
 *
 * Only needed when a child must span multiple tracks or be positioned; plain
 * children render in a single cell without it.
 */
export interface GridItemProps extends React.ComponentProps<"div"> {
  /** Number of columns to span, or `"full"` to span all columns. Responsive. */
  colSpan?: Responsive<number | "full">;
  /** Number of rows to span, or `"full"` to span all rows. Responsive. */
  rowSpan?: Responsive<number | "full">;
  /** 1-based column line to start at (`grid-column-start`). Responsive. */
  colStart?: Responsive<number>;
  /** 1-based column line to end at (`grid-column-end`). Responsive. */
  colEnd?: Responsive<number>;
}
