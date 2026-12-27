import { useState } from "react";
import { ArrowUpRightIcon, MenuIcon, ScrollTextIcon, SearchIcon } from "lucide-react";

import { AppearanceSwitcher, Link, Sheet, useOpenCommandPalette } from "@tailor-platform/app-shell";
import { repository, version } from "@tailor-platform/app-shell/package.json";

import logo from "../assets/logo.svg";
import type { deploymentBadge } from "../deployment";
import { sections } from "../sections";
import { STUDIO_PATH } from "../theme-studio/paths";

type Section = (typeof sections)[number];
type Badge = ReturnType<typeof deploymentBadge>;

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

// One control size for the whole bar: every item is 32px tall with an 8px radius
// and the same ghost hover, so the row reads as one even strip.
const ITEM =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring";
const ICON =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring";

// Local and PR-preview builds keep their deployment tag, at the bar's control height.
const BADGE_TONE: Record<string, string> = {
  "subtle-neutral": "bg-muted text-muted-foreground",
  "subtle-warning": "bg-(--warning-surface) text-(--warning-text)",
  "subtle-info": "bg-[#535ae8]/15 text-[#535ae8] dark:text-[#7d83f2]",
};

// Below the lg breakpoint the sections, Tailor docs, version, GitHub and appearance
// move into a sheet that opens from a burger button on the right.
function MobileMenu({ active }: { active: Section | null }) {
  const [open, setOpen] = useState(false);
  const row =
    "flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground";
  return (
    <Sheet.Root side="right" open={open} onOpenChange={setOpen}>
      <Sheet.Trigger
        render={<button type="button" aria-label="Open menu" className={`${ICON} xl:hidden`} />}
      >
        <MenuIcon className="size-5" aria-hidden />
      </Sheet.Trigger>
      <Sheet.Content>
        <Sheet.Header>
          <Sheet.Title>Menu</Sheet.Title>
        </Sheet.Header>
        <nav aria-label="Documentation section" className="flex flex-col gap-0.5 px-3 pb-4">
          {sections.map((section) => (
            <Link
              key={section.path}
              to={`/${section.path}`}
              onClick={() => setOpen(false)}
              aria-current={active === section ? "location" : undefined}
              className={`${row} ${active === section ? "bg-accent text-accent-foreground" : "text-foreground/80"}`}
            >
              {section.label}
            </Link>
          ))}
          {/* The studio is a separate HTML document, so it takes a plain link. */}
          <a href={STUDIO_PATH} className={`${row} text-foreground/80`}>
            Theme Studio
          </a>
          <a
            href="https://docs.tailor.tech"
            target="_blank"
            rel="noreferrer"
            className={`${row} text-foreground/80`}
          >
            Tailor Platform docs <ArrowUpRightIcon className="size-3.5 opacity-60" aria-hidden />
          </a>
          <span aria-hidden className="my-2 h-px bg-border" />
          {/* Release notes, GitHub and appearance as one row of icons. */}
          <div className="flex items-center gap-1 px-1.5">
            <a
              href={`${repository.url}/releases`}
              aria-label={`Release notes, v${version}`}
              title={`Release notes · v${version}`}
              className={ICON}
            >
              <ScrollTextIcon className="size-4" aria-hidden />
            </a>
            <a href={repository.url} aria-label="AppShell on GitHub" className={ICON}>
              <GitHubMark />
            </a>
            <span className="site-header-appearance inline-flex">
              <AppearanceSwitcher />
            </span>
            <span className="ml-auto pr-1.5 text-xs text-muted-foreground tabular-nums">
              v{version}
            </span>
          </div>
        </nav>
      </Sheet.Content>
    </Sheet.Root>
  );
}

// ✅ Reusable Component: stacked backdrop blurs, each masked to a band, so the blur
// is strongest at the top edge and fades out just below the header.
const BLUR_STEPS = [0.5, 1, 2, 4, 8, 16];

function ProgressiveBlur() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[calc(100%+28px)]"
    >
      {BLUR_STEPS.map((blur, i) => {
        // Bands climb from the bottom edge (weakest blur) to the top edge (strongest);
        // neighbours overlap so the blur ramps smoothly.
        const step = 100 / (BLUR_STEPS.length + 1);
        const start = step * i;
        const last = i === BLUR_STEPS.length - 1;
        const mask = last
          ? `linear-gradient(to top, transparent ${start}%, black ${start + step}%)`
          : `linear-gradient(to top, transparent ${start}%, black ${start + step}%, black ${start + step * 2}%, transparent ${start + step * 3}%)`;
        return (
          <div
            key={blur}
            className="absolute inset-0"
            style={{
              backdropFilter: `blur(${blur}px)`,
              WebkitBackdropFilter: `blur(${blur}px)`,
              maskImage: mask,
            }}
          />
        );
      })}
      {/* A light wash of the page colour keeps the header readable over busy content. */}
      <div className="absolute inset-0 bg-linear-to-b from-background/85 via-background/55 to-transparent" />
    </div>
  );
}

function Divider() {
  return <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-border max-sm:hidden" />;
}

// Site-wide header: brand and sections on the left; search, build tag, version,
// GitHub and the appearance switcher (light, dark or system) on the right.
export function SiteHeader({
  title,
  active,
  badge,
  overlay = false,
}: {
  title: string | undefined;
  active: Section | null;
  badge: Badge;
  /** Sticky over the page with a progressive edge blur instead of a border. */
  overlay?: boolean;
}) {
  const openCommandPalette = useOpenCommandPalette();
  // Production builds show the version; local and PR previews show their tag instead.
  const showBuildBadge = badge.label !== `v${version}`;
  const tag = `inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-medium whitespace-nowrap ${
    BADGE_TONE[badge.variant] ?? BADGE_TONE["subtle-neutral"]
  }`;

  return (
    <header
      // Exactly 3.5rem (border included) to match AppShell's --appshell-topbar-h, so
      // the docs sidebar starts right under the header line instead of beneath it.
      className={`site-header h-14 shrink-0 ${
        overlay ? "site-header-overlay sticky top-0 z-30" : "border-b border-border bg-background"
      }`}
    >
      {overlay && <ProgressiveBlur />}
      <div className="flex h-full items-center gap-2 px-4">
        <Link
          to="/"
          className="mr-3 inline-flex h-8 shrink-0 items-center gap-2.5 rounded-lg pr-2 text-[15px] font-semibold tracking-[-0.01em] outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <img src={logo} alt="" width={24} height={24} />
          {title}
        </Link>

        <nav aria-label="Documentation section" className="flex items-center gap-0.5 max-xl:hidden">
          {sections.map((section) => {
            const on = active === section;
            return (
              <Link
                key={section.path}
                to={`/${section.path}`}
                aria-current={on ? "location" : undefined}
                className={`${ITEM} ${on ? "bg-accent text-accent-foreground" : "text-foreground/80"}`}
              >
                {section.label}
              </Link>
            );
          })}
          <a href={STUDIO_PATH} className={`${ITEM} text-foreground/80`}>
            Theme Studio
          </a>
          <a
            href="https://docs.tailor.tech"
            target="_blank"
            rel="noreferrer"
            className={`${ITEM} text-foreground/80 max-2xl:hidden`}
          >
            Tailor Platform docs <ArrowUpRightIcon className="size-3.5 opacity-60" aria-hidden />
          </a>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => openCommandPalette()}
            className="inline-flex h-8 items-center gap-2 rounded-[10px] bg-muted pr-1.5 pl-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring max-sm:w-8 max-sm:justify-center max-sm:p-0 sm:w-48 lg:w-60"
          >
            <SearchIcon className="size-4 shrink-0" aria-hidden />
            <span className="max-sm:sr-only">Search docs…</span>
            <kbd className="ml-auto inline-flex h-5 items-center rounded-md border border-border bg-background px-1.5 text-[11px] font-medium max-sm:hidden">
              ⌘K
            </kbd>
          </button>
          <Divider />
          {showBuildBadge &&
            (badge.href ? (
              <a href={badge.href} className={`${tag} hover:underline`}>
                {badge.label}
              </a>
            ) : (
              <span className={tag}>{badge.label}</span>
            ))}
          {/* One badge per environment: production shows the version (linking out to
              GitHub releases; the arrow marks it as leaving the site), local shows
              "Local" and PR previews link to their PR. */}
          {!showBuildBadge && (
            <a
              href={`${repository.url}/releases`}
              target="_blank"
              rel="noreferrer"
              title="Release notes on GitHub"
              className={`${ITEM} text-[13px] text-muted-foreground tabular-nums max-xl:hidden`}
            >
              v{version.split(".").slice(0, 2).join(".")}
              <ArrowUpRightIcon className="size-3.5 opacity-60" aria-hidden />
            </a>
          )}
          <span className="contents max-xl:hidden">
            <Divider />
            <a href={repository.url} aria-label="AppShell on GitHub" className={ICON}>
              <GitHubMark />
            </a>
            <span className="site-header-appearance inline-flex">
              <AppearanceSwitcher />
            </span>
          </span>
          <MobileMenu active={active} />
        </div>
      </div>
    </header>
  );
}
