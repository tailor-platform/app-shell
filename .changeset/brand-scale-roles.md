---
"@tailor-platform/app-shell": minor
---

Add a brand scale and brand colour roles. A palette now sets its brand colour as `--primitive-brand-{1..12}` and `--primitive-brand-contrast`. The new `--brand-{surface,surface-hover,border,solid,solid-hover,text,contrast,indicator}` roles read its steps and are available as `brand-*` utilities. `--primary` and `--primary-foreground` are aliases of `--brand-solid` and `--brand-contrast`.

The secondary `Button` reads `brand-surface`, `brand-text` and `brand-surface-hover`. `--secondary` and `--secondary-foreground` are deprecated aliases of `--brand-surface` and `--brand-text`.

Each palette also sets a 12-step neutral scale, `--primitive-neutral-{1..12}`: Radix `gray` in the default palette, `mauve` in `bloom` and `sand` in `cream`. The `neutral` fills of `Badge`, `Alert` and the `Combobox` chips now read it instead of `--secondary`, `--muted` and `--accent`. The filled neutral Badge and the Combobox chips are a little darker in every palette. In `bloom` and `cream`, the neutral Badge and Alert lose the brand tint, and the secondary Button uses the indigo brand scale. A theme that sets `--primary` directly keeps working. A theme that sets only `--secondary` no longer changes the secondary Button: set the brand scale, or `--brand-surface` and `--brand-text`.
