---
"@tailor-platform/app-shell": minor
---

Add `maxColumns` to `Grid` for columns that reflow by the grid's own width instead of the viewport, so the same markup fits a page, a `Dialog` or a `Sheet`.

```tsx
<Grid maxColumns={2} gapX={6} gapY={4}>
  <Field.Root name="supplier">
    <Field.Label>Supplier</Field.Label>
    <Combobox items={suppliers} />
  </Field.Root>
  <Grid.Item colSpan="full">
    <Field.Root name="notes">
      <Field.Label>Notes</Field.Label>
      <Textarea />
    </Field.Root>
  </Grid.Item>
</Grid>
```

`maxColumns` (`1 | 2 | 3 | 4`) is the most columns the grid shows; it shows fewer below 880, 640 and 400px of its own width, and overrides `columns` and `minChildWidth` when set. In this mode numeric `Grid.Item` spans clamp to the columns shown, and a `Field.Root` placed in the grid stretches its control to the cell width. The grid renders inside a `<div data-slot="grid-container">`. Grids without `maxColumns` are unchanged.
