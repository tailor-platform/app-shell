# Theme Studio

Makes a theme for AppShell. Pick a neutral scale and a brand colour; the studio maps them to AppShell's tokens, shows the result on real AppShell screens, and measures contrast. The result is exported as one CSS file.

It is served as its own HTML documents, linked from the docs header and the home page footer.

| Path              | Content                                            |
| ----------------- | -------------------------------------------------- |
| `/theme/`         | The editor, with one or two live preview frames    |
| `/theme/preview/` | The same showcase opened on its own by Full screen |

## Structure

| Path       | Content                                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| `engine/`  | The colour rules: makes scales from the input, assigns them to tokens, writes the CSS. Independent of React |
| `studio/`  | The editor, drawn with AppShell's default theme                                                             |
| `preview/` | Fixed showcase scenes made of AppShell components, plus the studio-to-preview message contract              |
| `shared/`  | The CSS that both documents load                                                                            |
| `paths.ts` | The URLs and the list of scenes                                                                             |

The editor creates its own `srcdoc` document for each live preview. The frame loads the same JS entry and stylesheet as the editor, but runs its own React root. This keeps `:root` theme values, viewport breakpoints, and component popups in the frame. The editor sends the current CSS, mode, layout, and scene with a same-origin `postMessage`.

## Hosting

Live frames never navigate to a served HTML page. The static host can keep `X-Frame-Options: DENY` on every response. Full screen is a normal tab at `/theme/preview/`; its query holds the scene and the theme so it can be reloaded or shared. There are no scene routes, special redirects, or per-order HTML files. Inside a scene, controls such as tabs, filters, and dialogs still work.

To add a scene, add its ID to `SCENES` in `paths.ts` and its component to `PAGES` in `preview/App.tsx`. Keep business data and interaction state local to the scene.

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
- Full screen uses the same restrictions as the editor and opens the same scene. Both layouts use the stock AppShell sidebar and header. A single in-memory route supplies their AppShell context; the Studio selects the scene, and sidebar entries do not navigate. Appearance and table settings stay in the preview.
- The rules for a coloured sidebar select AppShell's `data-slot` attributes, which are internal. Check a coloured sidebar on a real screen when the sidebar's markup changes.

## Copied code

`engine/vendor/` holds the Tailwind v3 colour values. `engine/scales.ts` makes the 12-step scales in HCT from the values of `@radix-ui/colors`. Sources and licences are in `engine/vendor/README.md`.
