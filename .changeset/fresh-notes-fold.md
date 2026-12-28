---
"@tailor-platform/app-shell": minor
---

Add `MarkdownRenderer` and `useMarkdownRenderer` for themed Markdown display with a responsive table of contents. Customize rendering and named blocks (`:::name` or `::name[text]`) through the hook while keeping layout styling on the component.

```tsx
import { MarkdownRenderer, useMarkdownRenderer } from "@tailor-platform/app-shell";

function ReleaseNotes({ source }: { source: string }) {
  const value = useMarkdownRenderer({ source });
  return <MarkdownRenderer value={value} />;
}
```
