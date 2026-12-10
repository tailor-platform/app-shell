---
"@tailor-platform/app-shell": patch
---

`GlobalHeader`'s end padding now follows the main content area: 16px, and 32px from the `md` breakpoint with the default inset sidebar. The header actions now end on the same line as the page content instead of 16px to the right of it. The start padding stays at 16px, in line with the sidebar. With classic (non-overlay) scrollbars, the content area's reserved scrollbar gutter still adds its width on the page side.
