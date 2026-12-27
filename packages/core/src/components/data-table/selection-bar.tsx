import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Ellipsis } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/button";
import { Menu } from "@/components/menu";
import { Spinner } from "@/components/spinner";
import { Toolbar } from "@/components/toolbar";
import { useDataTableContext, type DataTableContextValue } from "./context";
import { useDataTableT } from "./i18n";
import type { SelectionAction, SelectionActionHelpers } from "./types";

/** Actions past this many collapse into the "More actions" menu. */
const MAX_INLINE_ACTIONS = 3;

/**
 * Below this footer width (px) every action collapses into the menu, so the
 * bar fits on one line and leaves room for the table rows. Pagination compacts
 * itself at the same width through the `data-table-footer` container.
 */
const NARROW_FOOTER_WIDTH = 480;

/**
 * Visually hides an element while the footer is narrower than
 * `NARROW_FOOTER_WIDTH`, keeping it for screen readers. Outside
 * `DataTable.Footer` the container never matches, so it stays visible.
 */
export const NARROW_FOOTER_SR_ONLY = "astw:@max-[480px]/data-table-footer:sr-only";

/**
 * Shows an element only while the footer is narrower than
 * `NARROW_FOOTER_WIDTH`. Pair it with `aria-hidden` and a full-text sibling
 * marked `NARROW_FOOTER_SR_ONLY`, so screen readers get one text either way.
 */
export const NARROW_FOOTER_ONLY = "astw:hidden astw:@max-[480px]/data-table-footer:inline";

/** Whether an action is a danger action. "destructive" is the deprecated name for "danger". */
function isDangerAction(action: SelectionAction): boolean {
  return action.variant === "danger" || action.variant === "destructive";
}

/** Whether the footer around `ref` is narrower than `NARROW_FOOTER_WIDTH`. */
function useIsNarrowFooter(ref: RefObject<HTMLElement | null>): boolean {
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const footer = ref.current?.closest<HTMLElement>('[data-slot="data-table-footer"]');
    if (!footer) return;
    // Content-box width, to match the container query. Skipping zero keeps a
    // hidden-tab mount from collapsing the actions.
    const measure = () => {
      const style = getComputedStyle(footer);
      const width =
        footer.clientWidth -
        (parseFloat(style.paddingLeft) || 0) -
        (parseFloat(style.paddingRight) || 0);
      if (width > 0) setNarrow(width < NARROW_FOOTER_WIDTH);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(footer);
    return () => observer.disconnect();
  }, [ref]);
  return narrow;
}

/**
 * Whether the table offers bulk actions at all: selection is on and the hook
 * was given at least one `rowSelection.actions` entry.
 */
export function hasBulkActions<TRow extends Record<string, unknown>>(
  ctx: DataTableContextValue<TRow> | null,
): boolean {
  return !!ctx?.toggleRowSelection && (ctx.rowSelection?.actions?.length ?? 0) > 0;
}

/** Whether `DataTable.Footer` is currently showing the bulk-action bar. */
export function isSelectionBarOpen<TRow extends Record<string, unknown>>(
  ctx: DataTableContextValue<TRow> | null,
): boolean {
  return hasBulkActions(ctx) && (ctx?.selectedIds.length ?? 0) > 0;
}

/** "3 of 240 selected", or "3 selected" when the backend returns no total. */
function useSelectionCountText(): string {
  const { selectedIds, total } = useDataTableContext();
  const t = useDataTableT();
  return t("selectionCount", { selected: selectedIds.length, total });
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function";
}

/**
 * The bulk-action bar `DataTable.Footer` renders while rows are selected:
 * count · actions · overflow menu · Clear.
 */
export function DataTableSelectionBar<TRow extends Record<string, unknown>>() {
  const {
    rowSelection,
    selectedIds,
    total,
    clearSelection,
    pendingActionId = null,
    runSelectionAction,
  } = useDataTableContext<TRow>();
  const t = useDataTableT();
  const countText = useSelectionCountText();
  const shortCountText = t("selectionCountShort", { selected: selectedIds.length, total });
  const rowRef = useRef<HTMLDivElement>(null);
  const narrow = useIsNarrowFooter(rowRef);

  // The bar unmounts as soon as the selection empties, usually from its own
  // Clear button or an action that clears. Hand focus to the header checkbox
  // instead of letting it drop to <body>. Layout-effect cleanup runs while the
  // bar is still in the document, so `contains` sees the focused button.
  useLayoutEffect(() => {
    const bar = rowRef.current;
    return () => {
      if (!bar?.contains(document.activeElement)) return;
      bar
        .closest<HTMLElement>('[data-slot="data-table"]')
        ?.querySelector<HTMLElement>('[data-slot="data-table-header"] [data-slot="checkbox"]')
        ?.focus();
    };
  }, []);

  // The in-flight action is tracked by the table, not here, so the bar's
  // disabled state survives it unmounting and remounting mid-request. While
  // set, every action — and Clear — is disabled, so a slow request can't be
  // fired twice or overlapped by another action against the same selection.
  const pendingId = pendingActionId;
  const busy = pendingId !== null;

  const clear = () => clearSelection?.();
  const actions = rowSelection?.actions ?? [];
  const maxInline = narrow ? 0 : MAX_INLINE_ACTIONS;
  const inline = actions.slice(0, maxInline);
  const overflow = actions.slice(maxInline);

  const run = (action: SelectionAction) => {
    if (busy || selectedIds.length === 0) return;
    // `run` lets a handler that only opens a confirm dialog hand the request
    // back later, from the dialog's confirm button, and still get pending state.
    const helpers: SelectionActionHelpers = {
      clearSelection: clear,
      run: (request) => {
        runSelectionAction?.(action, request);
        return request;
      },
    };
    const result = action.onClick([...selectedIds], helpers);
    if (isPromiseLike(result)) runSelectionAction?.(action, result);
  };

  return (
    // max-w-full + shrink-0: next to Pagination in the footer's wrapping row,
    // the bar keeps its actions on one line and lets Pagination drop below it,
    // and only wraps its own buttons once it is wider than the whole footer.
    <Toolbar.Row
      ref={rowRef}
      aria-label={t("bulkActionsLabel")}
      aria-busy={busy || undefined}
      className="astw:max-w-full astw:shrink-0"
    >
      <Toolbar.Group>
        {/* A narrow footer shows "3/240 selected"; the full text stays one
            text node for screen readers and text queries. Without a total
            both read "3 selected", so only one is rendered. */}
        <span className="astw:text-label-md astw:whitespace-nowrap astw:tabular-nums">
          {shortCountText === countText ? (
            countText
          ) : (
            <>
              <span className={NARROW_FOOTER_SR_ONLY}>{countText}</span>
              <span aria-hidden="true" className={NARROW_FOOTER_ONLY}>
                {shortCountText}
              </span>
            </>
          )}
        </span>
        {!narrow && <Toolbar.Separator className="astw:mx-0.5 astw:h-4" />}
        {inline.map((action) => {
          return (
            <Button
              key={action.id}
              size="sm"
              variant={isDangerAction(action) ? "danger" : "outline"}
              disabled={busy}
              onClick={() => run(action)}
            >
              {pendingId === action.id ? <Spinner /> : action.icon}
              {action.label}
            </Button>
          );
        })}
        {overflow.length > 0 && (
          <Menu.Root>
            <Menu.Trigger
              disabled={busy}
              render={
                // When narrow, the menu holds every action, so it takes the
                // inline actions' outline and stands out from Clear.
                <Button
                  variant={narrow ? "outline" : "ghost"}
                  size="sm"
                  aria-label={t("selectionMoreActions")}
                >
                  {overflow.some((action) => action.id === pendingId) ? (
                    <Spinner />
                  ) : (
                    <Ellipsis className="astw:size-4" />
                  )}
                </Button>
              }
            />
            {/* Opens upward: the bar sits at the bottom of the table, and often
                at the bottom of the viewport while it is stuck there. */}
            <Menu.Content position={{ side: "top", align: "end" }}>
              {overflow.map((action) => {
                return (
                  <Menu.Item
                    key={action.id}
                    disabled={busy}
                    onClick={() => run(action)}
                    className={cn(isDangerAction(action) && "astw:text-danger-text")}
                  >
                    {action.icon}
                    {action.label}
                  </Menu.Item>
                );
              })}
            </Menu.Content>
          </Menu.Root>
        )}
        {!narrow && <Toolbar.Separator className="astw:mx-0.5 astw:h-4" />}
        <Button
          size="sm"
          variant="ghost"
          aria-label={t("selectionClearLabel")}
          disabled={busy}
          onClick={clear}
        >
          {t("selectionClear")}
        </Button>
      </Toolbar.Group>
    </Toolbar.Row>
  );
}
DataTableSelectionBar.displayName = "DataTable.SelectionBar";

/**
 * Polite live region for the selection count. It stays mounted while the table
 * offers bulk actions, so the first tick (0 → 1, when the bar itself mounts) is
 * announced too — a region that mounts together with its text is not.
 */
export function DataTableSelectionAnnouncer({ open }: { open: boolean }) {
  const countText = useSelectionCountText();
  return (
    <span className="astw:sr-only" aria-live="polite" aria-atomic="true">
      {open ? countText : ""}
    </span>
  );
}
