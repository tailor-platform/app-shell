// Contract between the studio and a preview document.
//
// 1. The preview URL: /theme/preview/?scene=<path>&mode=<light|dark>&layout=<sidebar|header>&offer=<held feature>&t=<theme input>
//    All of them are optional. With `t`, the preview builds the theme itself, so
//    the link works in its own tab and can be shared. The server only ever
//    sees /theme/preview/ : the scene is in the query string, not in the path.
//    `offer` is the studio's own switch (studio/offered.ts). The studio passes on what its address offers,
//    and the preview lists the Brand roles scene only with offer=proposed-output.
// 2. Messages from the studio (same origin only) for live changes: the CSS,
//    the mode and the layout, and the scene to show.
//
// The studio never reaches into the preview's DOM. The preview keeps nothing in the origin's storage,
// which it shares with the docs: light/dark stays in memory (isolate-appearance.ts), and the
// scenes give AppShell no id to save table or filter settings under.
export const MESSAGE_TYPE = "theme-studio:apply";
export const NAVIGATE_TYPE = "theme-studio:navigate";
export const READY_TYPE = "theme-studio:ready";
const STYLE_ID = "theme-studio-style";

export type PreviewMode = "light" | "dark";
/** Which AppShell layout the preview app uses. Not part of the theme: the same CSS serves both. */
export type PreviewLayout = "sidebar" | "header";

export interface ThemeMessage {
  type: typeof MESSAGE_TYPE;
  css: string;
  mode?: PreviewMode;
  layout?: PreviewLayout;
}
export interface NavigateMessage {
  type: typeof NAVIGATE_TYPE;
  path: string;
}

export interface PreviewQuery {
  scene: string | null;
  mode: PreviewMode | null;
  layout: PreviewLayout | null;
  theme: string | null;
}

export function readQuery(search: string): PreviewQuery {
  const q = new URLSearchParams(search);
  const mode = q.get("mode");
  const layout = q.get("layout");
  return {
    scene: q.get("scene"),
    mode: mode === "light" || mode === "dark" ? mode : null,
    layout: layout === "sidebar" || layout === "header" ? layout : null,
    theme: q.get("t"),
  };
}

export function previewUrl(
  base: string,
  query: {
    scene?: string;
    mode?: PreviewMode;
    layout?: PreviewLayout;
    theme?: string;
    offer?: Iterable<string>;
  },
): string {
  const q = new URLSearchParams();
  if (query.scene) q.set("scene", query.scene);
  if (query.mode) q.set("mode", query.mode);
  if (query.layout && query.layout !== "sidebar") q.set("layout", query.layout);
  for (const name of query.offer ?? []) q.append("offer", name);
  if (query.theme) q.set("t", query.theme);
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}

export function applyCss(css: string) {
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.head.appendChild(style);
  }
  style.textContent = css;
}
