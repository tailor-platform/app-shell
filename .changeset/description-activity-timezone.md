---
"@tailor-platform/app-shell": patch
---

`DescriptionCard` date fields, `ActivityCard` timestamps and day groups, and `DataTable` cells that hold a raw `Date` now follow `<AppShell timeZone>`. Before, they used the browser's timezone, so an app that set `timeZone` could show the same instant on different dates in different components. A date-only `DescriptionCard` value such as `"2026-03-21"` now shows that day in every timezone, as `DataTable` does. Otherwise nothing changes when `timeZone` isn't set.
