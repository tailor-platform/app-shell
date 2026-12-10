---
"@tailor-platform/app-shell": patch
---

`--secondary` now fills only the secondary `Button`. The `neutral` Badge and the selected chips of a multiple `Combobox` read `--neutral-solid` and `--neutral-contrast`, which default to `--secondary` and `--secondary-foreground`, so they look the same unless a theme sets those roles. `Badge` now has `data-slot="badge"` and `data-variant`.

Two colours change: the ActivityCard "show more" hover uses `--accent`, and the DataTable filter input label uses `--foreground`. A theme that matched `bg-secondary` to restyle the Badge or the chip should set `--neutral-solid` or select `[data-slot="badge"][data-variant="neutral"]` instead.
