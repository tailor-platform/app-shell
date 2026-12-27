import { useMemo, useState } from "react";
import {
  ALIAS_TOKENS,
  BRAND_ROLE_TOKENS,
  BRAND_TOKENS,
  CHART_TOKENS,
  NEUTRAL_STEPS,
  SHELL_TOKENS,
  SIDEBAR_EXTRA_TOKENS,
  SYSTEM_TOKENS,
  type Mode,
  type Ref,
  type ThemeInput,
  type TokenName,
} from "../engine/model.ts";
import { parseRef } from "../engine/share.ts";
import { isPrimitiveRef, resolveRef, type BuiltTheme } from "../engine/theme.ts";
import { breakdown, groupNames, tierOf, type Tier } from "../engine/tiers.ts";
import { NOTICES_PATH } from "../paths.ts";
import { APP_SHELL } from "./app-shell-tokens.ts";
import type { AuditRow } from "./audit.ts";
import { Segmented } from "./controls.tsx";
import type { Held, Offered } from "./offered.ts";

const GROUPS: {
  title: string;
  note?: string;
  tokens: readonly TokenName[];
  proposedOnly?: boolean;
  held?: Held;
}[] = [
  { title: "Brand", tokens: BRAND_TOKENS },
  { title: "System", tokens: SYSTEM_TOKENS },
  {
    title: "Coloured sidebar",
    note: "Set only when the sidebar has a colour. AppShell derives these from the brand tokens otherwise.",
    tokens: SIDEBAR_EXTRA_TOKENS,
  },
  {
    title: "Shared alias",
    note: "default.css derives --ring from --primary at 45% alpha. Here it reads a step.",
    tokens: ALIAS_TOKENS,
    proposedOnly: true,
  },
  { title: "Chart", tokens: CHART_TOKENS },
  { title: "Shell gradient", tokens: SHELL_TOKENS },
  {
    title: "Brand roles",
    note: "Proposed. AppShell has these eight roles for the status intents, not for the brand. Shown on the Brand roles scene; exported only with the proposed output.",
    tokens: BRAND_ROLE_TOKENS,
    held: "proposed-output",
  },
];

/** Where a group of tokens stands in AppShell's theme template. Export sorts the file's values by the same classes. */
const TIER_NOTE: Record<Tier, string> = {
  theme: "In AppShell's theme template.",
  inherit: "Outside the template: it says not to set these.",
  internal: "Outside the template: internal scale values.",
  intent: "Outside the template: status roles.",
  unlisted: "Outside the template.",
  new: "Outside the template: AppShell does not have these names.",
  tailwind: "Outside the template: Tailwind's own theme values.",
};
const tiersOf = (tokens: readonly TokenName[]) => [
  ...new Set(tokens.map((t) => tierOf(`--${t}`, APP_SHELL))),
];

const REF_OPTIONS: Ref[] = [
  "white",
  ...NEUTRAL_STEPS.map((s) => `gray-${s}`),
  ...Array.from({ length: 12 }, (_, i) => `brand-${i + 1}`),
  "brand-contrast",
  ...Array.from({ length: 12 }, (_, i) => `brand-a${i + 1}`),
  ...Array.from({ length: 12 }, (_, i) => `white-a${i + 1}`),
  ...Array.from({ length: 12 }, (_, i) => `black-a${i + 1}`),
];

const checker = "repeating-conic-gradient(var(--border) 0 25%, transparent 0 50%) 0 0 / 8px 8px";

export function VariablesPanel({
  input,
  theme,
  set,
  offered,
}: {
  input: ThemeInput;
  theme: BuiltTheme;
  set: (patch: Partial<ThemeInput>) => void;
  /** A group that belongs to a held feature is listed only where the studio offers that feature. */
  offered: Offered;
}) {
  const [mode, setMode] = useState<Mode>("light");
  const setOverride = (token: TokenName, ref: Ref | undefined) => {
    const next = { ...input.overrides[mode] };
    if (ref === undefined) delete next[token];
    else next[token] = ref;
    set({ overrides: { ...input.overrides, [mode]: next } });
  };
  const count =
    Object.keys(input.overrides.light).length + Object.keys(input.overrides.dark).length;

  return (
    <div>
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
        />
        <span className="text-xs text-muted-foreground">
          {count === 0 ? "No overrides" : `${count} override${count > 1 ? "s" : ""}`}
          {count > 0 && (
            <button
              type="button"
              className="ml-2 underline"
              onClick={() => set({ overrides: { light: {}, dark: {} } })}
            >
              Reset all
            </button>
          )}
        </span>
      </div>
      {GROUPS.map((g) => {
        const rows = g.tokens.filter((t) => theme.assign[mode][t] !== undefined);
        if (
          !rows.length ||
          (g.proposedOnly && input.target !== "proposed") ||
          (g.held && !offered.has(g.held))
        )
          return null;
        return (
          <section key={g.title} className="border-b border-border px-4 py-3">
            <h3 className="text-sm font-semibold text-foreground">{g.title}</h3>
            {tiersOf(g.tokens).map((tier) => (
              <p
                key={tier}
                className={`mt-1 text-xs ${tier === "theme" ? "text-muted-foreground" : "font-medium text-foreground"}`}
              >
                {TIER_NOTE[tier]}
              </p>
            ))}
            {g.note && <p className="mt-1 text-xs text-muted-foreground">{g.note}</p>}
            <div className="mt-2 flex flex-col gap-1.5">
              {rows.map((t) => {
                const ref = theme.assign[mode][t] as Ref;
                const overridden = input.overrides[mode][t] !== undefined;
                const custom = !isPrimitiveRef(ref);
                return (
                  <div key={t} className="flex items-center gap-2 text-xs">
                    <span
                      className="size-5 shrink-0 rounded border border-border"
                      style={{
                        background: `linear-gradient(${resolveRef(theme, mode, ref)}, ${resolveRef(theme, mode, ref)}), ${checker}`,
                      }}
                    />
                    <span
                      className="min-w-0 flex-1 truncate font-mono text-foreground"
                      title={`--${t}`}
                    >
                      {t}
                    </span>
                    <select
                      aria-label={`${t} reads`}
                      className="h-6 w-28 rounded border border-border bg-card px-1 font-mono text-xs text-foreground"
                      value={custom ? "__custom" : ref}
                      onChange={(e) =>
                        setOverride(
                          t,
                          e.target.value === "__custom"
                            ? resolveRef(theme, mode, ref)
                            : e.target.value,
                        )
                      }
                    >
                      {REF_OPTIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                      <option value="__custom">custom…</option>
                    </select>
                    {custom ? (
                      <input
                        aria-label={`${t} custom colour`}
                        className="h-6 w-20 rounded border border-border bg-card px-1 font-mono text-xs text-foreground"
                        defaultValue={ref}
                        key={ref}
                        onBlur={(e) => {
                          const next = parseRef(e.target.value.trim());
                          e.target.setAttribute("aria-invalid", String(next === null));
                          if (next !== null && next !== ref) setOverride(t, next);
                        }}
                        title="A colour: hex, rgb(), rgba(), hsl() or oklch()"
                      />
                    ) : (
                      <span className="w-20 truncate font-mono text-muted-foreground">
                        {resolveRef(theme, mode, ref)}
                      </span>
                    )}
                    <button
                      type="button"
                      className={`w-8 text-xs underline ${overridden ? "text-foreground" : "invisible"}`}
                      onClick={() => setOverride(t, undefined)}
                    >
                      reset
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

const nameList = (names: string[]) =>
  groupNames(names)
    .map((g) => (g.count > 1 ? `${g.name} (${g.count})` : g.name))
    .join(", ");

/**
 * Where the file's values fall in AppShell's own classes of tokens. AppShell's
 * theme template lists the tokens a theme sets and the ones it says not to
 * set; anything else the file writes is named here, so a choice that goes
 * past the template can be seen before the file is used.
 */
function FileContents({ css }: { css: string }) {
  const b = useMemo(() => breakdown(css, APP_SHELL), [css]);
  const outside: { label: string; detail: string }[] = [
    {
      n: b.root.inherit,
      label: `${b.root.inherit.length === 1 ? "token" : "tokens"} the template says not to set`,
    },
    { n: b.root.internal, label: "internal scale values" },
    { n: b.root.intent, label: "status roles" },
    { n: b.root.unlisted, label: "in AppShell, not in the template" },
    { n: b.root.new, label: "names AppShell does not have" },
    { n: b.root.tailwind, label: "Tailwind's own theme values" },
  ]
    .filter((row) => row.n.length > 0)
    .map((row) => ({ label: `${row.n.length} ${row.label}`, detail: nameList(row.n) }));
  for (const rule of b.scoped)
    outside.push({
      label: `${rule.names.length} values set under AppShell's markup`,
      detail: `${rule.selector}: ${nameList(rule.names)}`,
    });
  if (b.otherRules.length)
    outside.push({
      label: `${b.otherRules.length} rules without values`,
      detail: "The shell gradient's structure, copied from bloom.css as the template says.",
    });
  const row = "flex flex-col gap-0.5";
  return (
    <section
      aria-label="What this file sets"
      className="flex flex-col gap-2 rounded-md border border-border p-3 text-xs"
    >
      <h3 className="text-sm font-semibold text-foreground">What this file sets</h3>
      <div className={row}>
        <span className="font-medium text-foreground">Inside AppShell's theme template</span>
        <span className="text-foreground">
          {b.root.theme.length} of {APP_SHELL.section.size} tokens a theme sets
        </span>
        {b.notWritten.length > 0 && (
          <span className="break-words text-muted-foreground">
            Not in this file: {nameList(b.notWritten)}
          </span>
        )}
      </div>
      <div className={row}>
        <span className="font-medium text-foreground">Outside the template</span>
        {outside.length === 0 ? (
          <span className="text-foreground">Nothing</span>
        ) : (
          outside.map((o) => (
            <span key={o.label} className={row}>
              <span className="text-foreground">{o.label}</span>
              <span className="break-words text-muted-foreground">{o.detail}</span>
            </span>
          ))
        )}
      </div>
    </section>
  );
}

export function ExportPanel({ theme, offered }: { theme: BuiltTheme; offered: Offered }) {
  const [copied, setCopied] = useState(false);
  const slug =
    theme.input.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "brand";
  const snippet = `@import "tailwindcss";\n@import "@tailor-platform/app-shell/styles";\n@import "./themes/${slug}.css";`;
  const copy = async () => {
    await navigator.clipboard.writeText(theme.css);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([theme.css], { type: "text/css;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}.css`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const button =
    "h-8 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-accent";
  return (
    <div className="flex flex-col gap-3 px-4 py-4">
      <p className="text-xs text-muted-foreground">
        {theme.input.target === "current"
          ? "One file with both modes, written for AppShell as published: plain values for the tokens a theme sets today."
          : "One file with both modes, proposed form: the scales first, then the tokens that read them. AppShell does not read the brand roles yet."}{" "}
        {theme.css.split("\n").length} lines.
        {offered.has("proposed-output") && " Change the form under Generate, Output for."}
      </p>
      <FileContents css={theme.css} />
      <div className="flex gap-2">
        <button type="button" className={button} onClick={copy}>
          {copied ? "Copied" : "Copy CSS"}
        </button>
        <button type="button" className={button} onClick={download}>
          Download {slug}.css
        </button>
      </div>
      <pre className="overflow-auto rounded-md border border-border bg-muted p-2 text-xs text-foreground">
        {snippet}
      </pre>
      <textarea
        readOnly
        aria-label="Theme CSS"
        value={theme.css}
        className="h-[60vh] w-full resize-none rounded-md border border-border bg-card p-2 font-mono text-xs leading-relaxed text-foreground"
      />
      <p className="text-xs text-muted-foreground">
        The colour scales use values from Radix Colors and Tailwind CSS.{" "}
        <a
          className="underline hover:text-foreground"
          href={NOTICES_PATH}
          target="_blank"
          rel="noopener noreferrer"
        >
          Third-party notices
        </a>
      </p>
    </div>
  );
}

const GROUP_LABEL: Record<string, string> = {
  theme: "Theme pairs",
  "brand-role": "Brand roles (proposed)",
  baseline: "AppShell-wide (also below the line in a shipped palette)",
};

export function ChecksPanel({ theme, rows }: { theme: BuiltTheme; rows: AuditRow[] | null }) {
  const [all, setAll] = useState(false);
  if (!rows) return <p className="px-4 py-4 text-xs text-muted-foreground">Measuring…</p>;
  return (
    <div>
      <section className="border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground">Notes from the rules</h3>
        {theme.notes.length === 0 ? (
          <p className="mt-1 text-xs text-muted-foreground">No rule changed a step.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1.5 text-xs text-foreground">
            {theme.notes.map((n, i) => (
              <li key={i} className="flex gap-2">
                <span className="w-9 shrink-0 text-muted-foreground">{n.mode}</span>
                <span>{n.text}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="flex items-center justify-between border-b border-border px-4 py-2 text-xs text-muted-foreground">
        <span>WCAG contrast. Text 4.5:1, non-text 3:1. {rows.length} measurements.</span>
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> show
          passing
        </label>
      </div>
      {(["theme", "brand-role", "baseline"] as const).map((g) => {
        const inGroup = rows.filter((r) => r.pair.group === g);
        // The studio passes no brand-role rows where the proposed output is not offered.
        if (!inGroup.length) return null;
        const fails = inGroup.filter((r) => !r.pass);
        const shown = all ? inGroup : fails;
        return (
          <section key={g} className="border-b border-border px-4 py-3">
            <h3 className="text-sm font-semibold text-foreground">
              {GROUP_LABEL[g]}: {fails.length === 0 ? "all pass" : `${fails.length} below the line`}
              <span className="ml-1 font-normal text-muted-foreground">of {inGroup.length}</span>
            </h3>
            <ul className="mt-2 flex flex-col gap-1 text-xs">
              {shown.map((r) => (
                <li key={r.pair.id + r.mode} className="flex items-baseline gap-2">
                  <span className="w-9 shrink-0 text-muted-foreground">{r.mode}</span>
                  <span
                    className={`w-12 shrink-0 font-mono ${r.pass ? "text-muted-foreground" : "font-semibold text-foreground"}`}
                  >
                    {r.ratio.toFixed(2)}
                  </span>
                  <span className="w-10 shrink-0 text-muted-foreground">
                    {r.pass ? "pass" : `< ${r.pair.min}`}
                  </span>
                  <span className="min-w-0 text-foreground">
                    {r.pair.id}
                    <span className="block text-muted-foreground">{r.pair.where}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
