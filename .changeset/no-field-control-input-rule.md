---
"@tailor-platform/eslint-plugin-app-shell": minor
---

Add the `no-field-control-input` rule. It reports `<Field.Control render={<Input />} />`, which AppShell 1.25.0 deprecates now that `Input` connects to `Field.Root` by itself. It is not in `recommended`: enable it after upgrading AppShell.
