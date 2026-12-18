---
kind: code-backed
slug: grid
title: Grid
description: Generic CSS-Grid layout primitive for equal or custom-width columns with responsive reflow, auto-fit, and spanning
sources:
  - packages/core/src/components/grid/**
---

# Grid

`Grid` is a generic, presentational layout primitive built on CSS Grid. It arranges arbitrary children into equal or custom-width columns, with gap control, responsive reflow, auto-fit sizing, and optional cell spanning via `Grid.Item`. It makes no assumptions about your data — children simply flow into the tracks you define.

> **Grid vs. Layout:** Use [`Layout`](./layout.md) for top-level **page scaffolding** (header + fixed-width sidebars + main content). Use `Grid` for **content grids** within a page — KPI cards, galleries, field groups, dashboards. They are complementary; reach for `Grid` whenever you just need "arrange these N things into columns."

## Import

```tsx
import { Grid } from "@tailor-platform/app-shell";
```

The examples below also import `Card` and `Text` from `@tailor-platform/app-shell`.

## Basic Usage

<!-- example: basic-usage -->

Plain children occupy a single cell. Wrap a child in `Grid.Item` only when it needs to span multiple tracks or be placed explicitly.

## Sub-components

| Sub-component | Description                                                            |
| ------------- | ---------------------------------------------------------------------- |
| `Grid`        | The grid container — defines columns, rows, gap, and alignment         |
| `Grid.Item`   | An optional cell that spans multiple columns/rows or is placed by line |

## Props

### Grid Props

| Prop            | Type                                                                          | Default    | Description                                                                                                                                                                   |
| --------------- | ----------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`       | `number \| string \| Responsive<number \| string> \| { max } \| { minWidth }` | -          | Column sizing: a count, a verbatim `grid-template-columns`, a breakpoint map, `{ max }` (container-based) or `{ minWidth }` (auto-fit). See [Sizing columns](#sizing-columns) |
| `rows`          | `number \| string \| Responsive<number \| string>`                            | -          | Same shape as `columns`, for `grid-template-rows`                                                                                                                             |
| `gap`           | `number \| Responsive<number>`                                                | `3` (12px) | Gap between rows and columns, in spacing-scale units (`4` → `1rem`)                                                                                                           |
| `gapX`          | `number \| Responsive<number>`                                                | -          | Horizontal (column) gap override                                                                                                                                              |
| `gapY`          | `number \| Responsive<number>`                                                | -          | Vertical (row) gap override                                                                                                                                                   |
| `minChildWidth` | `number \| string`                                                            | -          | **(Deprecated)** Use `columns={{ minWidth }}`; behaves the same and overrides a plain `columns`                                                                               |
| `flow`          | `"row" \| "column" \| "dense" \| "row-dense" \| "column-dense"`               | `"row"`    | `grid-auto-flow` — placement direction and dense packing                                                                                                                      |
| `align`         | `"start" \| "center" \| "end" \| "stretch" \| "baseline"`                     | -          | `align-items` — block-axis alignment of items within their tracks                                                                                                             |
| `justify`       | `"start" \| "center" \| "end" \| "between" \| "around" \| "evenly"`           | -          | `justify-content` — inline-axis distribution of tracks within the grid                                                                                                        |
| `className`     | `string`                                                                      | -          | Additional CSS classes                                                                                                                                                        |
| `children`      | `React.ReactNode`                                                             | -          | Grid items (any elements, or `Grid.Item`)                                                                                                                                     |

All standard HTML `<div>` props are also accepted.

### Grid.Item Props

| Prop        | Type                                               | Default | Description                                           |
| ----------- | -------------------------------------------------- | ------- | ----------------------------------------------------- |
| `colSpan`   | `number \| "full" \| Responsive<number \| "full">` | -       | Columns to span, or `"full"` for all columns          |
| `rowSpan`   | `number \| "full" \| Responsive<number \| "full">` | -       | Rows to span, or `"full"` for all rows                |
| `colStart`  | `number \| Responsive<number>`                     | -       | 1-based column line to start at (`grid-column-start`) |
| `colEnd`    | `number \| Responsive<number>`                     | -       | 1-based column line to end at (`grid-column-end`)     |
| `className` | `string`                                           | -       | Additional CSS classes                                |
| `children`  | `React.ReactNode`                                  | -       | Cell content                                          |

All standard HTML `<div>` props are also accepted.

## Responsive values

`columns`, `rows`, `gap`, `gapX`, `gapY`, and every `Grid.Item` prop accept either a single value (applied at all breakpoints) or a breakpoint object. Breakpoints align with Tailwind: `initial` (base), `sm`, `md`, `lg`, `xl`, `2xl`.

<!-- example: responsive-values -->

## Sizing columns

`columns` takes one sizing strategy. TypeScript rejects mixing them (for example `{ max: 3, md: 2 }`).

| `columns`               | Columns                                                           | Reflows by           |
| ----------------------- | ----------------------------------------------------------------- | -------------------- |
| `3`                     | That many equal columns                                           | —                    |
| `"280px 1fr"`           | Custom tracks (verbatim `grid-template-columns`)                  | —                    |
| `{ initial: 1, md: 3 }` | Per breakpoint                                                    | Viewport width       |
| `{ max: 3 }`            | Up to 3 equal columns; empty tracks are kept                      | The grid's own width |
| `{ minWidth: 240 }`     | As many columns at least 240px wide as fit; empty tracks collapse | The grid's own width |

<!-- example: column-sizing -->

`{ minWidth }` accepts a number (pixels) or a CSS length such as `"16rem"`; it is shorthand for `columns="repeat(auto-fit, minmax(240px, 1fr))"`. It replaces the deprecated `minChildWidth` prop, which still works.

## Container-based columns

`columns={{ max }}` sizes the grid by **its own width**, not the viewport. That is what a form or a field group needs: the same grid shows two columns on a page, two in a large dialog and one in a small one, without breakpoint props.

<!-- example: max-columns -->

| Grid width      | Columns shown |
| --------------- | ------------- |
| under 400px     | 1             |
| 400px and wider | up to 2       |
| 640px and wider | up to 3       |
| 880px and wider | up to 4       |

`max` (`1 | 2 | 3 | 4`) is the most the grid ever shows; it steps down below each width. In this mode:

- **Spans clamp to the columns shown.** An auto-placed `Grid.Item colSpan={2}` covers both columns of a two-column grid and the only column of a one-column grid, so nothing overflows. `colSpan="full"` always covers the whole row. An item with `colStart` or `colEnd` keeps normal CSS Grid placement and isn't clamped. Responsive `colSpan` objects aren't clamped either; use a plain number.
- **Fields fill their cell.** A `Field.Root` placed directly in the grid (or in a `Grid.Item`) stretches its control to the cell width, so a `Select` or `Combobox` lines up with the inputs beside it.
- **The grid renders a wrapper.** It is a `<div data-slot="grid-container">` that the width is measured from; it takes the full width of its parent. `ref`, `className`, `style` and other native props (`id`, `hidden`, `data-*`, ARIA attributes, event handlers) go on this wrapper, so a width, margins or a placement class (such as `col-span-2` in a parent grid) size the area the columns follow.
- **Pick one `columns` strategy per Grid.** Switching between `{ max }` and another strategy at runtime adds or removes the wrapper, so React remounts the cells and they lose their state (typed text in uncontrolled inputs, focus).

## Spanning with Grid.Item

<!-- example: spanning -->

## Alignment

`align` aligns items within their row (visible when row height exceeds the item), `justify` distributes the columns when they are narrower than the container (e.g. fixed-width tracks), and `flow` controls placement order:

<!-- example: alignment -->

> **Note:** `justify` only has a visible effect when the tracks do not fill the container. With fluid `columns={n}` (which uses `1fr` tracks) the columns always fill the width, so `justify` is a no-op — use fixed-width tracks to distribute columns. Likewise, `flow="…-dense"` only differs from the default when items span multiple cells and leave gaps to backfill.

### Auto-placement

Compare row-wise and column-wise placement, then see `row-dense` move tile 3 into the gap left by the two wide tiles. Dense packing can change the visual order, but not the DOM order.

<!-- example: auto-placement -->

## Examples

### Grid playground

Switch to Auto-fit to try `columns={{ minWidth }}`, or Fixed width to see `justify` distribute the tracks. The code preview reflects the current settings.

<!-- example: grid-playground -->

### Responsive KPI grid

```tsx
<Grid columns={{ initial: 1, sm: 2, lg: 4 }} gap={4}>
  {metrics.map((m) => (
    <MetricCard key={m.id} title={m.label} value={m.value} />
  ))}
</Grid>
```

### Auto-fitting card gallery

```tsx
<Grid columns={{ minWidth: 240 }} gap={6}>
  {products.map((p) => (
    <Card.Root key={p.sku}>
      <Card.Header title={p.name} description={p.sku} />
    </Card.Root>
  ))}
</Grid>
```

### Sidebar + content (custom widths)

<!-- example: sidebar-content -->

### Dashboard with a featured panel

<!-- example: featured-panel -->

## Styling

`Grid` is a presentational primitive: it renders a single `<div data-slot="grid">`, wrapped in a `<div data-slot="grid-container">` when `columns` is `{ max }`, and `<div data-slot="grid-item">` for cells, styled with the library's internal `astw:`-prefixed utilities. Dynamic templates are applied via CSS custom properties, so arbitrary column counts and responsive values work without extra configuration. Pass `className` (**plain** utilities — see [Styling AppShell components](../concepts/styling-theming.md#styling-appshell-components)) or `style` to extend. Use `columns` and `gap` for the grid itself.

## Related Components

- [Layout](./layout.md) - Page-level scaffold (header + sidebars + main)
- [Card](./card.md) - Common child of a grid cell
- [Form](./form.md) - `Field` and `Fieldset`, laid out with `columns={{ max }}`
- [MetricCard](./metric-card.md) - KPI cards for dashboard grids
