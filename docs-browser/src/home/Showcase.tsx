import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type FocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { LocateFixedIcon, MaximizeIcon, MinimizeIcon, MinusIcon, PlusIcon } from "lucide-react";

import { Link } from "@tailor-platform/app-shell";

import { ExamplePreview } from "../_lib/ExamplePreview";
import { type DocUnit, units } from "../docs";
import { ErpFrame, type NavKey, StockLevels } from "./erp";
import {
  BillOfMaterials,
  CancelOrderDialog,
  OrderActionsMenu,
  ProductionSchedule,
  PurchaseOrderAttachments,
  PurchasingNav,
  SupplierFilters,
} from "./examples";
import { MatrixPurchaseOrder, PurchaseOrderDetail, SupplierList } from "./pages";
import { useCanvasPopups } from "./useCanvasPopups";

// Live examples laid out on a pannable canvas. Each frame renders an example that
// already ships with the docs, so the home page shows real AppShell UI.
type Group = "components" | "patterns" | "pages";

// `wide` examples switch to multi-column layouts at desktop breakpoints, so they get a
// wider frame instead of being squeezed into the standard one.
const COMPONENTS: [slug: string, example: string, size?: "wide" | "xwide"][] = [
  ["data-table", "column-aggregations", "wide"],
  ["description-card", "complete-example", "wide"],
  ["activity-card", "grouping-by-day"],
  ["action-panel", "confirmation"],
  ["document-progress-card", "purchase-order-fulfilment", "wide"],
  ["metric-card", "trend-directions", "wide"],
  ["stepper", "stage-progress", "wide"],
  ["timeline", "production-schedule", "xwide"],
  ["filter-rail", "supplier-filters", "wide"],
  ["badge", "order-statuses"],
  ["alert", "variants"],
  ["tree", "bill-of-materials", "wide"],
  ["combobox", "multi-select"],
  ["card", "header-and-footer-actions"],
  ["toolbar", "basic-usage", "wide"],
  ["attachment", "po-attachments", "wide"],
  ["select", "grouped-items"],
  ["autocomplete", "grouped-suggestions"],
  ["date-picker", "labeled-date-field"],
  ["tabs", "icon-tabs"],
  ["menu", "order-actions"],
  ["item-list", "purchasing-nav"],
  ["dialog", "cancel-order"],
  ["sheet", "sides"],
  ["checkbox", "basic-usage"],
  ["textarea", "basic-usage"],
  ["tooltip", "placement"],
  ["avatar", "sizes"],
];

// Tab order is also the left-to-right order on the canvas; the first opens by default.
const GROUPS: { id: Group; label: string }[] = [
  { id: "pages", label: "Pages" },
  { id: "components", label: "Components" },
  { id: "patterns", label: "Patterns" },
];

// Home-only examples with richer ERP data, used in place of a docs example.
const CUSTOM_EXAMPLES: Record<string, { label: string; Component: ComponentType }> = {
  "production-schedule": { label: "Production schedule, 12 weeks", Component: ProductionSchedule },
  "bill-of-materials": { label: "Bill of materials, fully expanded", Component: BillOfMaterials },
  "po-attachments": { label: "Purchase order files", Component: PurchaseOrderAttachments },
  "supplier-filters": { label: "Supplier filters beside the table", Component: SupplierFilters },
  "order-actions": { label: "Purchase order row actions", Component: OrderActionsMenu },
  "purchasing-nav": { label: "Purchasing navigation", Component: PurchasingNav },
  "cancel-order": { label: "Cancel a purchase order", Component: CancelOrderDialog },
};

const XWIDE = 960 * 2 + 56;

// Masonry columns per group: components get two wide columns plus three standard ones.
type Col = { width: number; frames: Frame[]; span?: "wide" };

function columnsFor(group: Group, frames: Frame[]): Col[] {
  const split = (list: Frame[], count: number, width: number, span?: "wide"): Col[] =>
    Array.from({ length: count }, (_, c) => ({
      width,
      frames: list.filter((_, i) => i % count === c),
      span,
    }));
  if (group === "components") {
    return [
      ...split(
        frames.filter((f) => f.size === "wide"),
        2,
        960,
        "wide",
      ),
      ...split(
        frames.filter((f) => !f.size),
        3,
        560,
      ),
    ];
  }
  return group === "patterns" ? split(frames, 3, 760) : split(frames, 2, 1440);
}

interface Frame {
  key: string;
  title: string;
  label: string;
  route?: string;
  Component: ComponentType;
  /** Gets a wider frame on the canvas (see COMPONENTS). */
  size?: "wide" | "xwide";
  /** Pages render inside the ERP app frame, with this sidebar item active. */
  app?: { active: NavKey; crumb: string };
}

// Composed on the home page from public components (see ./pages).
const EXTRA_PAGES: Frame[] = [
  {
    key: "po-detail",
    title: "Purchase order detail",
    label: "Summary, line items, actions, history",
    route: "/pages/document-detail",
    Component: PurchaseOrderDetail,
    app: { active: "purchase-orders", crumb: "PO-01047" },
  },
  {
    key: "matrix-po",
    title: "Purchase order, matrix lines",
    label: "Style × colourway × size quantities",
    route: "/pages/document-detail",
    Component: MatrixPurchaseOrder,
    app: { active: "purchase-orders", crumb: "PO-01063" },
  },
  {
    key: "stock-levels",
    title: "Stock levels",
    label: "Exposed FilterRail beside the table",
    route: "/components/filter-rail",
    Component: StockLevels,
    app: { active: "stock", crumb: "" },
  },
  {
    key: "supplier-list",
    title: "Supplier list",
    label: "Master data with totals",
    route: "/pages/document-collection",
    Component: SupplierList,
    app: { active: "suppliers", crumb: "" },
  },
];

// Docs pages shown in the app frame, keyed by slug.
const DOC_PAGE_APP: Record<string, Frame["app"]> = {
  "document-collection": { active: "purchase-orders", crumb: "" },
};

function framesFor(group: Group): Frame[] {
  const frame = (unit: DocUnit, example: DocUnit["examples"][number]): Frame => ({
    key: `${unit.slug}:${example.id}`,
    title: unit.title ?? unit.slug,
    label: example.label,
    route: unit.route,
    Component: example.Component,
    app:
      group === "pages"
        ? (DOC_PAGE_APP[unit.slug] ?? { active: "dashboard", crumb: "" })
        : undefined,
  });
  if (group === "components") {
    return COMPONENTS.flatMap(([slug, id, size]) => {
      const unit = units.find((u) => u.category === "components" && u.slug === slug);
      const example = unit?.examples.find((e) => e.id === id) ?? unit?.examples[0];
      const custom = CUSTOM_EXAMPLES[id];
      if (unit && custom) {
        return [
          {
            ...frame(unit, example ?? unit.examples[0]),
            key: `${slug}:${id}`,
            label: custom.label,
            Component: custom.Component,
            size,
          },
        ];
      }
      return unit && example ? [{ ...frame(unit, example), size }] : [];
    });
  }
  const docs = units
    .filter((u) => u.category === group)
    .toSorted((a, b) => a.slug.localeCompare(b.slug))
    // Patterns show every example; pages show their main one.
    .flatMap((u) =>
      (group === "patterns" ? u.examples : u.examples.slice(0, 1)).map((e) => frame(u, e)),
    );
  return group === "pages" ? [...EXTRA_PAGES, ...docs] : docs;
}

const FRAMES: Record<Group, Frame[]> = {
  components: framesFor("components"),
  patterns: framesFor("patterns"),
  pages: framesFor("pages"),
};

// Low enough for "Fit current group" to fit the widest group on a phone.
const MIN_ZOOM = 0.08;
const MAX_ZOOM = 1.5;
// Every tab (and the first view) opens at this zoom, centred on its group.
const DEFAULT_ZOOM = 0.32;
const START = { x: 40, y: 40, zoom: DEFAULT_ZOOM };
const clamp = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
// The − / + buttons move in 5% steps. From an in-between zoom left by a pinch or
// scroll they snap to the next multiple of 5 (32% → 35% or 30%), so 100% is
// always reachable.
const ZOOM_STEP = 5;
// How far one arrow-key press moves the canvas, and the gap kept around a revealed control.
const PAN_STEP = 80;
const REVEAL_GAP = 24;

// ✅ Reusable Component: one example as a canvas frame (label above, live UI inside).
function CanvasFrame({
  frame,
  width,
  onReveal,
}: {
  frame: Frame;
  width: number;
  onReveal: (target: Element) => void;
}) {
  return (
    <div data-frame style={{ width }} className="flex flex-col gap-2.5">
      <div className="flex items-baseline gap-2 px-1 text-[13px]">
        {frame.route ? (
          <Link to={frame.route} className="font-medium text-(--h-fg) hover:underline">
            {frame.title}
          </Link>
        ) : (
          <span className="font-medium text-(--h-fg)">{frame.title}</span>
        )}
        <span className="truncate text-(--h-faint)">{frame.label}</span>
      </div>
      <div className="home-canvas-frame">
        <ExamplePreview onFragment={onReveal}>
          {frame.app ? (
            <ErpFrame active={frame.app.active} crumb={frame.app.crumb}>
              <frame.Component />
            </ErpFrame>
          ) : (
            <div className="max-h-[900px] overflow-auto bg-background p-6 text-foreground">
              <frame.Component />
            </div>
          )}
        </ExamplePreview>
      </div>
    </div>
  );
}

function Column({ col, onReveal }: { col: Col; onReveal: (target: Element) => void }) {
  return (
    <div className="flex flex-col gap-14">
      {col.frames.map((frame) => (
        <CanvasFrame key={frame.key} frame={frame} width={col.width} onReveal={onReveal} />
      ))}
    </div>
  );
}

// ✅ Reusable Component: pannable, zoomable canvas of live examples.
export function Showcase() {
  const [view, setView] = useState(START);
  const [active, setActive] = useState<Group>(GROUPS[0].id);
  const [animate, setAnimate] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const groupRefs = useRef<Partial<Record<Group, HTMLDivElement | null>>>({});
  useCanvasPopups(viewport, view.zoom);

  // Centre a group in the canvas at the default zoom.
  const jumpTo = useCallback((group: Group, smooth = true) => {
    const el = groupRefs.current[group];
    const vp = viewport.current;
    if (!el || !vp) return;
    setActive(group);
    setAnimate(smooth);
    const zoom = DEFAULT_ZOOM;
    setView({
      zoom,
      // Centre groups that fit; wider ones start at the left edge so nothing is cut off.
      x: Math.max(START.x, (vp.clientWidth - el.offsetWidth * zoom) / 2) - el.offsetLeft * zoom,
      y: START.y - el.offsetTop * zoom,
    });
  }, []);

  // Zoom so the whole current group is visible, centred. A group too tall for the
  // smallest zoom starts at its top edge.
  const fitGroup = () => {
    const el = groupRefs.current[active];
    const vp = viewport.current;
    if (!el || !vp) return;
    const gap = vp.clientWidth < 640 ? 12 : START.x;
    const zoom = clamp(
      Math.min(
        1,
        (vp.clientWidth - gap * 2) / el.offsetWidth,
        (vp.clientHeight - gap * 2) / el.offsetHeight,
      ),
    );
    setAnimate(true);
    setView({
      zoom,
      x: Math.max(gap, (vp.clientWidth - el.offsetWidth * zoom) / 2) - el.offsetLeft * zoom,
      y: Math.max(gap, (vp.clientHeight - el.offsetHeight * zoom) / 2) - el.offsetTop * zoom,
    });
  };

  // Move the canvas just enough to show a control inside it. The canvas is clipped,
  // so the browser can't scroll to a focused control (or a #fragment) by itself.
  const revealed = useRef<Element | null>(null);
  const reveal = useCallback((target: Element) => {
    const vp = viewport.current;
    const st = stage.current;
    if (!vp || !st) return;
    // Scrolls a tall example to the target first; the canvas then moves to it.
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
    // Measure in canvas units, so a move still in progress doesn't skew the result.
    const origin = st.getBoundingClientRect();
    const scale = origin.width / st.offsetWidth;
    const rect = target.getBoundingClientRect();
    const box = {
      left: (rect.left - origin.left) / scale,
      top: (rect.top - origin.top) / scale,
      width: rect.width / scale,
      height: rect.height / scale,
    };
    const shift = (start: number, size: number, room: number) => {
      if (start < REVEAL_GAP || size > room - REVEAL_GAP * 2) return REVEAL_GAP - start;
      return Math.min(0, room - REVEAL_GAP - (start + size));
    };
    revealed.current = target;
    setAnimate(false);
    setView((v) => ({
      ...v,
      x: v.x + shift(v.x + box.left * v.zoom, box.width * v.zoom, vp.clientWidth),
      y: v.y + shift(v.y + box.top * v.zoom, box.height * v.zoom, vp.clientHeight),
    }));
  }, []);
  // Focusing an off-canvas control can scroll the page away from the canvas; bring the
  // page back once the control is in view.
  useLayoutEffect(() => {
    revealed.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
    revealed.current = null;
  }, [view]);

  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const target = e.target;
    // Skip portals (menus, dialogs), the canvas itself, its own controls, and clicks.
    if (target === e.currentTarget || !e.currentTarget.contains(target)) return;
    if (target.closest("[data-canvas-ui]") || !target.matches(":focus-visible")) return;
    reveal(target);
  };

  // With the canvas itself focused, arrow keys pan and + / − zoom.
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.metaKey || e.ctrlKey || e.altKey) return;
    const pan = {
      ArrowLeft: [PAN_STEP, 0],
      ArrowRight: [-PAN_STEP, 0],
      ArrowUp: [0, PAN_STEP],
      ArrowDown: [0, -PAN_STEP],
    }[e.key];
    if (pan) {
      setAnimate(false);
      setView((v) => ({ ...v, x: v.x + pan[0], y: v.y + pan[1] }));
    } else if (e.key === "+" || e.key === "=") stepZoom(1);
    else if (e.key === "-") stepZoom(-1);
    else return;
    e.preventDefault();
  };

  // Open on the first group (Pages).
  useLayoutEffect(() => {
    jumpTo(GROUPS[0].id, false);
  }, [jumpTo]);

  const zoomAt = useCallback((factor: number, cx?: number, cy?: number) => {
    const rect = viewport.current?.getBoundingClientRect();
    const px = cx ?? (rect ? rect.width / 2 : 0);
    const py = cy ?? (rect ? rect.height / 2 : 0);
    setView((v) => {
      const zoom = clamp(v.zoom * factor);
      const k = zoom / v.zoom;
      return { zoom, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
    });
  }, []);

  // Zoom to an exact level around the viewport centre (buttons and the % readout).
  const zoomTo = useCallback((target: number) => {
    const rect = viewport.current?.getBoundingClientRect();
    const px = rect ? rect.width / 2 : 0;
    const py = rect ? rect.height / 2 : 0;
    setAnimate(true);
    setView((v) => {
      const zoom = clamp(target);
      const k = zoom / v.zoom;
      return { zoom, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
    });
  }, []);

  const stepZoom = (direction: 1 | -1) => {
    const pct = view.zoom * 100;
    const next =
      direction > 0
        ? Math.floor(pct / ZOOM_STEP + 0.01) * ZOOM_STEP + ZOOM_STEP
        : Math.ceil(pct / ZOOM_STEP - 0.01) * ZOOM_STEP - ZOOM_STEP;
    zoomTo(next / 100);
  };

  // Full screen: the whole showcase (tabs and canvas) fills the browser window,
  // not the display. Esc exits.
  const [expanded, setExpanded] = useState(false);
  const toggleExpanded = () => setExpanded((on) => !on);
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      // Let open menus and dialogs close first; they stop the event themselves.
      if (e.key === "Escape" && !e.defaultPrevented) setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);
  // Re-centre the current group when entering or leaving full screen (the canvas
  // changes size). Read through a ref so switching tabs doesn't re-run this.
  const activeRef = useRef(active);
  activeRef.current = active;
  useEffect(() => {
    jumpTo(activeRef.current, false);
  }, [expanded, jumpTo]);

  // ⌘/Ctrl + wheel (and trackpad pinch) zooms; a plain wheel keeps scrolling the page.
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      setAnimate(false);
      zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - rect.left, e.clientY - rect.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // Gestures, design-tool style: one finger or the mouse pans from anywhere (a quick
  // tap still reaches the example; moving past a few pixels turns it into a pan), and
  // two fingers pinch to zoom around the point between them.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ mode: "idle" | "pending" | "pan" | "pinch"; sx: number; sy: number }>({
    mode: "idle",
    sx: 0,
    sy: 0,
  });
  const swallowClick = useRef(false);

  const capture = (el: HTMLElement, id: number) => {
    try {
      if (!el.hasPointerCapture(id)) el.setPointerCapture(id);
    } catch {
      // Synthetic or already-released pointers can't be captured; panning still works.
    }
  };
  const pinchOf = (el: HTMLElement) => {
    const [p, q] = [...pointers.current.values()];
    const rect = el.getBoundingClientRect();
    return {
      dist: Math.hypot(p.x - q.x, p.y - q.y),
      mx: (p.x + q.x) / 2 - rect.left,
      my: (p.y + q.y) / 2 - rect.top,
    };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    // React bubbles events from portals (dialogs, sheets, menus opened by an example)
    // through the component tree; only panes physically inside the canvas count.
    if (!e.currentTarget.contains(target)) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    // Canvas controls and text fields keep their own behaviour.
    if (target.closest("[data-canvas-ui], input, textarea, select, [contenteditable='true']"))
      return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setAnimate(false);
    if (pointers.current.size === 1) {
      swallowClick.current = false;
      const onExample = target.closest("[data-frame]");
      gesture.current = { mode: onExample ? "pending" : "pan", sx: e.clientX, sy: e.clientY };
      if (!onExample) {
        e.preventDefault();
        capture(e.currentTarget, e.pointerId);
      }
    } else if (pointers.current.size === 2) {
      gesture.current.mode = "pinch";
      swallowClick.current = true;
      for (const id of pointers.current.keys()) capture(e.currentTarget, id);
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const g = gesture.current;

    if (g.mode === "pinch" && pointers.current.size >= 2) {
      const before = pinchOf(e.currentTarget);
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const after = pinchOf(e.currentTarget);
      if (!before.dist) return;
      setView((v) => {
        const zoom = clamp(v.zoom * (after.dist / before.dist));
        const k = zoom / v.zoom;
        // Keep the canvas point under the fingers under the fingers as they move.
        return { zoom, x: after.mx - (before.mx - v.x) * k, y: after.my - (before.my - v.y) * k };
      });
      return;
    }

    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.mode === "pending") {
      if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 6) return;
      g.mode = "pan";
      swallowClick.current = true; // this was a drag, not a click on the example
      capture(e.currentTarget, e.pointerId);
    }
    if (g.mode === "pan") {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    }
  };

  const endPointer = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(e.pointerId)) return;
    // Lifting one finger of a pinch carries on as a pan with the other.
    gesture.current.mode =
      pointers.current.size === 1 ? "pan" : pointers.current.size ? "pinch" : "idle";
  };

  // Swallow the click that ends a drag so a pan never presses the button under it.
  const onClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      className={
        expanded
          ? "showcase-expanded fixed inset-0 z-45 flex flex-col gap-3 bg-(--h-bg) p-3 sm:p-4"
          : "flex flex-col gap-5"
      }
    >
      <div className="flex justify-start">
        <div
          role="tablist"
          aria-label="Jump to"
          className="flex items-center gap-0.5 rounded-lg bg-(--h-segment) p-0.5"
        >
          {GROUPS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active === id}
              onClick={() => jumpTo(id)}
              className={`h-7 cursor-pointer rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                active === id
                  ? "bg-(--h-segment-on) text-(--h-fg) shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_0.5px_rgb(0_0_0/0.04)]"
                  : "text-(--h-sub) hover:text-(--h-fg)"
              }`}
            >
              {label} <span className="opacity-60">{FRAMES[id].length}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 🔽 Canvas */}
      <div className={expanded ? "home-canvas min-h-0 flex-1" : "home-canvas"}>
        <div
          ref={viewport}
          role="region"
          aria-label="Canvas of live examples. Drag or use the arrow keys to explore, plus and minus to zoom."
          // Focusable so the keyboard can pan it, like any scrollable region.
          tabIndex={0}
          onFocus={onFocus}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          onClickCapture={onClickCapture}
          onDragStart={(e) => e.preventDefault()}
          className={`group/canvas relative ${expanded ? "h-full" : "h-[520px] sm:h-[680px]"} cursor-grab touch-none overflow-clip outline-none after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-(--h-accent) focus-visible:after:ring-inset [&_*]:touch-none bg-(--h-canvas) select-none active:cursor-grabbing [&_input]:select-text [&_textarea]:select-text`}
          style={{
            // Fine dots on a wide grid that scales with zoom (never tighter than 18px).
            backgroundImage: "radial-gradient(var(--h-canvas-dot) 0.75px, transparent 0.9px)",
            backgroundSize: `${Math.max(18, 64 * view.zoom)}px ${Math.max(18, 64 * view.zoom)}px`,
            backgroundPosition: `${view.x}px ${view.y}px`,
          }}
        >
          <div
            ref={stage}
            className="absolute top-0 left-0 flex origin-top-left items-start gap-40"
            style={{
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
              transition: animate ? "transform 500ms cubic-bezier(0.22, 1, 0.36, 1)" : undefined,
            }}
          >
            {GROUPS.map(({ id }) => (
              <div
                key={id}
                ref={(el) => {
                  groupRefs.current[id] = el;
                }}
                className="flex flex-col gap-8"
              >
                {/* Extra-wide frames sit above the wide columns only, so every column
                    shares one top line and gaps stay 56px in both directions. */}
                <div className="flex items-start gap-14">
                  {id === "components" && (
                    <div className="flex flex-col gap-14">
                      {FRAMES[id]
                        .filter((f) => f.size === "xwide")
                        .map((frame) => (
                          <CanvasFrame
                            key={frame.key}
                            frame={frame}
                            width={XWIDE}
                            onReveal={reveal}
                          />
                        ))}
                      <div className="flex items-start gap-14">
                        {columnsFor(id, FRAMES[id])
                          .filter((col) => col.span === "wide")
                          .map((col, c) => (
                            <Column key={c} col={col} onReveal={reveal} />
                          ))}
                      </div>
                    </div>
                  )}
                  {columnsFor(id, FRAMES[id])
                    .filter((col) => col.span !== "wide")
                    .map((col, c) => (
                      <Column key={c} col={col} onReveal={reveal} />
                    ))}
                </div>
              </div>
            ))}
          </div>

          {/* Controls and hint fade in while the pointer is over the canvas (or focus is
              inside it). Touch screens have no hover, so they always show there. */}
          <div
            data-canvas-ui
            className="absolute right-4 bottom-4 flex items-center gap-1 rounded-[10px] border border-(--h-line) bg-(--h-card) p-1 text-(--h-sub) shadow-(--h-inner) transition-opacity duration-200 pointer-fine:opacity-0 pointer-fine:group-hover/canvas:opacity-100 pointer-fine:group-focus-within/canvas:opacity-100"
          >
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => stepZoom(-1)}
              className="flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-(--h-tint)"
            >
              <MinusIcon className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Zoom to 100%"
              title="Zoom to 100%"
              onClick={() => zoomTo(1)}
              className="h-8 w-12 cursor-pointer rounded-md text-center text-xs tabular-nums hover:bg-(--h-tint)"
            >
              {Math.round(view.zoom * 100)}%
            </button>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => stepZoom(1)}
              className="flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-(--h-tint)"
            >
              <PlusIcon className="size-4" aria-hidden />
            </button>
            <span aria-hidden className="mx-0.5 h-4 w-px bg-(--h-line)" />
            <button
              type="button"
              aria-label="Fit current group"
              title="Fit current group"
              onClick={fitGroup}
              className="flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-(--h-tint)"
            >
              <LocateFixedIcon className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              aria-label={expanded ? "Exit full screen" : "Full screen"}
              aria-pressed={expanded}
              title={expanded ? "Exit full screen (Esc)" : "Full screen"}
              onClick={toggleExpanded}
              className="flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-(--h-tint)"
            >
              {expanded ? (
                <MinimizeIcon className="size-4" aria-hidden />
              ) : (
                <MaximizeIcon className="size-4" aria-hidden />
              )}
            </button>
          </div>
          <span
            data-canvas-ui
            className="absolute top-3 left-3 rounded-md sm:top-auto sm:bottom-5 sm:left-5 bg-(--h-card) px-2.5 py-1 text-xs text-(--h-faint) shadow-(--h-inner) transition-opacity duration-200 pointer-fine:opacity-0 pointer-fine:group-hover/canvas:opacity-100 pointer-fine:group-focus-within/canvas:opacity-100"
          >
            <span className="pointer-fine:hidden">Drag to explore · pinch to zoom</span>
            <span className="pointer-coarse:hidden">
              Drag to explore · ⌘ / Ctrl + scroll to zoom
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
