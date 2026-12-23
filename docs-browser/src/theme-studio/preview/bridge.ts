import { SCENES, type Scene } from "../paths.ts";

export const MESSAGE_TYPE = "theme-studio:apply";
export const READY_TYPE = "theme-studio:ready";

export type PreviewMode = "light" | "dark";
export type PreviewLayout = "sidebar" | "header";

export interface PreviewState {
  css: string;
  mode: PreviewMode;
  layout: PreviewLayout;
  scene: Scene;
  proposed: boolean;
}

export function resolveScene(id: unknown, proposed: boolean): Scene {
  return SCENES.find((s) => s.id === id && (proposed || s.id !== "brand"))?.id ?? SCENES[0].id;
}

export function previewMessage(data: unknown): PreviewState | null {
  if (!data || typeof data !== "object") return null;
  const { type, css, mode, layout, scene, proposed } = data as Record<string, unknown>;
  if (
    type !== MESSAGE_TYPE ||
    typeof css !== "string" ||
    (mode !== "light" && mode !== "dark") ||
    (layout !== "sidebar" && layout !== "header") ||
    typeof proposed !== "boolean"
  )
    return null;
  return { css, mode, layout, scene: resolveScene(scene, proposed), proposed };
}

export function readQuery(search: string) {
  const q = new URLSearchParams(search);
  const proposed = q.getAll("offer").includes("proposed-output");
  return {
    scene: resolveScene(q.get("scene"), proposed),
    mode: q.get("mode") === "dark" ? ("dark" as const) : ("light" as const),
    layout: q.get("layout") === "header" ? ("header" as const) : ("sidebar" as const),
    theme: q.get("t"),
    proposed,
  };
}

export function previewUrl(
  base: string,
  query: {
    scene: Scene;
    mode: PreviewMode;
    layout: PreviewLayout;
    theme: string;
    offer: Iterable<string>;
  },
): string {
  const q = new URLSearchParams({ scene: query.scene, mode: query.mode, t: query.theme });
  if (query.layout !== "sidebar") q.set("layout", query.layout);
  for (const name of query.offer) q.append("offer", name);
  return `${base}?${q}`;
}
