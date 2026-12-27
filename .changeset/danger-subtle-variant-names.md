---
"@tailor-platform/app-shell": minor
---

Add variant names that use the same words as the colour roles. `Button` adds `danger` and `subtle`. `Badge` adds `danger`, `subtle-danger` and `outline-danger`. `Alert` adds `danger`. `ActionPanel` actions and `DataTable` row and selection actions accept `variant: "danger"`.

The old names (`Button` `destructive` and `secondary`, the `Badge` and `Alert` `error` names, and `variant: "destructive"` on actions) keep working and render the same. They are deprecated and will be removed in the next major.

```tsx
// Before
<Button variant="destructive">Delete</Button>
<Button variant="secondary">Export</Button>
<Badge variant="subtle-error">Rejected</Badge>

// After
<Button variant="danger">Delete</Button>
<Button variant="subtle">Export</Button>
<Badge variant="subtle-danger">Rejected</Badge>
```

`Button variant="subtle"` reads `--neutral-solid` and `--neutral-contrast`, the same roles as the `neutral` `Badge`. `variant="secondary"` still reads `--secondary`. The two look the same unless a theme sets these tokens to different colours. See the [migration guide](https://github.com/tailor-platform/app-shell/blob/main/docs/migrations.md#1240-variants-named-danger-and-subtle-old-names-are-deprecated).
