---
"@tailor-platform/app-shell": patch
---

Fix relative dates in `DescriptionCard` (`dateFormat: "relative"`) so singular values read correctly, such as "1 minute ago" instead of "1 minutes ago". They now use the browser's own wording for the AppShell locale, so some other text changes too: "Yesterday" is "yesterday", "In 3 days" is "in 3 days", and "5分前" is "5 分前". Update any tests that match the old text.
