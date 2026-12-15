---
"@tailor-platform/app-shell": minor
---

Add `maxWidth` to `Layout` to centre a page and cap its width, header included, so forms and other reading-width pages don't stretch across wide screens.

```tsx
<Layout maxWidth="lg">
  <Layout.Header title="New purchase order" />
  <Layout.Column>…</Layout.Column>
</Layout>
```

`maxWidth` is `"md" | "lg" | "xl"` (48, 64 or 80rem). Without it, `Layout` stays full width.
