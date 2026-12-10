---
"@tailor-platform/app-shell": patch
---

Shrink the published stylesheet from 7.2 MB to about 130 KB. The Inter and Noto Sans JP fonts were embedded in `app-shell-core.css` as base64, so every app downloaded all 123 font files on first load. `@tailor-platform/app-shell/styles` now loads them from `dist/fonts/` as separate files, and browsers fetch only the subsets a page uses. A typical English page now loads one Inter file. Apps that import `@tailor-platform/app-shell/styles` need no changes.
