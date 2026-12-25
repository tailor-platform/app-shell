---
"@tailor-platform/app-shell": patch
---

Keep Inter and Noto Sans JP as separate WOFF2 assets instead of embedding them in the precompiled stylesheet. The existing `@tailor-platform/app-shell/styles` import still loads both fonts, but browsers can fetch only the subsets needed by the page.
