import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";

const TAG = "data-canvas-popup";

/**
 * Menus, selects, date pickers and tooltips render at the end of `<body>`, outside the
 * zoomed canvas, so they would open at full size. This marks the ones opened from the
 * canvas and gives them its zoom; home.css does the scaling. Dialogs and sheets cover
 * the page, so they (and anything opened inside them) keep their full size.
 */
export function useCanvasPopups(canvas: RefObject<HTMLElement | null>, zoom: number) {
  const currentZoom = useRef(zoom);

  // Popups that are already open follow the canvas as it zooms.
  useLayoutEffect(() => {
    currentZoom.current = zoom;
    for (const popup of document.querySelectorAll<HTMLElement>(`[${TAG}]`)) {
      popup.style.setProperty("--canvas-zoom", String(zoom));
    }
  }, [zoom]);

  useEffect(() => {
    // A popup belongs to the canvas when the last pointer or focus move was inside it
    // (or inside another of its popups).
    let inCanvas = false;
    const track = ({ target }: Event) => {
      if (!(target instanceof Element)) return;
      inCanvas = !!canvas.current?.contains(target) || !!target.closest(`[${TAG}]`);
    };
    const events = ["pointerover", "pointerdown", "focusin"] as const;
    for (const type of events) document.addEventListener(type, track, true);

    const observer = new MutationObserver((records) => {
      if (!inCanvas) return;
      for (const node of records.flatMap((record) => [...record.addedNodes])) {
        if (!(node instanceof HTMLElement) || !node.hasAttribute("data-base-ui-portal")) continue;
        // Only anchored popups have a positioner; dialogs and sheets don't.
        if (!node.querySelector(":scope > [role='presentation'][data-side]")) continue;
        node.setAttribute(TAG, "");
        node.style.setProperty("--canvas-zoom", String(currentZoom.current));
      }
    });
    observer.observe(document.body, { childList: true });

    return () => {
      observer.disconnect();
      for (const type of events) document.removeEventListener(type, track, true);
    };
  }, [canvas]);
}
