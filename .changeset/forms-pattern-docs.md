---
"@tailor-platform/app-shell": patch
---

Replace the four form patterns in the shipped docs and the `app-shell-patterns` skill with one `forms` pattern (`patterns/forms.md`). It covers choosing a dialog, sheet or page, laying fields out with `Grid columns={{ max }}`, sections, dialog sizes and multi-step flows with `Stepper`. `form/composer` is unchanged. If you link to or cite an old pattern, update it:

| Old                                                          | New                                                       |
| ------------------------------------------------------------ | --------------------------------------------------------- |
| `form/modal` (`patterns/form/modal.md`)                      | `forms`, "Modal forms" (`patterns/forms.md#modal-forms`)  |
| `form/single-page`, `form/sectioned`                         | `forms`, "Page forms" (`patterns/forms.md#page-forms`)    |
| `form/wizard` (`patterns/form/wizard.md`)                    | `forms`, "Steps" (`patterns/forms.md#steps`)              |
