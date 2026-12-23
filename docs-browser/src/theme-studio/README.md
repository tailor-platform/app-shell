# Theme Studio

Makes a theme for AppShell. Pick a neutral scale and a brand colour; the studio maps them to AppShell's tokens, shows the result on real AppShell screens, and measures contrast. The result is exported as one CSS file.

It is served as its own HTML documents, linked from the docs header and the home page footer.

| Path              | Content                                                  |
| ----------------- | -------------------------------------------------------- |
| `/theme/`         | The editor: the controls and the preview's iframe        |
| `/theme/preview/` | The preview: an AppShell app with the edited theme on it |

## Structure

| Path       | Content                                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| `engine/`  | The colour rules: makes scales from the input, assigns them to tokens, writes the CSS. Independent of React |
| `studio/`  | The editor, drawn with AppShell's default theme                                                             |
| `preview/` | The preview app. Each page under `pages/` is a scene                                                        |
| `shared/`  | The CSS that both documents load                                                                            |
| `paths.ts` | The URLs and the list of scenes                                                                             |

An AppShell theme applies to `:root`, so one document cannot show the editor and the preview in different themes. That is why the preview is a separate document. The editor sends it the theme and the mode with a same-origin `postMessage`.

The static host sends `X-Frame-Options: DENY` with every page, so the browser refuses an `<iframe src>`, also from the same site. The editor fetches the preview's HTML and writes it into the iframe instead (`studio/preview-host.tsx`).

## Hosting

The host answers an unknown path with the site's root `index.html`. The preview's address changes as you navigate in it, so the build writes a copy of the preview's HTML at each of its addresses: the scenes in `paths.ts` and the order detail pages. `theme-studio-plugin.ts` does this.

To add a scene, add it to `SCENES` in `paths.ts`. The copies and the editor's buttons are made from that list.

## Tests

`tests/theme-studio/` runs with the other docs-browser tests (`pnpm --filter ./docs-browser test`). It covers the engine and the input the editor accepts: the contrast rules on 39 colours, and that the default editor never exports a value outside the theme template.

## Relation to AppShell

- By default the export writes only the values that AppShell's theme template (`themes/_template.css`) lets a theme set. The studio reads the template from the package, so a change to the template can fail these tests. Update the engine in the same change.
- Two features write values outside the template: a sidebar colour other than Neutral, and the output "Scales (proposed)". The editor hides them by default. Name them in the address to show them:

  ```text
  /theme/?offer=sidebar-colour&offer=proposed-output
  ```

- The brand roles do not exist in AppShell yet, and only "Scales (proposed)" exports them, so `offer=proposed-output` switches them too. Without it, their scene, their groups in Variables and Checks, and any override in a shared link are left out.
- `studio/offered.ts` decides what is offered. It also resets the input of a hidden feature to its default when the input comes from a shared link or Random.
- The preview on its own does not reset its input. It lists the "Brand roles" scene only when its address has `offer=proposed-output`; the editor passes its own `offer` on.
- The rules for a coloured sidebar select AppShell's `data-slot` attributes, which are internal. Check a coloured sidebar on a real screen when the sidebar's markup changes.

## Copied code

`engine/vendor/` holds the Tailwind v3 colour values. `engine/scales.ts` makes the 12-step scales in HCT from the values of `@radix-ui/colors`. Sources and licences are in `engine/vendor/README.md`.
