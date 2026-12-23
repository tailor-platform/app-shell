// The studio: controls on the left, the preview iframe(s) on the right.
//
// The studio is a plain React page. It imports the AppShell stylesheet only to
// reuse the DEFAULT palette for its own chrome, and stand-alone AppShell
// components (Button, Badge, Tabs) that need no <AppShell> around them. The theme
// being edited never reaches this document: it lives in the iframes.
import { Badge, Button, Tabs } from "@tailor-platform/app-shell";
import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  LinkIcon,
  MonitorIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  Redo2Icon,
  ShuffleIcon,
  SmartphoneIcon,
  TabletIcon,
  Undo2Icon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PREVIEW_PATH, SCENES, STUDIO_PATH } from "../paths.ts";
import { DEFAULT_INPUT, type Mode, type ThemeInput } from "../engine/model.ts";
import { decodeInput, encodeInput } from "../engine/share.ts";
import { buildTheme } from "../engine/theme.ts";
import { previewUrl, type PreviewLayout } from "../preview/bridge.ts";
import { audit, type AuditRow } from "./audit.ts";
import { GeneratePanel, randomize, Segmented, type Locks } from "./controls.tsx";
import { useHistory } from "./history.ts";
import { offeredFrom, restrict } from "./offered.ts";
import { ChecksPanel, ExportPanel, VariablesPanel } from "./panels.tsx";
import { PreviewHost, type Device } from "./preview-host.tsx";
import { VISION_OPTIONS, VisionFilters, type Vision } from "./vision.tsx";

type Tab = "generate" | "variables" | "checks" | "export";

export function Studio() {
  // Which held features this studio offers. Read once: it comes from the address the studio was opened at.
  const [offered] = useState(() => offeredFrom(window.location.search));
  const {
    input,
    set: change,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useHistory(
    useMemo(
      () =>
        restrict(decodeInput(window.location.hash.replace(/^#t=/, "")) ?? DEFAULT_INPUT, offered),
      [offered],
    ),
  );
  // Every input the studio holds passes `restrict`: the one it opens with (above) and every change, whoever makes it
  // (a control, Random, a preset). A feature that is not offered cannot come back through any of them.
  const update = useCallback(
    (next: (prev: ThemeInput) => ThemeInput, merge?: boolean) =>
      change((prev) => restrict(next(prev), offered), merge),
    [change, offered],
  );
  const [panelOpen, setPanelOpen] = useState(true);
  const [locks, setLocks] = useState<Locks>({
    neutral: false,
    brand: false,
    surfaces: true,
    style: false,
  });
  const [tab, setTab] = useState<Tab>("generate");
  const [view, setView] = useState<Mode | "both">("light");
  const [scene, setScene] = useState<string>(SCENES[0].path);
  // Counts scene-button clicks, so a click on the current scene still navigates the preview back to it.
  const [navigation, setNavigation] = useState(0);
  const [device, setDevice] = useState<Device>("desktop");
  const [vision, setVision] = useState<Vision>("normal");
  const [layout, setLayout] = useState<PreviewLayout>("sidebar");
  const [measured, setMeasured] = useState<AuditRow[] | null>(null);
  const [shared, setShared] = useState(false);

  const set = useCallback(
    (patch: Partial<ThemeInput>) => update((prev) => ({ ...prev, ...patch })),
    [update],
  );

  // Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z, except while typing in a text field (the field has its own undo).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "TEXTAREA" ||
          (el.tagName === "INPUT" &&
            !["range", "color", "checkbox"].includes((el as HTMLInputElement).type)))
      )
        return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // `input` is always a complete, valid input: links pass normalizeInput and fields commit only valid values.
  const shown = useMemo(() => buildTheme(input), [input]);

  useEffect(() => {
    let cancelled = false;
    const id = setTimeout(() => {
      audit(shown.previewCss).then((r) => !cancelled && setMeasured(r));
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [shown.previewCss]);

  useEffect(() => {
    const id = setTimeout(
      () => window.history.replaceState(null, "", `#t=${encodeInput(input)}`),
      300,
    );
    return () => clearTimeout(id);
  }, [input]);

  // The brand roles come with the proposed output. Where it is not offered, the studio lists neither their
  // scene nor their measurements, so the counts below do not include a row that Checks does not show.
  const proposed = offered.has("proposed-output");
  const scenes = useMemo(() => SCENES.filter((s) => proposed || s.path !== "brand"), [proposed]);
  const rows = useMemo(
    () =>
      measured && !proposed ? measured.filter((r) => r.pair.group !== "brand-role") : measured,
    [measured, proposed],
  );

  const fails = rows?.filter((r) => !r.pass && r.pair.group !== "baseline").length ?? 0;
  const baseline = rows?.filter((r) => !r.pass && r.pair.group === "baseline").length ?? 0;

  const share = async () => {
    // The link keeps the search string, so it opens a studio that offers the same features as this one.
    await navigator.clipboard.writeText(
      `${window.location.origin}${STUDIO_PATH}${window.location.search}#t=${encodeInput(input)}`,
    );
    setShared(true);
    setTimeout(() => setShared(false), 1500);
  };

  const deviceButton = (d: Device, Icon: typeof MonitorIcon, label: string) => (
    <button
      key={d}
      type="button"
      aria-pressed={device === d}
      aria-label={label}
      title={label}
      onClick={() => setDevice(d)}
      className={`flex size-7 items-center justify-center rounded ${device === d ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
    >
      <Icon className="size-3.5" />
    </button>
  );

  return (
    <div className="flex h-full bg-background text-foreground">
      <VisionFilters />
      <aside
        hidden={!panelOpen}
        className="flex w-[380px] shrink-0 flex-col border-r border-border bg-card max-[900px]:w-[320px]"
      >
        <header className="flex items-center justify-between gap-2 px-4 pt-4 pb-2">
          <div className="min-w-0">
            <a
              href="/"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeftIcon className="size-3" />
              AppShell Docs
            </a>
            <h1 className="text-base font-semibold">Theme Studio</h1>
            <p className="truncate text-xs text-muted-foreground">Themes for AppShell</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              className="flex size-8 items-center justify-center rounded-md text-foreground hover:bg-accent disabled:text-muted-foreground disabled:opacity-50 disabled:hover:bg-transparent"
              onClick={undo}
              disabled={!canUndo}
              aria-label="Undo"
              title="Undo (Cmd/Ctrl+Z)"
            >
              <Undo2Icon className="size-4" />
            </button>
            <button
              type="button"
              className="flex size-8 items-center justify-center rounded-md text-foreground hover:bg-accent disabled:text-muted-foreground disabled:opacity-50 disabled:hover:bg-transparent"
              onClick={redo}
              disabled={!canRedo}
              aria-label="Redo"
              title="Redo (Shift+Cmd/Ctrl+Z)"
            >
              <Redo2Icon className="size-4" />
            </button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => update((prev) => randomize(prev, locks), false)}
            >
              <ShuffleIcon className="size-3.5" />
              Random
            </Button>
          </div>
        </header>
        <Tabs.Root
          value={tab}
          onValueChange={(v) => setTab(v as Tab)}
          variant="line"
          className="flex min-h-0 flex-1 flex-col"
        >
          <Tabs.List className="px-2">
            <Tabs.Tab value="generate">Generate</Tabs.Tab>
            <Tabs.Tab value="variables">Variables</Tabs.Tab>
            <Tabs.Tab value="checks">
              Checks
              <span className="ml-1 font-normal text-muted-foreground">
                {rows ? (fails === 0 ? "ok" : String(fails)) : "…"}
              </span>
            </Tabs.Tab>
            <Tabs.Tab value="export">Export</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="generate" className="min-h-0 flex-1 overflow-y-auto">
            <GeneratePanel
              input={input}
              theme={shown}
              set={set}
              locks={locks}
              setLocks={setLocks}
              offered={offered}
            />
          </Tabs.Panel>
          <Tabs.Panel value="variables" className="min-h-0 flex-1 overflow-y-auto">
            <VariablesPanel input={input} theme={shown} set={set} offered={offered} />
          </Tabs.Panel>
          <Tabs.Panel value="checks" className="min-h-0 flex-1 overflow-y-auto">
            <ChecksPanel theme={shown} rows={rows} />
          </Tabs.Panel>
          <Tabs.Panel value="export" className="min-h-0 flex-1 overflow-y-auto">
            <ExportPanel theme={shown} offered={offered} />
          </Tabs.Panel>
        </Tabs.Root>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2">
          <button
            type="button"
            className="flex size-8 items-center justify-center rounded-md text-foreground hover:bg-accent disabled:text-muted-foreground disabled:opacity-50 disabled:hover:bg-transparent"
            onClick={() => setPanelOpen((open) => !open)}
            aria-expanded={panelOpen}
            aria-label={panelOpen ? "Hide the controls" : "Show the controls"}
            title={panelOpen ? "Hide the controls" : "Show the controls"}
          >
            {panelOpen ? (
              <PanelLeftCloseIcon className="size-4" />
            ) : (
              <PanelLeftOpenIcon className="size-4" />
            )}
          </button>
          <div className="flex flex-wrap gap-1">
            {scenes.map((s) => (
              <button
                key={s.path}
                type="button"
                aria-pressed={scene === s.path}
                onClick={() => {
                  setScene(s.path);
                  setNavigation((n) => n + 1);
                }}
                className={`rounded-md px-2.5 py-1 text-xs ${scene === s.path ? "bg-secondary font-medium text-secondary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <span className="flex-1" />
          <button
            type="button"
            onClick={() => {
              setTab("checks");
              setPanelOpen(true);
            }}
            className="flex items-center gap-1"
            title="Open the checks"
          >
            {rows && (
              <Badge variant={fails === 0 ? "outline-success" : "outline-warning"}>
                {fails === 0 ? "Contrast: all pass" : `Contrast: ${fails} below the line`}
              </Badge>
            )}
            {rows && baseline > 0 && (
              <Badge variant="outline-neutral">{baseline} AppShell-wide</Badge>
            )}
          </button>
          <span role="group" aria-label="Preview mode">
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
                { value: "both", label: "Both" },
              ]}
            />
          </span>
          <span
            role="group"
            aria-label="Layout"
            title="Which AppShell layout the preview uses. Not part of the theme."
          >
            <Segmented
              value={layout}
              onChange={setLayout}
              options={[
                { value: "sidebar", label: "Side nav" },
                { value: "header", label: "Global header" },
              ]}
            />
          </span>
          <span className="inline-flex rounded-md border border-border bg-muted p-0.5">
            {deviceButton("desktop", MonitorIcon, "Desktop width")}
            {deviceButton("tablet", TabletIcon, "Tablet width, 820px")}
            {deviceButton("mobile", SmartphoneIcon, "Phone width, 390px")}
          </span>
          <select
            aria-label="Colour vision"
            title="How the preview is shown. The simulations are approximations."
            value={vision}
            onChange={(e) => setVision(e.target.value as Vision)}
            className="h-8 rounded-md border border-border bg-card px-2 text-xs text-foreground"
          >
            {VISION_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <Button size="sm" variant="ghost" onClick={share}>
            <LinkIcon className="size-3.5" />
            {shared ? "Link copied" : "Share"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            render={
              <a
                href={previewUrl(PREVIEW_PATH, {
                  scene,
                  mode: view === "dark" ? "dark" : "light",
                  layout,
                  theme: encodeInput(input),
                  offer: offered,
                })}
                target="_blank"
                rel="noreferrer"
              />
            }
          >
            <ExternalLinkIcon className="size-3.5" />
            Full screen
          </Button>
        </div>
        <PreviewHost
          css={shown.previewCss}
          view={view}
          scene={scene}
          navigation={navigation}
          device={device}
          vision={vision}
          layout={layout}
          offered={offered}
        />
      </main>
    </div>
  );
}
