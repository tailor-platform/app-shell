import type { MouseEvent } from "react";
import { Link } from "react-router";

import { useResolvedLocale, useTimeZone } from "@/contexts/appshell-context";
import { useT as useSharedT } from "@/i18n-labels";
import { cn } from "@/lib/utils";
import { formatArrival } from "./format-arrival";
import { useT } from "./i18n";
import { resolveHref } from "./resolve-href";
import type { NotificationMenuItem } from "./types";

const rowClasses =
  "astw:flex astw:w-full astw:gap-3 astw:px-4 astw:py-3 astw:text-left astw:text-body-md astw:text-inherit astw:no-underline astw:outline-none astw:hover:bg-accent astw:focus-visible:bg-accent astw:focus-visible:ring-[3px] astw:focus-visible:ring-inset astw:focus-visible:ring-ring/50";

function ArrivalTime({ value }: { value: Date | string }) {
  const t = useSharedT();
  const { locale } = useResolvedLocale();
  const { value: timeZone } = useTimeZone();
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return (
    <time
      dateTime={date.toISOString()}
      title={date.toLocaleString(locale, { timeZone, dateStyle: "medium", timeStyle: "short" })}
      className="astw:shrink-0 astw:text-body-sm astw:whitespace-nowrap astw:text-muted-foreground"
    >
      {formatArrival(date, { locale, timeZone }) ?? t("relativeTimeJustNow")}
    </time>
  );
}

type NotificationRowProps = {
  item: NotificationMenuItem;
  href?: string | null;
  onRead: () => void;
  /** The row's link is taking over this tab or opening another page. */
  onFollow: () => void;
  onAction?: () => void;
};

/** A notification with a native link or button, independent of how its content is supplied. */
export function NotificationRow({ item, href, onRead, onFollow, onAction }: NotificationRowProps) {
  const t = useT();
  const unread = !item.readAt;
  const target = resolveHref(href);

  const content = (
    <>
      <span
        aria-hidden
        className={cn(
          "astw:mt-1.5 astw:size-2 astw:shrink-0 astw:rounded-full",
          unread && "astw:bg-sky-500",
        )}
      />
      <span className="astw:flex astw:min-w-0 astw:flex-1 astw:flex-col astw:gap-1">
        <span className="astw:flex astw:items-baseline astw:gap-2">
          <span
            className={cn(
              "astw:min-w-0 astw:flex-1 astw:wrap-anywhere",
              unread && "astw:font-semibold",
            )}
          >
            {unread && <span className="astw:sr-only">{t("unread")}: </span>}
            {item.title}
          </span>
          {item.arrivedAt != null && <ArrivalTime value={item.arrivedAt} />}
        </span>
        {item.content != null && typeof item.content !== "boolean" && (
          <span className="astw:break-words astw:text-body-sm astw:text-muted-foreground">
            {item.content}
          </span>
        )}
      </span>
    </>
  );

  if (!target) {
    return (
      <button
        type="button"
        data-slot="notification-menu-item"
        // Not `disabled`: the row the user just pressed must keep focus once it is read.
        aria-disabled={(!unread && !onAction) || undefined}
        className={rowClasses}
        onClick={() => {
          onRead();
          onAction?.();
        }}
      >
        {content}
      </button>
    );
  }

  const linkProps = {
    "data-slot": "notification-menu-item",
    className: rowClasses,
    onClick: (event: MouseEvent) => {
      onRead();
      // Opening in a new tab or window keeps the menu open, so several can be opened in a row.
      if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) onFollow();
    },
    onAuxClick: (event: MouseEvent) => {
      if (event.button === 1) onRead();
    },
  };
  return target.kind === "internal" ? (
    <Link to={target.href} {...linkProps}>
      {content}
    </Link>
  ) : (
    <a href={target.href} target="_blank" rel="noopener noreferrer" {...linkProps}>
      {content}
    </a>
  );
}
