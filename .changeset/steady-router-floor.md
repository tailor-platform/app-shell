---
"@tailor-platform/app-shell": patch
---

Require React Router 8.5.1 or later in the 8.x series so new installs avoid three high-severity vulnerabilities.
Keep the current route mounted when only the AppShell layout or toast defaults change.
