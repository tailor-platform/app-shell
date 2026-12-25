import { createRoot } from "react-dom/client";
import { DEFAULT_INPUT } from "../engine/model.ts";
import { decodeInput } from "../engine/share.ts";
import { buildTheme } from "../engine/theme.ts";
import { offeredFrom, restrict } from "../studio/offered.ts";
import { Preview } from "./App.tsx";
import { previewMessage, readQuery, READY_TYPE, type PreviewState } from "./bridge.ts";
import { isolateAppearance } from "./isolate-appearance.ts";

export function mountPreview(container: HTMLElement) {
  const root = createRoot(container);
  const style = document.createElement("style");
  document.head.append(style);
  let mounted = false;
  function render({ css, ...view }: PreviewState) {
    if (style.textContent !== css) style.textContent = css;
    if (!mounted) {
      isolateAppearance(view.mode);
      mounted = true;
    }
    root.render(<Preview {...view} />);
  }

  if (window.parent === window) {
    const query = readQuery(window.location.search);
    const input = restrict(decodeInput(query.theme) ?? DEFAULT_INPUT, offeredFrom(location.search));
    render({ ...query, css: buildTheme(input).previewCss });
    return;
  }

  window.addEventListener("message", (event) => {
    if (event.origin !== window.origin || event.source !== window.parent) return;
    const state = previewMessage(event.data);
    if (state) render(state);
  });
  window.parent.postMessage({ type: READY_TYPE }, window.origin);
}
