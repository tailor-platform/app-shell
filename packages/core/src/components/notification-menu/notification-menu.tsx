import { useRef, useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { Bell } from "lucide-react";
import { Link } from "react-router";

import { Button } from "@/components/button";
import { AsyncErrorState } from "@/components/internals/async-error-state";
import { Spinner } from "@/components/spinner";
import { Text } from "@/components/text";
import { useToast } from "@/hooks/use-toast";
import { useT } from "./i18n";
import { NotificationRow } from "./notification-row";
import { resolveHref } from "./resolve-href";
import type { NotificationMenuItem } from "./types";
import { useRefresh } from "./use-refresh";

const DEFAULT_REFRESH_INTERVAL_MS = 60_000;
const MAX_BADGE_COUNT = 99;

type NotificationMenuProps = {
  /** The latest notifications, in the order to show them. */
  items: readonly NotificationMenuItem[];
  /** Unread notifications in the whole inbox, not only in `items`. Shown on the bell. */
  unreadCount: number;
  /** The list is being fetched. The spinner shows only while `items` is empty. */
  loading?: boolean;
  /**
   * The last fetch failed. Shown above `items`. Keep passing the last loaded `items` and
   * `unreadCount` with it: some clients, such as urql, clear their data on an error.
   */
  error?: Error | null;
  /**
   * Refetches the notifications and the unread count. Called every `refreshInterval`
   * while the page is visible, when the user returns to the page, when the menu opens,
   * on Retry, and after a notification is marked read. Leave it out when your data
   * layer already polls.
   */
  onRefresh?: () => void;
  /**
   * Milliseconds between refreshes, or `false` for no timer.
   * @default 60000
   */
  refreshInterval?: number | false;
  /**
   * Marks one notification read. Must reject when the write fails: the menu then shows
   * an error toast. Navigation does not wait for it.
   */
  onMarkRead: (id: string) => Promise<void>;
  /** Marks the whole inbox read. The button is hidden without it. Must reject on failure. */
  onMarkAllRead?: () => Promise<void>;
  /** The page that lists every notification. The footer link is hidden without it. */
  viewAllHref?: string;
  /** Called when the menu opens or closes, for example to fetch the list only while open. */
  onOpenChange?: (open: boolean) => void;
};

/**
 * NotificationMenu — a bell with the unread count, for the header `actions`. It opens a
 * panel of the latest notifications; choosing one marks it read and goes to its `href`.
 *
 * @example
 * ```tsx
 * <GlobalHeaderLayout.DefaultHeader
 *   actions={[
 *     <NotificationMenu
 *       key="notifications"
 *       items={items}
 *       unreadCount={unreadCount}
 *       onRefresh={refetch}
 *       onMarkRead={markRead}
 *       viewAllHref="/notifications"
 *     />,
 *     <AppearanceSwitcher key="appearance" />,
 *   ]}
 * />
 * ```
 */
function NotificationMenu({
  items,
  unreadCount,
  loading = false,
  error,
  onRefresh,
  refreshInterval = DEFAULT_REFRESH_INTERVAL_MS,
  onMarkRead,
  onMarkAllRead,
  viewAllHref,
  onOpenChange,
}: NotificationMenuProps) {
  const t = useT();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const readsInFlight = useRef(new Set<string>());
  const popupRef = useRef<HTMLDivElement>(null);

  useRefresh(onRefresh, refreshInterval);

  const changeOpen = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
    if (next) onRefresh?.();
  };

  const markRead = async (item: NotificationMenuItem) => {
    if (item.readAt || readsInFlight.current.has(item.id)) return;
    readsInFlight.current.add(item.id);
    try {
      await onMarkRead(item.id);
    } catch {
      toast.error(t("markReadFailed"));
      return;
    } finally {
      readsInFlight.current.delete(item.id);
    }
    onRefresh?.();
  };

  const markAllRead = async () => {
    // The button is about to be disabled, which would drop keyboard focus out of the panel.
    popupRef.current?.focus();
    setMarkingAll(true);
    try {
      await onMarkAllRead?.();
    } catch {
      toast.error(t("markAllReadFailed"));
      return;
    } finally {
      setMarkingAll(false);
    }
    onRefresh?.();
  };

  // Takes no argument, so an app's `refetch` never receives the click event.
  const retry = () => {
    // Retry unmounts once the error clears, which would drop keyboard focus out of the panel.
    popupRef.current?.focus();
    onRefresh?.();
  };

  const label = unreadCount > 0 ? t("notificationsUnread", { count: unreadCount }) : undefined;
  const viewAll = resolveHref(viewAllHref);

  return (
    <Popover.Root open={open} onOpenChange={changeOpen}>
      <Popover.Trigger
        data-slot="notification-menu-trigger"
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="astw:relative"
            aria-label={label ?? t("notifications")}
            title={t("notifications")}
          />
        }
      >
        <Bell aria-hidden />
        {unreadCount > 0 && (
          <span
            aria-hidden
            data-slot="notification-menu-count"
            className="astw:pointer-events-none astw:absolute astw:-top-1.5 astw:-right-1.5 astw:flex astw:h-5 astw:min-w-5 astw:items-center astw:justify-center astw:rounded-full astw:bg-danger-solid astw:px-1 astw:text-label-sm astw:leading-none astw:tabular-nums astw:text-danger-contrast"
          >
            {unreadCount > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : unreadCount}
          </span>
        )}
      </Popover.Trigger>
      {/* Stacking context so the panel sits above sticky and fixed content, as in Menu. */}
      <Popover.Portal style={{ position: "relative", zIndex: "var(--z-portal)" }}>
        <Popover.Positioner side="bottom" align="end" sideOffset={4} collisionPadding={8}>
          <Popover.Popup
            ref={popupRef}
            data-slot="notification-menu-content"
            // Focus the panel, not its first button, so Enter cannot mark everything read.
            initialFocus={popupRef}
            className="astw:flex astw:max-h-[min(32rem,var(--available-height))] astw:w-96 astw:max-w-(--available-width) astw:origin-(--transform-origin) astw:flex-col astw:overflow-hidden astw:rounded-md astw:border astw:border-border astw:bg-popover astw:text-popover-foreground astw:shadow-md astw:outline-none astw:animate-in astw:fade-in-0 astw:zoom-in-95 astw:data-ending-style:animate-out astw:data-ending-style:fade-out-0 astw:data-ending-style:zoom-out-95"
          >
            <div className="astw:flex astw:min-h-12 astw:shrink-0 astw:items-center astw:justify-between astw:gap-2 astw:border-b astw:border-border astw:py-2 astw:pr-2 astw:pl-4">
              <Text variant="heading-sm" render={<Popover.Title />}>
                {t("notifications")}
              </Text>
              {onMarkAllRead && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  disabled={unreadCount === 0 || markingAll}
                  onClick={() => void markAllRead()}
                >
                  {t("markAllRead")}
                </Button>
              )}
            </div>
            <div className="astw:min-h-0 astw:flex-1 astw:overflow-y-auto">
              {error && (
                <div className="astw:px-4 astw:py-3 astw:text-center astw:text-body-md astw:text-muted-foreground">
                  {onRefresh ? (
                    <AsyncErrorState
                      message={t("loadFailed")}
                      retryText={t("retry")}
                      onRetry={retry}
                    />
                  ) : (
                    <span role="alert">{t("loadFailed")}</span>
                  )}
                </div>
              )}
              {items.length > 0 && (
                <ul className="astw:m-0 astw:list-none astw:divide-y astw:divide-border astw:p-0">
                  {items.map((item) => (
                    <li key={item.id}>
                      <NotificationRow
                        item={item}
                        onRead={() => void markRead(item)}
                        onFollow={() => changeOpen(false)}
                      />
                    </li>
                  ))}
                </ul>
              )}
              {items.length === 0 && loading && (
                <div className="astw:flex astw:justify-center astw:py-10 astw:text-muted-foreground">
                  <Spinner aria-label={t("loading")} />
                </div>
              )}
              {items.length === 0 && !loading && !error && (
                <Text.p className="astw:py-10 astw:text-center astw:text-muted-foreground">
                  {t("empty")}
                </Text.p>
              )}
            </div>
            {viewAll && (
              <div className="astw:shrink-0 astw:border-t astw:border-border astw:p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="astw:w-full"
                  onClick={() => changeOpen(false)}
                  render={
                    viewAll.kind === "internal" ? (
                      <Link to={viewAll.href} />
                    ) : (
                      // oxlint-disable-next-line jsx-a11y/anchor-has-content -- content is provided by Button's children
                      <a href={viewAll.href} target="_blank" rel="noopener noreferrer" />
                    )
                  }
                >
                  {t("viewAll")}
                </Button>
              </div>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export { NotificationMenu, type NotificationMenuProps, type NotificationMenuItem };
