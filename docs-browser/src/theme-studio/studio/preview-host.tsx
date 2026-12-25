import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MESSAGE_TYPE, READY_TYPE, type PreviewState } from "../preview/bridge.ts";
import { visionFilter, type Vision } from "./vision.tsx";

export type Device = "desktop" | "tablet" | "mobile";
const WIDTH: Record<Device, number> = { desktop: 1280, tablet: 820, mobile: 390 };

function previewDocument(entryUrl: string) {
  // The trusted build entry starts a separate React root in the frame's document.
  const entry = document.createElement("script");
  entry.type = "module";
  entry.src = entryUrl;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Theme preview</title></head><body><div id="theme-preview"></div>${entry.outerHTML}</body></html>`;
}

/** A separate viewport lets the showcase use its own theme, breakpoints and portals. */
function Frame({
  srcDoc,
  mode,
  css,
  scene,
  device,
  vision,
  layout,
  proposed,
  label,
}: PreviewState & { srcDoc: string; device: Device; vision: Vision; label?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    function onMessage(event: MessageEvent) {
      if (
        event.origin === window.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === READY_TYPE
      )
        setReady(true);
    }
    window.addEventListener("message", onMessage);
    return () => {
      ro.disconnect();
      window.removeEventListener("message", onMessage);
    };
  }, []);

  useEffect(() => {
    if (!ready) {
      const timeout = setTimeout(() => setFailed(true), 15_000);
      return () => clearTimeout(timeout);
    }
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    frame.current?.contentWindow?.postMessage(
      { type: MESSAGE_TYPE, css, mode, layout, scene, proposed },
      window.origin,
    );
  }, [ready, css, mode, layout, scene, proposed]);

  const virtual = device === "desktop" ? Math.max(size.w, WIDTH.desktop) : WIDTH[device];
  const scale = size.w ? Math.min(1, size.w / virtual) : 1;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {label && <div className="px-1 pb-1 text-xs font-medium text-foreground">{label}</div>}
      <div
        ref={box}
        className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-(--primitive-gray-300) bg-card shadow-sm"
      >
        <iframe
          ref={frame}
          title={`Preview, ${mode}`}
          srcDoc={srcDoc}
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
        {!ready && failed && (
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
  entryUrl,
  view,
  ...props
}: Omit<PreviewState, "mode"> & {
  entryUrl: string;
  view: PreviewState["mode"] | "both";
  device: Device;
  vision: Vision;
}) {
  const [srcDoc] = useState(() => previewDocument(entryUrl));
  const both = view === "both";
  return (
    <div className="flex min-h-0 flex-1 gap-4 bg-(--primitive-gray-100) p-4">
      <Frame
        key="first"
        {...props}
        srcDoc={srcDoc}
        mode={view === "dark" ? "dark" : "light"}
        label={both ? "Light" : undefined}
      />
      {both && <Frame key="second" {...props} srcDoc={srcDoc} mode="dark" label="Dark" />}
    </div>
  );
}
