/** One notification, as shown to its recipient. */
export interface NotificationMenuItem {
  id: string;
  title: string;
  /** Plain text. Markdown and HTML are shown as typed, so strip them first. */
  body?: string | null;
  /** When it reached this recipient: a `Date` or an ISO 8601 string. */
  arrivedAt: Date | string;
  /** When it was read. Empty while it is unread. */
  readAt?: Date | string | null;
  severity?: "info" | "warning" | "critical";
  /**
   * Where a click leads: an app path (`/orders/1`) or an `https://` URL, which
   * opens in a new tab. Any other value is ignored, because it can come from
   * stored data.
   */
  href?: string | null;
}

/**
 * What `NotificationMenu` shows and does. Use it to type the hook that connects your
 * backend, so a mismatch is reported where the hook is declared.
 */
export interface NotificationInbox {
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
  /** Retries the failed fetch when the user presses Retry. The button is hidden without it. */
  onRetry?: () => void;
  /**
   * Marks one notification read. Must reject when the write fails: the menu then shows
   * an error toast. Navigation does not wait for it. Update or refetch the list and
   * unread count in your app after the write succeeds.
   */
  onMarkRead: (id: string) => Promise<void>;
  /** Like `onMarkRead`, but for the whole inbox. The button is hidden without it. */
  onMarkAllRead?: () => Promise<void>;
}
