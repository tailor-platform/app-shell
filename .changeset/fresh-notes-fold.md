---
"@tailor-platform/app-shell": minor
---

Add `Markdown` to display Markdown with AppShell typography and tables. Use `components` to replace supported elements and `directives` to render named blocks such as `[!NOTE]`.

```tsx
import { Markdown } from "@tailor-platform/app-shell";

<Markdown>{"## Release notes\n\n> [!NOTE]\n> Review the changes before upgrading."}</Markdown>;
```
