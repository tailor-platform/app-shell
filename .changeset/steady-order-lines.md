---
"@tailor-platform/app-shell": minor
---

Add LineItems for editing and reordering a document's rows. Inspect net changes with `getChanges()`, or prepare all cell drafts for a caller-owned save with `commitChanges()`.

```tsx
const prepared = await lines.commitChanges();
if (prepared.status !== "ready") return;
try {
  lines.reset(await saveLines(prepared.changes));
} finally {
  prepared.finish();
}
```
