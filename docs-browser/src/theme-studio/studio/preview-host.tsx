import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Mode } from "../engine/model.ts";
import { PREVIEW_PATH } from "../paths.ts";
import {
  MESSAGE_TYPE,
  NAVIGATE_TYPE,
  previewUrl,
  READY_TYPE,
  type PreviewLayout,
} from "../preview/bridge.ts";
import type { Offered } from "./offered.ts";
import { visionFilter, type Vision } from "./vision.tsx";

export type Device = "desktop" | "tablet" | "mobile";

// The frame's own first document. Writing into the initial about:blank instead would make the browser
// load the preview's address again on Back, which the host refuses.
const EMPTY_DOCUMENT = "<!doctype html>";

/** Resolves when EMPTY_DOCUMENT is loaded. If it arrived after the preview, it would replace it. */
function frameReady(frame: HTMLIFrameElement): Promise<void> {
  const doc = frame.contentDocument;
  if (doc?.URL === "about:srcdoc" && doc.readyState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    frame.addEventListener("load", () => resolve(), { once: true });
  });
}

/**
 * Loads the preview's HTML into an iframe without navigating it to the preview's address. The static
 * host sends `X-Frame-Options: DENY` with every page, so the browser refuses `<iframe src>` there.
 * After `open()` the frame's document has the studio's origin and address, so `replaceState` can give
 * it the preview's address, which AppShell's router and the preview's own query parsing read.
 */
function writePreview(frame: HTMLIFrameElement, html: string, url: string) {
  const doc = frame.contentDocument!;
  doc.open();
  frame.contentWindow!.history.replaceState(null, "", url);
  doc.write(html);
  doc.close();
}

const WIDTH: Record<Device, number> = { desktop: 1280, tablet: 820, mobile: 390 };

/**
 * One preview: a real AppShell app in an iframe. The iframe keeps the width of
 * the chosen device and is scaled down to fit, so the app's own breakpoints
 * decide the layout (a narrow box in the same document could not do that).
 */
function Frame({
  mode,
  css,
  scene,
  navigation,
  device,
  vision,
  layout,
  offered,
  label,
}: {
  mode: Mode;
  css: string;
  scene: string;
  navigation: number;
  device: Device;
  vision: Vision;
  layout: PreviewLayout;
  offered: Offered;
  label?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  // The preview's address is fixed at mount and never names a deep path. Later changes travel as messages.
  // It carries what the studio offers, so the preview's own sidebar lists the same scenes as the studio.
  const src = useRef(previewUrl(PREVIEW_PATH, { scene, mode, layout, offer: offered }));
  const [failed, setFailed] = useState(false);
  const latest = useRef({ css, mode, scene, layout });
  latest.current = { css, mode, scene, layout };

  useLayoutEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    const el = frame.current!;
    const ready = frameReady(el);
    fetch(`${PREVIEW_PATH}index.html`, { signal: abort.signal })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then(async (html) => {
        await ready;
        if (!abort.signal.aborted) writePreview(el, html, src.current);
      })
      .catch((error) => {
        if (abort.signal.aborted) return;
        console.error("The preview could not be loaded.", error);
        setFailed(true);
      });
    return () => abort.abort();
  }, []);

  const send = useCallback(() => {
    const w = frame.current?.contentWindow;
    if (!w) return;
    w.postMessage(
      {
        type: MESSAGE_TYPE,
        css: latest.current.css,
        mode: latest.current.mode,
        layout: latest.current.layout,
      },
      window.location.origin,
    );
  }, []);

  useEffect(send, [css, mode, layout, send]);

  useEffect(() => {
    frame.current?.contentWindow?.postMessage(
      { type: NAVIGATE_TYPE, path: `/${scene}` },
      window.location.origin,
    );
  }, [scene, navigation]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (
        e.origin !== window.location.origin ||
        e.source !== frame.current?.contentWindow ||
        e.data?.type !== READY_TYPE
      )
        return;
      send();
      frame.current?.contentWindow?.postMessage(
        { type: NAVIGATE_TYPE, path: `/${latest.current.scene}` },
        window.location.origin,
      );
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [send]);

  const virtual = device === "desktop" ? Math.max(size.w, WIDTH.desktop) : WIDTH[device];
  const scale = size.w ? Math.min(1, size.w / virtual) : 1;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {label && <div className="px-1 pb-1 text-xs font-medium text-foreground">{label}</div>}
      <div
        ref={box}
        className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-(--primitive-gray-400) bg-card shadow-sm"
      >
        <iframe
          ref={frame}
          title={`Preview, ${mode}`}
          srcDoc={EMPTY_DOCUMENT}
          style={{
            position: "absolute",
            left: device === "desktop" ? 0 : Math.max(0, (size.w - virtual * scale) / 2),
            top: 0,
            width: virtual,
            height: size.h / scale,
            transform: `scale(${scale})`,
            transformOrigin: "0 0",
            border: 0,
            filter: visionFilter(vision),
          }}
        />
        {failed && (
          <p
            role="alert"
            className="absolute inset-0 flex items-center justify-center bg-card text-sm text-muted-foreground"
          >
            The preview could not be loaded. Reload the page to try again.
          </p>
        )}
      </div>
    </div>
  );
}

export function PreviewHost({
  css,
  view,
  scene,
  navigation,
  device,
  vision,
  layout,
  offered,
}: {
  css: string;
  view: Mode | "both";
  scene: string;
  navigation: number;
  device: Device;
  vision: Vision;
  layout: PreviewLayout;
  offered: Offered;
}) {
  // One preview stays loaded whatever the view: Light and Dark only change its mode (a message, no
  // reload). "Both" adds a second preview for dark and removes it again. Loading a preview starts a
  // whole AppShell app, so the view switch should not do it.
  const both = view === "both";
  return (
    // The stage is darker than the studio's own panels and the frame has a darker border, so the
    // preview reads as a separate screen and not as one more panel of the studio.
    <div className="flex min-h-0 flex-1 gap-4 bg-(--primitive-gray-200) p-4">
      <Frame
        key="first"
        mode={view === "dark" ? "dark" : "light"}
        css={css}
        scene={scene}
        navigation={navigation}
        device={device}
        vision={vision}
        layout={layout}
        offered={offered}
        label={both ? "Light" : undefined}
      />
      {both && (
        <Frame
          key="second"
          mode="dark"
          css={css}
          scene={scene}
          navigation={navigation}
          device={device}
          vision={vision}
          layout={layout}
          offered={offered}
          label="Dark"
        />
      )}
    </div>
  );
}
