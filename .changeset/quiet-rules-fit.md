---
"@tailor-platform/eslint-plugin-app-shell": patch
---

Fix the `recommended` preset's types so it can be used in `defineConfig({ extends: [recommended] })` without an `as OxlintConfig` cast. The enabled rules and their severities are unchanged.
