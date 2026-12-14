import {
  useCallback,
  useRef,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
  type RefCallback,
} from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/button";
import { Table } from "@/components/table";
import { Tooltip } from "@/components/tooltip";
import { cn } from "@/lib/utils";
import type { RowInteraction } from "./types";

type PrimaryActionElement = HTMLAnchorElement | HTMLButtonElement;

type PrimaryActionRef = RefCallback<PrimaryActionElement>;

/** Use the real control for navigation and drawer focus return. */
function activateRowPrimaryAction(
  event: MouseEvent<HTMLTableRowElement>,
  action: PrimaryActionElement | null,
) {
  const { currentTarget, target } = event;
  const middleClick = event.type === "auxclick";
  if (
    event.defaultPrevented ||
    event.button !== (middleClick ? 1 : 0) ||
    event.altKey ||
    !(target instanceof Element) ||
    !currentTarget.contains(target) ||
    target.closest("tr") !== currentTarget ||
    currentTarget.contains(target.closest("td[data-skip-row-click]"))
  )
    return;

  const selection = currentTarget.ownerDocument.getSelection();
  if (
    selection &&
    !selection.isCollapsed &&
    (currentTarget.contains(selection.anchorNode) || currentTarget.contains(selection.focusNode))
  )
    return;

  if (!action?.matches("a[href], button:not(:disabled)") || !currentTarget.contains(action)) return;

  if (middleClick || event.metaKey || event.ctrlKey || event.shiftKey) {
    // Real links keep their native behavior, and native controls do not bubble a click boundary on auxclick.
    const control = middleClick ? "a[href], button, input, select, textarea" : "a[href]";
    if (!(action instanceof HTMLAnchorElement) || target.closest(control)) return;
    event.preventDefault();
    currentTarget.ownerDocument.defaultView?.open(action.href, "_blank", "noopener");
    return;
  }

  action.focus({ preventScroll: true });
  action.click();
}

/** Keeps the row shortcut tied to the mounted control, independent of row or column order. */
export function DataTableInteractionRow({
  shortcut,
  renderActions,
  children,
  onClick,
  ...props
}: ComponentProps<typeof Table.Row> & {
  shortcut?: "link" | "click";
  renderActions?: (ref: PrimaryActionRef) => ReactNode;
}) {
  const actionRef = useRef<PrimaryActionElement>(null);
  const setActionRef: PrimaryActionRef = useCallback((action) => {
    actionRef.current = action;
  }, []);
  const activate = (event: MouseEvent<HTMLTableRowElement>) =>
    activateRowPrimaryAction(event, actionRef.current);

  return (
    <Table.Row
      {...props}
      onClick={shortcut ? activate : onClick}
      onAuxClick={shortcut === "link" ? activate : undefined}
    >
      {children}
      {renderActions?.(setActionRef)}
    </Table.Row>
  );
}

export function DataTableRowPrimaryAction<TRow extends Record<string, unknown>>({
  actionRef,
  interaction,
  row,
  enabled,
  linkTo,
}: {
  actionRef: PrimaryActionRef;
  interaction: RowInteraction<TRow>;
  row: TRow;
  enabled: boolean;
  linkTo?: string;
}) {
  const identity = interaction.getLabel?.(row);
  const accessibleName = identity ? `${interaction.label}: ${identity}` : interaction.label;
  const props = {
    "data-slot": "data-table-row-primary-action",
    "aria-label": accessibleName,
  };

  const icon = <ChevronRight aria-hidden="true" />;
  let trigger;
  if (interaction.type === "click") {
    const button = (
      <Button
        {...props}
        ref={actionRef}
        type="button"
        variant="ghost"
        size="icon"
        disabled={!enabled}
        onClick={(event) => {
          // Safari doesn't focus buttons on click; an overlay still needs a return target.
          event.currentTarget.focus({ preventScroll: true });
          interaction.onClick(row);
        }}
      >
        {icon}
      </Button>
    );
    // Disabled buttons don't receive pointer events; let the wrapper show the tooltip.
    trigger = enabled ? (
      button
    ) : (
      <span className="astw:inline-flex astw:cursor-not-allowed">{button}</span>
    );
  } else {
    const className = buttonVariants({ variant: "ghost", size: "icon" });
    trigger =
      linkTo !== undefined ? (
        <Link {...props} ref={actionRef} to={linkTo} className={className}>
          {icon}
        </Link>
      ) : (
        <span
          {...props}
          // eslint-disable-next-line jsx-a11y/prefer-tag-over-role -- HTML has no native disabled link; keep its name and role without a destination.
          role="link"
          aria-disabled="true"
          className={cn(className, "astw:cursor-not-allowed astw:opacity-50")}
        >
          {icon}
        </span>
      );
  }

  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={trigger} />
      <Tooltip.Content>{interaction.label}</Tooltip.Content>
    </Tooltip.Root>
  );
}
