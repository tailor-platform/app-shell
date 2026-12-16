---
"@tailor-platform/app-shell": minor
---

Add a brand scale and brand colour roles. A palette now sets its brand colour as `--primitive-brand-{1..12}` and `--primitive-brand-contrast`. The new `--brand-{surface,surface-hover,border,solid,solid-hover,text,contrast,indicator}` roles read its steps and are available as `brand-*` utilities. `--primary` and `--primary-foreground` are aliases of `--brand-solid` and `--brand-contrast`.

The secondary `Button` reads `brand-surface`, `brand-text` and `brand-surface-hover`. `--secondary` and `--secondary-foreground` are deprecated aliases of `--brand-surface` and `--brand-text`.

The `neutral` fills of `Badge`, `Alert` and the `Combobox` chips now read the gray scale instead of `--secondary`, `--muted` and `--accent`. The default palette looks the same. In `bloom` and `cream`, the neutral Badge and Alert become gray, and the secondary Button uses the indigo brand scale. A theme that sets `--primary` directly keeps working. A theme that sets only `--secondary` no longer changes the secondary Button: set the brand scale, or `--brand-surface` and `--brand-text`.
