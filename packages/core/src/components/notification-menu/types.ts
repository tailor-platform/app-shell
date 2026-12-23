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
