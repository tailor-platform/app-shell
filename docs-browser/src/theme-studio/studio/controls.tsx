import Color from "colorjs.io";
import { LockIcon, LockOpenIcon } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import {
  BRAND_PICKS,
  NEUTRAL_FAMILIES,
  NEUTRAL_STEPS,
  PRESETS,
  SURFACE_CHOICES,
  DEFAULT_INPUT,
  type Mode,
  type NeutralFamily,
  type Surfaces,
  type ThemeInput,
} from "../engine/model.ts";
import { neutralScale } from "../engine/scales.ts";
import { cleanName, isHex } from "../engine/share.ts";
import type { BuiltTheme } from "../engine/theme.ts";
import type { Offered } from "./offered.ts";

export type LockKey = "neutral" | "brand" | "surfaces" | "style";
export type Locks = Record<LockKey, boolean>;

const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

export function randomize(input: ThemeInput, locks: Locks): ThemeInput {
  const next: ThemeInput = { ...input, overrides: { light: {}, dark: {} } };
  if (!locks.brand) {
    const c = new Color("oklch", [
      0.45 + Math.random() * 0.27,
      0.11 + Math.random() * 0.1,
      Math.random() * 360,
    ]);
    next.brand = c
      .to("srgb")
      .toGamut({ method: "clip" })
      .toString({ format: "hex", collapse: false });
  }
  if (!locks.neutral) {
    next.neutral = pick(NEUTRAL_FAMILIES);
    next.neutralTint = pick([0.5, 1, 1, 1.5]);
  }
  if (!locks.surfaces) {
    next.surfaces = {
      light: {
        page: pick(SURFACE_CHOICES.light.page),
        card: "white",
        sidebar: pick(SURFACE_CHOICES.light.sidebar),
      },
      dark: {
        page: "gray-950",
        card: pick(SURFACE_CHOICES.dark.card),
        sidebar: pick(SURFACE_CHOICES.dark.sidebar),
      },
    };
    next.borderStrength = pick([1, 1, 2] as const);
    next.sidebarStyle = pick([
      "neutral",
      "neutral",
      "neutral",
      "tint",
      "brand",
      "inverse",
    ] as const);
  }
  if (!locks.style) {
    next.tint = pick(["neutral", "brand"] as const);
    next.shell = Math.random() < 0.35;
    next.radius = pick([0.375, 0.5, 0.625, 0.75, 1]);
    next.chart = pick(["brand", "categorical"] as const);
  }
  return next;
}

// ── small building blocks (plain elements, styled with the default AppShell tokens) ──

export const Section = ({
  title,
  hint,
  lock,
  onLock,
  children,
}: {
  title: string;
  hint?: string;
  lock?: boolean;
  onLock?: () => void;
  children: ReactNode;
}) => (
  <section className="border-b border-border px-4 py-4">
    <div className="mb-2 flex items-center justify-between">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {onLock && (
        <button
          type="button"
          onClick={onLock}
          aria-pressed={lock}
          title={lock ? "Locked: Random keeps this group" : "Random changes this group"}
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          {lock ? <LockIcon className="size-3.5" /> : <LockOpenIcon className="size-3.5" />}
        </button>
      )}
    </div>
    {hint && <p className="mb-3 text-xs text-muted-foreground">{hint}</p>}
    <div className="flex flex-col gap-3">{children}</div>
  </section>
);

/**
 * A labelled row. The controls sit in a group named by the label. A <label>
 * element is not used: wrapping several buttons in one would give each button
 * the whole row as its name.
 */
export const Row = ({ label, children }: { label: string; children: ReactNode }) => {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3 text-xs text-foreground">
      <span id={id} className="shrink-0 text-muted-foreground">
        {label}
      </span>
      <span role="group" aria-labelledby={id} className="flex min-w-0 items-center gap-2">
        {children}
      </span>
    </div>
  );
};

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <span className="inline-flex rounded-md border border-border bg-muted p-0.5">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded px-2 py-1 text-xs ${o.value === value ? "bg-card font-medium text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
        >
          {o.label}
        </button>
      ))}
    </span>
  );
}

const selectClass = "h-7 rounded-md border border-border bg-card px-2 text-xs text-foreground";

const Strip = ({ colors, labels }: { colors: string[]; labels?: string[] }) => (
  <span className="flex h-6 w-full overflow-hidden rounded border border-border">
    {colors.map((c, i) => (
      <span
        key={i}
        className="flex-1"
        style={{ background: c }}
        title={`${labels?.[i] ?? i + 1}: ${c}`}
      />
    ))}
  </span>
);

/**
 * The brand colour field. What is being typed stays in the field; only a
 * complete hex becomes the theme's brand colour, so the theme input never
 * holds a half-typed value.
 */
function BrandField({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const ok = isHex(draft);
  return (
    <>
      <Row label="Brand colour">
        <input
          type="color"
          aria-label="Brand colour"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-9 cursor-pointer rounded border border-border bg-card p-0.5"
        />
        <input
          aria-label="Brand colour, hex"
          className={`${selectClass} w-24 font-mono`}
          value={draft}
          onChange={(e) => {
            const next = e.target.value.trim();
            setDraft(next);
            if (isHex(next)) onChange(next.toLowerCase());
          }}
          aria-invalid={!ok}
          aria-describedby={ok ? undefined : "brand-hex-error"}
        />
      </Row>
      {!ok && (
        <p id="brand-hex-error" role="alert" className="text-xs font-medium text-danger-text">
          Enter a 6-digit hex colour, for example #4f46e5. The preview keeps the last valid colour.
        </p>
      )}
    </>
  );
}

const FAMILY_LABEL: Record<NeutralFamily, string> = {
  neutral: "Neutral",
  stone: "Stone",
  zinc: "Zinc",
  gray: "Gray",
  slate: "Slate",
  brand: "Brand tint",
};

export function GeneratePanel({
  input,
  theme,
  set,
  locks,
  setLocks,
  offered,
}: {
  input: ThemeInput;
  theme: BuiltTheme;
  set: (patch: Partial<ThemeInput>) => void;
  locks: Locks;
  setLocks: (l: Locks) => void;
  /** The held features this studio offers. One that is not offered has no control here. */
  offered: Offered;
}) {
  const toggle = (k: LockKey) => () => setLocks({ ...locks, [k]: !locks[k] });
  const setSurface = (mode: Mode, key: keyof Surfaces, value: string) =>
    set({ surfaces: { ...input.surfaces, [mode]: { ...input.surfaces[mode], [key]: value } } });

  return (
    <div>
      <Section title="Start from">
        <Row label="Preset">
          <select
            aria-label="Preset"
            className={selectClass}
            value=""
            onChange={(e) => {
              const p = PRESETS[Number(e.target.value)];
              if (p)
                set({
                  ...DEFAULT_INPUT,
                  ...p.input,
                  name: input.name,
                  target: input.target,
                  overrides: { light: {}, dark: {} },
                });
            }}
          >
            <option value="">Choose…</option>
            {PRESETS.map((p, i) => (
              <option key={p.label} value={i}>
                {p.label}
              </option>
            ))}
          </select>
        </Row>
        {offered.has("proposed-output") && (
          <>
            <Row label="Output for">
              <Segmented
                value={input.target}
                onChange={(v) => set({ target: v })}
                options={[
                  { value: "current", label: "AppShell today" },
                  { value: "proposed", label: "Scales (proposed)" },
                ]}
              />
            </Row>
            <p className="text-xs text-muted-foreground">
              {input.target === "current"
                ? "Plain values for the tokens AppShell themes set today. Works by importing the file."
                : "Scales, tokens that read them, the ring as a step and the brand roles. Needs AppShell to accept these definitions."}
            </p>
          </>
        )}
        <Row label="Name">
          <input
            aria-label="Theme name"
            className={`${selectClass} w-40`}
            value={input.name}
            onChange={(e) => set({ name: cleanName(e.target.value) })}
          />
        </Row>
      </Section>

      <Section
        title="Neutral scale"
        hint="The gray family that surfaces, text and borders read. 11 steps, the same in light and dark."
        lock={locks.neutral}
        onLock={toggle("neutral")}
      >
        <div className="flex flex-col gap-1.5">
          {NEUTRAL_FAMILIES.map((f) => {
            const scale = neutralScale(f, input.brand, input.neutralTint);
            return (
              <button
                key={f}
                type="button"
                aria-pressed={input.neutral === f}
                onClick={() => set({ neutral: f })}
                className={`flex items-center gap-2 rounded-md border p-1.5 text-left text-xs ${input.neutral === f ? "border-foreground bg-card" : "border-transparent hover:bg-accent"}`}
              >
                <span className="w-16 shrink-0 text-foreground">{FAMILY_LABEL[f]}</span>
                <Strip colors={NEUTRAL_STEPS.map((s) => scale[s])} labels={[...NEUTRAL_STEPS]} />
              </button>
            );
          })}
        </div>
        {input.neutral === "brand" && (
          <Row label={`Tint strength ${Math.round(input.neutralTint * 100)}%`}>
            <input
              aria-label="Tint strength"
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={input.neutralTint}
              onChange={(e) => set({ neutralTint: Number(e.target.value) })}
              className="w-36"
            />
          </Row>
        )}
      </Section>

      <Section
        title="Brand scale"
        hint="One colour in, 12 steps out per mode. Step 9 is the fill, step 11 is the text."
        lock={locks.brand}
        onLock={toggle("brand")}
      >
        <BrandField value={input.brand} onChange={(brand) => set({ brand })} />
        <div className="flex flex-wrap gap-1">
          {BRAND_PICKS.map(([name, hex]) => (
            <button
              key={name}
              type="button"
              title={`${name} ${hex}`}
              aria-label={name}
              onClick={() => set({ brand: hex })}
              className={`size-5 rounded-full border ${input.brand.toLowerCase() === hex ? "border-foreground ring-2 ring-border" : "border-border"}`}
              style={{ background: hex }}
            />
          ))}
        </div>
        {(["light", "dark"] as Mode[]).map((m) => (
          <div key={m} className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-8 shrink-0">{m}</span>
            <Strip
              colors={Array.from({ length: 12 }, (_, i) => theme.primitives[m][`brand-${i + 1}`])}
            />
          </div>
        ))}
        <Row label="Fill, light mode">
          <Segmented
            value={input.solid.light}
            onChange={(v) => set({ solid: { ...input.solid, light: v } })}
            options={[
              { value: "brand", label: "Brand colour" },
              { value: "contrast", label: "Keep 3:1" },
            ]}
          />
        </Row>
        <Row label="Fill, dark mode">
          <Segmented
            value={input.solid.dark}
            onChange={(v) => set({ solid: { ...input.solid, dark: v } })}
            options={[
              { value: "brand", label: "Brand colour" },
              { value: "contrast", label: "Keep 3:1" },
            ]}
          />
        </Row>
        <Row label="Text on fill">
          <Segmented
            value={input.onSolid}
            onChange={(v) => set({ onSolid: v })}
            options={[
              { value: "auto", label: "Auto" },
              { value: "white", label: "Always white" },
            ]}
          />
        </Row>
      </Section>

      <Section
        title="Surfaces"
        hint={`Which step each surface reads.${offered.has("sidebar-colour") ? " The sidebar can read the brand scale instead of the neutral one." : ""}`}
        lock={locks.surfaces}
        onLock={toggle("surfaces")}
      >
        {offered.has("sidebar-colour") && (
          <Row label="Sidebar colour">
            <Segmented
              value={input.sidebarStyle}
              onChange={(v) => set({ sidebarStyle: v })}
              options={[
                { value: "neutral", label: "Neutral" },
                { value: "tint", label: "Brand tint" },
                { value: "brand", label: "Brand" },
                { value: "inverse", label: "Dark" },
              ]}
            />
          </Row>
        )}
        {offered.has("sidebar-colour") && input.sidebarStyle !== "neutral" && (
          <p className="text-xs text-muted-foreground">
            {input.shell
              ? "Not applied with the shell gradient: the gradient shows through a transparent sidebar."
              : "The sidebar's text, current item and search field get colours that keep 4.5:1 on it."}
          </p>
        )}
        {(["light", "dark"] as Mode[]).map((m) => (
          <div key={m} className="flex flex-col gap-2">
            <span className="text-xs font-medium text-foreground">
              {m === "light" ? "Light" : "Dark"}
            </span>
            {(["page", "card", "sidebar"] as (keyof Surfaces)[])
              .filter((k) => k !== "sidebar" || theme.sidebarScope[m] === null)
              .map((k) => (
                <Row key={k} label={k[0].toUpperCase() + k.slice(1)}>
                  <span
                    className="size-5 rounded border border-border"
                    style={{ background: theme.primitives[m][input.surfaces[m][k]] }}
                  />
                  <select
                    aria-label={`${m} ${k} reads`}
                    className={selectClass}
                    value={input.surfaces[m][k]}
                    onChange={(e) => setSurface(m, k, e.target.value)}
                  >
                    {SURFACE_CHOICES[m][k].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </Row>
              ))}
          </div>
        ))}
        <Row label="Border">
          <Segmented
            value={input.borderStrength}
            onChange={(v) => set({ borderStrength: v })}
            options={[
              { value: 1, label: "Subtle" },
              { value: 2, label: "Medium" },
              { value: 3, label: "Strong" },
            ]}
          />
        </Row>
      </Section>

      <Section title="Style" lock={locks.style} onLock={toggle("style")}>
        <Row label="Secondary, accent, muted">
          <Segmented
            value={input.tint}
            onChange={(v) => set({ tint: v })}
            options={[
              { value: "neutral", label: "Neutral" },
              { value: "brand", label: "Brand tint" },
            ]}
          />
        </Row>
        <Row label="Shell gradient">
          <Segmented
            value={input.shell ? "on" : "off"}
            onChange={(v) => set({ shell: v === "on" })}
            options={[
              { value: "off", label: "Flat" },
              { value: "on", label: "Gradient" },
            ]}
          />
        </Row>
        <Row label="Chart colours">
          <Segmented
            value={input.chart}
            onChange={(v) => set({ chart: v })}
            options={[
              { value: "brand", label: "From brand" },
              { value: "categorical", label: "Fixed set" },
              { value: "custom", label: "Custom" },
            ]}
          />
        </Row>
        {input.chart === "custom" && (
          <Row label="Series 1 to 5">
            {input.chartSeeds.map((hex, i) => (
              <input
                key={i}
                type="color"
                aria-label={`Chart series ${i + 1}`}
                value={hex}
                onChange={(e) =>
                  set({
                    chartSeeds: input.chartSeeds.map((old, j) => (j === i ? e.target.value : old)),
                  })
                }
                className="h-7 w-8 cursor-pointer rounded border border-border bg-card p-0.5"
              />
            ))}
          </Row>
        )}
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span className="w-8 shrink-0">light</span>
          <Strip
            colors={[1, 2, 3, 4, 5].map(
              (i) =>
                theme.primitives.light[theme.assign.light[`chart-${i}` as "chart-1"] as string] ??
                (theme.assign.light[`chart-${i}` as "chart-1"] as string),
            )}
          />
        </div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span className="w-8 shrink-0">dark</span>
          <Strip
            colors={[1, 2, 3, 4, 5].map(
              (i) =>
                theme.primitives.dark[theme.assign.dark[`chart-${i}` as "chart-1"] as string] ??
                (theme.assign.dark[`chart-${i}` as "chart-1"] as string),
            )}
          />
        </div>
        <Row label={`Radius ${input.radius}rem`}>
          <input
            aria-label="Radius in rem"
            type="range"
            min={0}
            max={1.25}
            step={0.125}
            value={input.radius}
            onChange={(e) => set({ radius: Number(e.target.value) })}
            className="w-36"
          />
        </Row>
      </Section>
    </div>
  );
}
