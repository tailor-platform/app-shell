---
"@tailor-platform/app-shell": minor
---

`Grid` `columns` takes two new sizing strategies, `{ max }` and `{ minWidth }`, and `minChildWidth` is deprecated.

`columns={{ max }}` (`1 | 2 | 3 | 4`) shows up to that many equal columns that reflow by the grid's **own** width instead of the viewport, so the same markup fits a page, a `Dialog` or a `Sheet`. It shows fewer below 880, 640 and 400px of the grid's width and keeps empty tracks.

```tsx
<Grid columns={{ max: 2 }} gapX={6} gapY={4}>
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

In this mode, auto-placed numeric `Grid.Item` spans clamp to the columns shown (items with `colStart` or `colEnd` keep normal placement), a `Field.Root` in the grid stretches its control to the cell width, and the grid renders inside a `<div data-slot="grid-container">`.

`columns={{ minWidth }}` (a number in pixels or a CSS length such as `"16rem"`) is shorthand for `columns="repeat(auto-fit, minmax(<minWidth>, 1fr))"`. TypeScript rejects mixed strategies such as `{ max: 3, md: 2 }`.

`minChildWidth` is deprecated in favour of `columns={{ minWidth }}` and keeps working as before:

```tsx
// Before
<Grid minChildWidth={240} />
// After
<Grid columns={{ minWidth: 240 }} />
```
