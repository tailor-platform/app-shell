import type { ReactNode } from "react";

/** One notification, as shown to its recipient. */
export interface NotificationMenuItem {
  id: string;
  title: string;
  /** Optional inline content below the title. Do not nest controls such as links or buttons. */
  content?: ReactNode;
  /** When the notification arrived. A Date or ISO 8601 string; omitted when unavailable. */
  arrivedAt?: Date | string | null;
  /** When it was read. Empty while it is unread. */
  readAt?: Date | string | null;
}

/**
 * What `NotificationMenu` shows and does. Use it to type the hook that connects your
 * backend, so a mismatch is reported where the hook is declared.
 */
export interface NotificationInbox<T extends NotificationMenuItem = NotificationMenuItem> {
  /** The latest notifications, in the order to show them. */
  items: readonly T[];
  /** Unread notifications in the whole inbox, not only in `items`. Shown on the bell. */
  unreadCount: number;
  /** The list is being fetched. The spinner shows only when the list is empty and there is no error. */
  loading?: boolean;
  /**
   * The last fetch failed. Keep passing the last loaded `items` and `unreadCount` so the menu
   * can show them under a refresh error instead of showing a load error on its own.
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
}
