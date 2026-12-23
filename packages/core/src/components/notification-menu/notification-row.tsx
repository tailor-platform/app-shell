import type { MouseEvent } from "react";
import { Link } from "react-router";

import { Badge, type BadgeProps } from "@/components/badge";
import { useResolvedLocale, useTimeZone } from "@/contexts/appshell-context";
import { cn } from "@/lib/utils";
import { formatArrival } from "./format-arrival";
import { useT } from "./i18n";
import { resolveHref } from "./resolve-href";
import type { NotificationMenuItem } from "./types";

const SEVERITY_VARIANT: Record<
  NonNullable<NotificationMenuItem["severity"]>,
  BadgeProps["variant"]
> = {
  info: "subtle-info",
  warning: "subtle-warning",
  critical: "subtle-error",
};

const rowClasses =
  "astw:flex astw:w-full astw:gap-3 astw:px-4 astw:py-3 astw:text-left astw:text-body-md astw:text-inherit astw:no-underline astw:outline-none astw:hover:bg-accent astw:focus-visible:bg-accent astw:focus-visible:ring-[3px] astw:focus-visible:ring-inset astw:focus-visible:ring-ring/50";

function ArrivalTime({ value }: { value: NotificationMenuItem["arrivedAt"] }) {
  const t = useT();
  const { locale } = useResolvedLocale();
  const { value: timeZone } = useTimeZone();
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return (
    <time
      dateTime={date.toISOString()}
      title={date.toLocaleString(locale, { timeZone, dateStyle: "medium", timeStyle: "short" })}
      className="astw:text-body-sm astw:text-muted-foreground"
    >
      {formatArrival(date, { locale, timeZone }) ?? t("justNow")}
    </time>
  );
}

type NotificationRowProps = {
  item: NotificationMenuItem;
  onRead: () => void;
  /** The row's link is taking over this tab or opening another page. */
  onFollow: () => void;
};

/** One notification. A link when it leads somewhere, otherwise a button that marks it read. */
export function NotificationRow({ item, onRead, onFollow }: NotificationRowProps) {
  const t = useT();
  const unread = !item.readAt;
  const target = resolveHref(item.href);

  const content = (
    <>
      <span
        aria-hidden
        className={cn(
          "astw:mt-1.5 astw:size-2 astw:shrink-0 astw:rounded-full",
          unread && "astw:bg-primary",
        )}
      />
      <span className="astw:flex astw:min-w-0 astw:flex-1 astw:flex-col astw:gap-1">
        <span className={cn("astw:break-words", unread && "astw:font-semibold")}>
          {unread && <span className="astw:sr-only">{t("unread")}: </span>}
          {item.title}
        </span>
        {item.body && (
          <span className="astw:line-clamp-2 astw:break-words astw:text-body-sm astw:text-muted-foreground">
            {item.body}
          </span>
        )}
        <span className="astw:flex astw:items-center astw:gap-2">
          {item.severity && (
            <Badge variant={SEVERITY_VARIANT[item.severity]}>{t(item.severity)}</Badge>
          )}
          <ArrivalTime value={item.arrivedAt} />
        </span>
      </span>
    </>
  );

  if (!target) {
    return (
      <button
        type="button"
        data-slot="notification-menu-item"
        // Not `disabled`: the row the user just pressed must keep focus once it is read.
        aria-disabled={!unread || undefined}
        className={rowClasses}
        onClick={onRead}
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
