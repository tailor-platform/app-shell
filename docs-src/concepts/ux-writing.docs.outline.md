---
kind: prose
slug: ux-writing
title: UX Writing
description: What on-screen text should hold — labels, values, states and actions — with before/after examples for headings, descriptions, units and placeholders
---

# UX Writing

On-screen text in an ERP screen is labels, values, states and actions. Anything else is text the user has to read past to get to the data.

Check each line in two steps. First, is it a label, a value, a state or an action? If not, leave it out. Second, would it still be true on any other screen? If so, add the value from this screen (a count, a name, a date) or leave it out. An empty `description` is the default, not a gap to fill.

## Rules

### A description or footer holds a value

`Card.Header`, `Dialog`, `Sheet`, `Alert` and toasts all take a description. Use it for a count, a date, a threshold, an ID or a consequence. Don't use it to explain the title.

```tsx
// Before
<Card.Header title="Line items" description="The items on this order." />
<Sheet.Title>Settings</Sheet.Title>
<Sheet.Description>Manage your preferences.</Sheet.Description>

// After
<Card.Header title="Line items" description="12 items" />
<Sheet.Title>Settings</Sheet.Title>
```

A confirm dialog is the main place a sentence earns its spot, because it states what happens next:

```tsx
<Dialog.Title>Delete order ORD-1024?</Dialog.Title>
<Dialog.Description>Its 3 line items are deleted too. This can't be undone.</Dialog.Description>
```

`MetricCard`'s `description="vs last month"` is fine for the same reason: it qualifies the comparison value next to it.

### Use brackets in a heading only for a unit or a glossary term

```tsx
// Before
<Card.Header title="Open orders (orders not yet shipped)" />

// After
<Card.Header title="Open orders" />
<Table.Head align="right">Weight (kg)</Table.Head>
<Table.Head>Lead time (LT)</Table.Head>
```

### Use the fieldset legend as the section title

Remove the duplicate heading, not the label that names the form group.
`Card.Header` does not label a separate `Fieldset.Root`.

```tsx
// Before
<Card.Root>
  <Card.Header title="Shipping address" />
  <Card.Content>
    <Fieldset.Root>
      <Fieldset.Legend>Shipping address</Fieldset.Legend>
      {/* Address fields */}
    </Fieldset.Root>
  </Card.Content>
</Card.Root>

// After
<Card.Root>
  <Card.Content>
    <Fieldset.Root>
      <Fieldset.Legend>Shipping address</Fieldset.Legend>
      {/* Address fields */}
    </Fieldset.Root>
  </Card.Content>
</Card.Root>
```

If the card header needs to stay, keep a visually hidden legend. See
[Fieldset accessibility](../components/form.md#fieldset-accessibility).

### Put a unit in one place

Choose the column header, the chart axis or the input label, and leave the unit off every value under it.

```tsx
// Before
<Table.Head>Weight</Table.Head>
<Table.Cell>12 kg</Table.Cell>
<Table.Cell>8 kg</Table.Cell>

// After
<Table.Head align="right">Weight (kg)</Table.Head>
<Table.Cell align="right">12</Table.Cell>
<Table.Cell align="right">8</Table.Cell>
```

### Don't use a placeholder to explain a field

A placeholder disappears as soon as the user types, and it's easy to mistake for a value. The label names the field. A rule the user needs while typing, such as a format, goes in `Field.Description`.

```tsx
// Before
<Field.Label>Customer name</Field.Label>
<Field.Control placeholder="Enter the customer's name" />

// After
<Field.Label>Customer name</Field.Label>
<Field.Control />

<Field.Label>SKU</Field.Label>
<Field.Control />
<Field.Description>Format: ABC-1234</Field.Description>
```

A disabled or read-only field never needs a placeholder. If it has no value, leave it empty: a read-only control still submits, so a `—` in it would be saved. Showing `—` for a missing value belongs on a display surface: `DescriptionCard` does it by default.

A search box with no visible label is the exception. Its placeholder says what it searches (`Search orders`), and it still needs an `aria-label`.

## Related

- [`i18n/labels`](../patterns/i18n/labels.md): every string above goes through the app's label catalog.
- [Styling & theming](./styling-theming.md) → Typography: which `Text` role each kind of text uses.
