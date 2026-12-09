---
"@tailor-platform/app-shell": minor
---

`Field.Label` takes `required` to show a required marker (`*`) after the label.

```tsx
<Field.Root name="supplier">
  <Field.Label required>Supplier</Field.Label>
  <Field.Control required />
</Field.Root>
```

The marker is visual only and hidden from screen readers. Keep `required` on the control too: that is what validation checks and what is announced.
