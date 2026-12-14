import { useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  CodeXmlIcon,
  CommandIcon,
  FlaskConicalIcon,
  KeyRoundIcon,
  LanguagesIcon,
  LayoutGridIcon,
  PanelLeftIcon,
  RouteIcon,
  ShieldCheckIcon,
  SunMoonIcon,
  TableIcon,
} from "lucide-react";

import { Link } from "@tailor-platform/app-shell";
import { version } from "@tailor-platform/app-shell/package.json";

import { Code } from "./Code";
import RECENT_RELEASES from "virtual:recent-releases";

import { releaseHref } from "./releases";

const CONTAINER = "mx-auto w-full max-w-[1200px] px-6";

function Label({ children }: { children: ReactNode }) {
  return <span className="text-sm font-normal text-(--h-accent-text)">{children}</span>;
}

function Heading({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2
      className={`home-display m-0 text-[clamp(30px,3.6vw,52px)] leading-[1.05] font-semibold ${className}`}
    >
      {children}
    </h2>
  );
}

// ✅ Reusable Component: shell command that copies itself; the icon confirms the copy.
function InstallCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(command);
      ok = true;
    } catch {
      // Clipboard API blocked (permissions, insecure context): fall back to a hidden textarea.
      const area = document.createElement("textarea");
      area.value = command;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      ok = document.execCommand("copy");
      area.remove();
    }
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={copied ? "Copied install command" : `Copy install command: ${command}`}
      className="group flex h-11 max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-[10px] border border-(--h-line) bg-(--h-card) pr-2 pl-3.5 font-mono text-[12px] whitespace-nowrap shadow-(--h-inner) transition-colors hover:border-(--h-faint) sm:gap-2.5 sm:pl-4 sm:text-[13px]"
    >
      <span className="shrink-0 text-(--h-faint)">$</span>
      {/* One line on every screen; very narrow phones cut the end off instead of wrapping. */}
      <span className="min-w-0 truncate">{command}</span>
      <span
        aria-hidden
        className="ml-1 flex size-7 shrink-0 items-center justify-center rounded-md text-(--h-faint) transition-colors group-hover:bg-(--h-tint) group-hover:text-(--h-fg)"
      >
        {copied ? (
          <CheckIcon className="size-3.5 text-green-500" />
        ) : (
          <CopyIcon className="size-3.5" />
        )}
      </span>
      <span role="status" className="sr-only">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </button>
  );
}

// 🔽 Hero
export function Hero() {
  return (
    <section className="flex flex-col items-center gap-6 px-6 pt-28 pb-24 text-center">
      {/* The version comes from the package and the link jumps to the releases
          list built from the changelog, so the badge never needs hand edits. */}
      <a
        href="#whats-new"
        className="inline-flex items-center gap-2.5 rounded-full border border-(--h-line) bg-(--h-card) py-1 pr-3 pl-1 text-[13px] text-(--h-sub) shadow-(--h-inner) transition-colors hover:text-(--h-fg)"
      >
        <span className="rounded-full bg-(--h-tint) px-2 py-0.5 text-xs font-medium text-(--h-accent-text) tabular-nums">
          v{version}
        </span>
        See what’s new →
      </a>
      <h1 className="home-display home-hero-title m-0 max-w-[900px] text-[clamp(44px,6.4vw,84px)] leading-none font-semibold">
        {/* Connecting words in the solid text colour; the product's job carries a
            slowly moving brand-blue gradient, echoing the Aurora background. */}
        The <span className="home-hero-accent whitespace-nowrap">agent-ready</span>
        <br className="max-sm:hidden" /> UI library for{" "}
        <span className="home-hero-accent">ERP</span>
      </h1>
      <p className="m-0 max-w-[880px] text-lg leading-relaxed text-balance text-(--h-sub)">
        Keyboard-first, with auth, routing and navigation already wired. Components, patterns and
        docs ship together, so your team and its coding agents build screens the same way.
      </p>
      <div className="flex flex-wrap justify-center gap-2.5">
        <Link
          to="/guides/quickstart"
          className="flex h-11 items-center gap-1.5 rounded-[10px] bg-(--h-accent) px-5 text-sm font-semibold text-(--h-accent-fg)"
        >
          Get started <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
        <InstallCommand command="pnpm add @tailor-platform/app-shell" />
      </div>
    </section>
  );
}

// 🔽 Capabilities strip
const CAPABILITIES = [
  { icon: KeyRoundIcon, title: "Auth built in", body: "OAuth2 with DPoP against Tailor Platform." },
  {
    icon: RouteIcon,
    title: "File-based routing",
    body: "Folders become routes, typed end to end.",
  },
  {
    icon: PanelLeftIcon,
    title: "Sidebar from pages",
    body: "Navigation generated from page metadata.",
  },
  { icon: CommandIcon, title: "Command palette", body: "Every page searchable with ⌘K." },
  { icon: ShieldCheckIcon, title: "Route guards", body: "Hide a page everywhere with one guard." },
  { icon: LanguagesIcon, title: "English and 日本語", body: "Localized labels and page titles." },
  {
    icon: SunMoonIcon,
    title: "Themes and dark mode",
    body: "Tokens, presets and Tailwind utilities.",
  },
  {
    icon: FlaskConicalIcon,
    title: "Testing providers",
    body: "Memory routing and auth for UI tests.",
  },
];

export function Capabilities() {
  return (
    <section className={`${CONTAINER} flex flex-col gap-10 py-28`}>
      <div className="flex flex-wrap items-end gap-x-12 gap-y-4">
        <div className="flex flex-[1_1_460px] flex-col gap-3.5">
          <Label>What the shell handles</Label>
          <Heading>The parts every ERP app needs, already wired</Heading>
        </div>
        <p className="m-0 flex-[1_1_320px] text-base leading-relaxed text-(--h-sub)">
          You write business screens. These come with the shell, configured once and consistent on
          every page.
        </p>
      </div>
      {/* Rounded like the other sections' cards; the inner grid tucks its last
          column and row lines under the frame so the corners curve cleanly. */}
      <div className="overflow-hidden rounded-[14px] border border-(--h-line) bg-(--h-card) shadow-(--h-inner)">
        <div className="-mr-px -mb-px grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))]">
          {CAPABILITIES.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="flex flex-col gap-3 border-r border-b border-(--h-line) p-6"
            >
              <span className="flex size-11 items-center justify-center rounded-[10px] border border-(--h-line) bg-(--h-tint)">
                <Icon
                  className="size-[22px] text-(--h-accent-text)"
                  strokeWidth={1.5}
                  aria-hidden
                />
              </span>
              <strong className="text-base font-semibold tracking-[-0.02em]">{title}</strong>
              <span className="text-sm leading-normal text-(--h-sub)">{body}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// 🔽 Why AppShell: one declaration, four generated pieces
function GenCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-(--h-line) bg-(--h-card) p-3.5 shadow-(--h-inner)">
      <span className="text-xs font-normal text-(--h-faint)">{label}</span>
      {children}
    </div>
  );
}

export function Why() {
  return (
    <section className={`${CONTAINER} flex flex-col items-center gap-14 py-32`}>
      <div className="flex max-w-[760px] flex-col items-center gap-3.5 text-center">
        <Label>Why AppShell</Label>
        <Heading>Write the page. AppShell builds the shell around it.</Heading>
        <p className="m-0 text-[17px] leading-relaxed text-balance text-(--h-sub)">
          One declaration on each page feeds the sidebar, breadcrumbs, command palette and route
          guards, so they never drift apart.
        </p>
      </div>
      <div className="flex w-full flex-col items-center justify-center gap-5 xl:flex-row">
        <div className="home-frame w-full max-w-[480px] min-w-0 xl:flex-[1_1_400px]">
          <div className="bg-(--h-code-bg)">
            <div className="flex items-center gap-2 border-b border-(--h-code-line) px-3.5 py-2.5 text-xs text-(--h-code-dim)">
              <span className="rounded-full bg-(--h-accent) px-2 py-px font-medium text-white">
                You write
              </span>
              <span className="font-mono">purchase-orders/page.tsx</span>
            </div>
            <Code
              className="p-[18px] text-[12.5px]"
              code={`PurchaseOrdersPage.appShellPageProps = {
  meta: {
    title: "Purchase orders",
    icon: <FileText />,
  },
  guards: [buyerGuard],
} satisfies AppShellPageProps;`}
            />
          </div>
        </div>
        <Beams />
        <div className="grid w-full max-w-[560px] min-w-0 xl:flex-[1_1_440px] grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2.5 text-[13px]">
          <GenCard label="Sidebar">
            <div className="flex flex-col gap-0.5">
              <span className="px-2 py-1 text-xs text-(--h-faint)">Purchasing</span>
              <span className="rounded-md bg-(--h-tint) px-2 py-1.5 font-medium text-(--h-accent-text)">
                Purchase orders
              </span>
              <span className="px-2 py-1.5 text-(--h-sub)">Receiving</span>
            </div>
          </GenCard>
          <GenCard label="Breadcrumb">
            <span>
              <span className="text-(--h-faint)">Purchasing / </span>Purchase orders
              <span className="text-(--h-faint)"> / </span>PO-1042
            </span>
          </GenCard>
          <GenCard label="Command palette">
            <div className="overflow-hidden rounded-lg border border-(--h-line)">
              <div className="border-b border-(--h-line) px-2.5 py-1.5 text-(--h-faint)">
                purch<span className="text-(--h-accent)">|</span>
              </div>
              <div className="flex bg-(--h-tint) px-2.5 py-1.5">
                Purchase orders<span className="ml-auto text-(--h-faint)">↵</span>
              </div>
            </div>
          </GenCard>
          <GenCard label="Route guard">
            <div className="flex flex-col gap-1.5">
              <span className="flex items-center gap-2">
                <span className="size-[7px] rounded-full bg-(--success-solid) shadow-[0_0_8px_var(--success-solid)]" />
                Buyer sees the page
              </span>
              <span className="flex items-center gap-2 text-(--h-faint)">
                <span className="size-[7px] rounded-full border-[1.5px] border-(--h-faint)" />
                Others: hidden everywhere
              </span>
            </div>
          </GenCard>
        </div>
      </div>
    </section>
  );
}

// ✅ Reusable Component: curved connector between a source and the pieces it generates.
// Points right when the code and cards sit side by side (xl and up), down when they stack.
function Beams() {
  const ends = [30, 90, 150, 210];
  const beam = (d: string, key: number) => (
    <path key={key} d={d} fill="none" stroke="url(#home-beam)" strokeWidth="1.5" />
  );
  const label = (x: number, y: number) => (
    <>
      <rect
        x={x - 28}
        y={y - 12}
        width="56"
        height="24"
        rx="12"
        fill="var(--h-card)"
        stroke="var(--h-line)"
      />
      <text x={x} y={y + 4} textAnchor="middle" fontSize="10" fill="var(--h-accent-text)">
        builds
      </text>
    </>
  );
  return (
    <>
      <svg aria-hidden width="0" height="0" className="absolute">
        <defs>
          <linearGradient id="home-beam" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--h-accent)" stopOpacity="0.9" />
            <stop offset="1" stopColor="var(--h-accent)" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="home-beam-down" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--h-accent)" stopOpacity="0.9" />
            <stop offset="1" stopColor="var(--h-accent)" stopOpacity="0.2" />
          </linearGradient>
        </defs>
      </svg>
      <svg
        aria-hidden
        width="120"
        height="240"
        viewBox="0 0 120 240"
        className="hidden shrink-0 overflow-visible xl:block"
      >
        {ends.map((y) => beam(`M0 120 C 60 120, 60 ${y}, 120 ${y}`, y))}
        <circle cx="0" cy="120" r="4" fill="var(--h-accent)" />
        {ends.map((y) => (
          <circle key={y} cx="120" cy={y} r="3" fill="var(--h-accent)" />
        ))}
        {label(60, 120)}
      </svg>
      <svg
        aria-hidden
        width="240"
        height="120"
        viewBox="0 0 240 120"
        className="shrink-0 overflow-visible xl:hidden"
      >
        {ends.map((x) => (
          <path
            key={x}
            d={`M120 0 C 120 60, ${x} 60, ${x} 120`}
            fill="none"
            stroke="url(#home-beam-down)"
            strokeWidth="1.5"
          />
        ))}
        <circle cx="120" cy="0" r="4" fill="var(--h-accent)" />
        {ends.map((x) => (
          <circle key={x} cx={x} cy="120" r="3" fill="var(--h-accent)" />
        ))}
        {label(120, 60)}
      </svg>
    </>
  );
}

// 🔽 Developer experience: feature tabs switch the code window
const DEV_TABS = [
  {
    title: "Typed end to end",
    body: "Modules, routes and guards checked at compile time.",
    file: "purchase-orders/page.tsx",
    code: `const PurchaseOrdersPage = () => <PurchaseOrderTable />;

PurchaseOrdersPage.appShellPageProps = {
  meta: { title: "Purchase orders", icon: <FileText /> },
  guards: [authGuard],
} satisfies AppShellPageProps;`,
  },
  {
    title: "Confirmations built in",
    body: "ActionPanel handles pending, errors and retry.",
    file: "order-actions.tsx",
    code: `<ActionPanel
  title="Order Actions"
  actions={[{
    key: "delete",
    label: "Delete order",
    variant: "destructive",
    confirmation: {
      title: "Delete order ORD-1024?",
      description: "This cannot be undone.",
    },
    onClick: async () => await deleteOrder(orderId),
  }]}
/>`,
  },
  {
    title: "Docs your agent reads",
    body: "Shipped in the package, matched to your version.",
    file: "AGENTS.md",
    code: `# AGENTS.md

## Building UI
Before building UI with AppShell, read
node_modules/@tailor-platform/app-shell/dist/docs/AGENTS.md
It indexes the docs for your installed version.`,
  },
];

export function DevSection() {
  const [on, setOn] = useState(0);
  const active = DEV_TABS[on];
  return (
    <section className={`${CONTAINER} flex flex-wrap items-center gap-14 py-32`}>
      <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-4.5">
        <Label>For the people writing it</Label>
        <Heading>Typed from the module down to the button</Heading>
        <p className="m-0 text-[17px] leading-relaxed text-(--h-sub)">
          Routes, guards and context are checked at compile time. Components share one API shape,
          and the docs your agent reads ship in the same package.
        </p>
        <div
          role="tablist"
          aria-label="Code examples"
          className="mt-1.5 flex flex-col border-t border-(--h-line)"
        >
          {DEV_TABS.map((t, i) => (
            <button
              key={t.title}
              type="button"
              role="tab"
              aria-selected={i === on}
              onClick={() => setOn(i)}
              className={`flex cursor-pointer flex-col gap-0.5 border-b border-l-2 border-b-(--h-line) py-3.5 pl-4 text-left ${
                i === on ? "border-l-(--h-accent)" : "border-l-transparent"
              }`}
            >
              <strong className={`font-semibold ${i === on ? "text-(--h-fg)" : "text-(--h-sub)"}`}>
                {t.title}
              </strong>
              <span className="text-sm text-(--h-faint)">{t.body}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="home-frame min-w-0 flex-[1.2_1_480px]">
        <div className="bg-(--h-code-bg)">
          <div className="flex items-center gap-3 border-b border-(--h-code-line) px-4 py-3">
            <span aria-hidden className="flex gap-1.5">
              <span className="size-[9px] rounded-full bg-(--h-code-line)" />
              <span className="size-[9px] rounded-full bg-(--h-code-line)" />
              <span className="size-[9px] rounded-full bg-(--h-code-line)" />
            </span>
            <span className="flex-1 font-mono text-xs text-(--h-code-dim)">{active.file}</span>
          </div>
          <Code className="p-[22px] text-[13px]" code={active.code} />
        </div>
      </div>
    </section>
  );
}

// 🔽 Four ways in
// Card colours come from AppShell's own semantic palette (plus the brand blue),
// so they follow its light and dark themes.
const TONES: Record<string, CSSProperties> = {
  brand: {
    "--path": "var(--h-accent-text)",
    "--path-surface": "var(--h-tint)",
    "--path-border": "var(--h-accent-line)",
  } as CSSProperties,
  success: {
    "--path": "var(--success-text)",
    "--path-surface": "var(--success-surface)",
    "--path-border": "var(--success-border)",
  } as CSSProperties,
  warning: {
    "--path": "var(--warning-text)",
    "--path-surface": "var(--warning-surface)",
    "--path-border": "var(--warning-border)",
  } as CSSProperties,
  neutral: {
    "--path": "var(--h-fg)",
    "--path-surface": "var(--h-card-2)",
    "--path-border": "var(--h-line)",
  } as CSSProperties,
};

const PATHS = [
  {
    kicker: "Guide · 10 min",
    title: "Quick start",
    body: "Install, register a module and ship your first page.",
    cta: "Start building",
    to: "/guides/quickstart",
    icon: ArrowRightIcon,
    tone: "brand",
  },
  {
    kicker: "Components",
    title: "Components",
    body: "Live examples, code and props for every component.",
    cta: "Browse",
    to: "/components",
    icon: LayoutGridIcon,
    tone: "success",
  },
  {
    kicker: "Patterns · Pages",
    title: "Patterns",
    body: "Forms, confirmations and full document screens.",
    cta: "See patterns",
    to: "/patterns",
    icon: TableIcon,
    tone: "warning",
  },
  {
    kicker: "AGENTS.md",
    title: "Coding agents",
    body: "Docs ship inside the package, matched to your version.",
    cta: "Set up agents",
    to: "/guides/coding-agents",
    icon: CodeXmlIcon,
    tone: "neutral",
  },
];

export function StartHere({ compact = false }: { compact?: boolean }) {
  return (
    // Compact: just the cards, placed directly under the canvas (a page version).
    <section className={`${CONTAINER} pb-28`} aria-label={compact ? "Start here" : undefined}>
      {!compact && (
        <div className="mb-8 flex flex-col gap-3.5">
          <Label>Start here</Label>
          <Heading>Four ways in</Heading>
        </div>
      )}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-3">
        {PATHS.map(({ kicker, title, body, cta, to, icon: Icon, tone }) => (
          <Link
            key={title}
            to={to}
            style={TONES[tone]}
            className="group flex min-w-0 flex-col gap-2.5 rounded-[14px] border border-(--h-line) bg-(--h-card) p-[22px] shadow-(--h-inner) transition-colors hover:border-(--path-border)"
          >
            <span className="flex size-9 items-center justify-center rounded-[9px] border border-(--path-border) bg-(--path-surface) text-(--path)">
              <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden />
            </span>
            <span className="text-[13px] font-normal text-(--path)">{kicker}</span>
            <strong className="text-[21px] font-semibold tracking-[-0.03em]">{title}</strong>
            <span className="text-sm leading-normal text-(--h-sub)">{body}</span>
            <span className="mt-auto pt-1.5 text-[13px] font-semibold text-(--path)">{cta} →</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

// 🔽 What's new: built from packages/core/CHANGELOG.md (see releases.ts)

// Renders `code` spans from changelog text.
function InlineCode({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, i) =>
        i % 2 ? (
          <code key={i} className="rounded bg-(--h-card-2) px-1 py-px text-[0.92em] text-(--h-fg)">
            {part}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function WhatsNew({ repositoryUrl }: { repositoryUrl: string }) {
  return (
    <section id="whats-new" className={`${CONTAINER} scroll-mt-24 pb-28`}>
      <div className="mb-7 flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-3">
          <Label>What’s new</Label>
          <Heading>Recent releases</Heading>
        </div>
        <a
          href={`${repositoryUrl}/releases`}
          target="_blank"
          rel="noreferrer"
          className="ml-auto text-sm font-medium text-(--h-accent-text)"
        >
          All releases ↗
        </a>
      </div>
      {RECENT_RELEASES.map((r) => (
        <a
          key={`${r.version}-${r.summary}`}
          href={releaseHref(repositoryUrl, r.version)}
          target="_blank"
          rel="noreferrer"
          className="flex gap-6 border-t border-(--h-line) py-4 text-[15px]"
        >
          <span className="w-14 shrink-0 pt-0.5 text-[13px] font-normal text-(--h-accent-text) tabular-nums">
            {r.version.split(".").slice(0, 2).join(".")}
          </span>
          <span className="min-w-0 flex-1 text-(--h-sub)">
            <InlineCode text={r.summary} />
          </span>
          <span aria-hidden className="text-(--h-faint)">
            →
          </span>
        </a>
      ))}
    </section>
  );
}

// 🔽 Footer
export function HomeFooter({ repositoryUrl }: { repositoryUrl: string }) {
  const col = "flex flex-col gap-2";
  return (
    <footer className="border-t border-(--h-line) text-[13px] text-(--h-faint)">
      <div className={`${CONTAINER} flex flex-wrap gap-x-14 gap-y-6 py-12`}>
        <div className="flex flex-[1_1_240px] flex-col gap-2.5">
          <span className="text-base font-semibold text-(--h-fg)">AppShell</span>
          <span>The agent-ready UI library for ERP.</span>
          <span className="tabular-nums">v{version}</span>
        </div>
        <div className={col}>
          <span className="font-medium text-(--h-fg)">Docs</span>
          <Link to="/guides/quickstart">Quick start</Link>
          <Link to="/components">Components</Link>
          <Link to="/patterns">Patterns</Link>
        </div>
        <div className={col}>
          <span className="font-medium text-(--h-fg)">Project</span>
          <a href={`${repositoryUrl}/releases`}>Changelog</a>
          <a href={repositoryUrl}>GitHub</a>
          <Link to="/guides/coding-agents">Coding agents</Link>
        </div>
        <div className={col}>
          <span className="font-medium text-(--h-fg)">Tailor</span>
          <a href="https://docs.tailor.tech" className="text-(--h-accent-text)">
            Tailor Platform docs ↗
          </a>
        </div>
      </div>
    </footer>
  );
}
