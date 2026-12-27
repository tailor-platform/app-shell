import { useLayoutEffect, useState, type KeyboardEvent } from "react";
import { Popover } from "@base-ui/react/popover";
import { CalendarDays } from "lucide-react";
import type { CalendarDate } from "@internationalized/date";
import { cn } from "@/lib/utils";
import { Button } from "@/components/button";
import { Calendar, type CalendarProps } from "@/components/calendar";
import { UnwiredInput } from "@/components/input/unwired-input";
import { sameDate, toCalendarDate, toIsoDateTime, toTimeText } from "../input-values";
import type { CellEditor, CellEditorNavigation, CellEditorProps } from "./props";
import { useCellEditSession } from "./use-session";
import { CellEditError } from "../cell-edit-error";
import {
  OVERLAY_CLASS_NAME,
  CELL_FOCUS_CLASS_NAME,
  CELL_ERROR_CLASS_NAME,
  POPUP_CLASS_NAME,
  useCellError,
  useDraftStatus,
  useNavigationRef,
} from "./shared";

// Date cells: a transparent button over the cell's own display, with a pointer.
const TRIGGER_CLASS_NAME = cn(
  OVERLAY_CLASS_NAME,
  CELL_FOCUS_CLASS_NAME,
  "astw:cursor-pointer",
  "astw:data-popup-open:ring-2 astw:data-popup-open:ring-inset astw:data-popup-open:ring-primary",
);

// Tab / Shift+Tab from a closed calendar moves between editable cells, the
// same way it does from a typing cell.
function tabBetweenCells(
  event: KeyboardEvent<HTMLElement>,
  open: boolean,
  navigation: CellEditorNavigation | undefined,
  from: { rowKey: string; colKey: string },
) {
  if (event.key !== "Tab" || open) return;
  if (navigation?.move(from, event.shiftKey ? "prev" : "next")) event.preventDefault();
}

/** Incomplete date-time editor state, interpreted in the AppShell timezone. */
export interface DateTimeDraft {
  day: string | null;
  time: string | null;
}

/** Explicit Clear is not the same as opening an already-empty editor. */
type RetainedDateTimeDraft = DateTimeDraft & { clear?: true };

type DateEditorOptions = {
  withTime?: boolean;
  /** Owner-resolved timezone for date/datetime conversion; not part of the common cell contract. */
  timeZone: string;
} & Pick<CalendarProps, "minValue" | "maxValue" | "isDateUnavailable">;

function DateEditor({
  options,
  current,
  allowClear = true,
  valueLabel,
  change = () => undefined,
  commit,
  renderError,
  labels,
  slotPrefix,
  interceptErrors = true,
  session: external,
  rowKey,
  colKey,
  label,
  navigation,
  children,
}: CellEditorProps<DateEditorOptions, string | null>) {
  const { withTime = false, timeZone, minValue, maxValue, isDateUnavailable } = options;
  const session = useCellEditSession<RetainedDateTimeDraft>(interceptErrors, external);
  const { state } = session;
  const { callbackError, containsErrorTarget } = useCellError(
    { labels, renderError },
    state.status === "failed" ? state : undefined,
  );
  const register = useNavigationRef<HTMLButtonElement>(navigation, rowKey, colKey);
  const baseline: DateTimeDraft = {
    day: toCalendarDate(current, timeZone)?.toString() ?? null,
    time: toTimeText(current, timeZone) || null,
  };
  const [open, setOpen] = useState(false);
  const cancellation = session.getCancellationRevision();
  const [seenCancellation, setSeenCancellation] = useState(cancellation);
  if (external && seenCancellation !== cancellation) {
    setSeenCancellation(cancellation);
    setOpen(false);
  }
  const differs = (a: DateTimeDraft, b: DateTimeDraft) =>
    a.day !== b.day || (withTime && a.time !== b.time);
  const notifyDraft = (next: DateTimeDraft) =>
    change(withTime ? { day: next.day, time: next.time } : next.day);
  const setDraft = (next: RetainedDateTimeDraft) => {
    if (session.isLocked()) return;
    const active = session.getState();
    const previous: RetainedDateTimeDraft = active.status === "idle" ? baseline : active.draft;
    if (!differs(previous, next)) {
      if (next.clear && !previous.clear) session.change(next);
      else session.begin(next);
      return;
    }
    session.change(next, () => notifyDraft(next));
  };
  const cancelEditing = () => {
    const active = session.getState();
    session.cancel(
      active.status !== "idle" && differs(active.draft, baseline)
        ? () => notifyDraft(baseline)
        : undefined,
    );
    setOpen(false);
  };
  const confirmDraft = (onSuccess?: () => void) => {
    const active = session.getState();
    if (active.status === "idle" || active.status === "confirming") return;
    const draft = active.draft;
    session.confirm(() => {
      if (!draft.clear && !differs(draft, baseline)) return;
      if (draft.clear && draft.day === null && draft.time === null) {
        if (!external && sameDate(null, current, withTime, timeZone)) return;
        return commit(null);
      }
      const day = toCalendarDate(draft.day, timeZone);
      if (
        !day ||
        (minValue && day.compare(minValue) < 0) ||
        (maxValue && day.compare(maxValue) > 0) ||
        isDateUnavailable?.(day)
      )
        throw new CellEditError(labels.callbackError);
      const next = withTime
        ? draft.time && toIsoDateTime(day, draft.time, timeZone)
        : day.toString();
      if (!next) throw new CellEditError(labels.callbackError);
      if (sameDate(next, current, withTime, timeZone)) return;
      return commit(next);
    }, onSuccess);
  };
  useLayoutEffect(() => {
    session.registerConfirmation(() => confirmDraft());
  });
  const activeDraft = state.status === "idle" ? baseline : state.draft;
  const draftStatus = useDraftStatus(
    labels,
    !!external,
    differs(activeDraft, baseline),
    state.status,
  );
  const pickedDay = toCalendarDate(activeDraft.day, timeZone);
  const dayAllowed =
    pickedDay &&
    (!minValue || pickedDay.compare(minValue) >= 0) &&
    (!maxValue || pickedDay.compare(maxValue) <= 0) &&
    !isDateUnavailable?.(pickedDay);
  const timestamp =
    withTime && dayAllowed && activeDraft.time
      ? toIsoDateTime(pickedDay, activeDraft.time, timeZone)
      : undefined;
  const draftDisplay = withTime
    ? `${activeDraft.day ?? "—"} ${activeDraft.time ?? "—"}`
    : (activeDraft.day ?? "—");
  const draftPreview = state.status === "idle" ? undefined : draftDisplay;
  // The trigger names the date hidden in the cell's visual preview.
  const accessibleValue = draftPreview ?? valueLabel;
  const accessibleName = accessibleValue !== undefined ? `${label}, ${accessibleValue}` : label;

  const handleOpenChange = (next: boolean, details?: Popover.Root.ChangeEventDetails) => {
    if (
      !next &&
      details &&
      (containsErrorTarget(details.event.target) ||
        ("relatedTarget" in details.event &&
          containsErrorTarget(details.event.relatedTarget as EventTarget | null)))
    ) {
      details.cancel();
      return;
    }
    if (next) {
      if (session.isLocked()) return;
      session.begin(baseline);
    } else {
      const active = session.getState();
      // A retained session keeps an unfinished edit, but opening alone is not an edit.
      const untouched =
        active.status === "editing" && !active.draft.clear && !differs(active.draft, baseline);
      if (
        details?.reason === "escape-key" ||
        untouched ||
        (!external && active.status !== "failed" && active.status !== "confirming")
      ) {
        cancelEditing();
        return;
      }
    }
    setOpen(next);
  };

  const handlePick = (day: CalendarDate) => {
    if (session.isLocked()) return;
    const active = session.getState();
    setDraft({
      ...(active.status === "idle" ? baseline : active.draft),
      day: day.toString(),
      clear: undefined,
    });
    if (!withTime) confirmDraft(() => setOpen(false));
  };

  return children({
    editing: open,
    callbackError,
    onEditorCancel: cancelEditing,
    getFailure: session.getFailure,
    setErrorDetailsOpen: external ? session.setErrorDetailsOpen : undefined,
    draftStatus,
    confirming: state.status === "confirming",
    draftPreview,
    input: (
      <Popover.Root open={open} onOpenChange={handleOpenChange}>
        <Popover.Trigger
          ref={register}
          disabled={session.locked}
          aria-label={accessibleName}
          aria-invalid={callbackError ? true : undefined}
          aria-describedby={
            callbackError ? `${callbackError.id} ${callbackError.hintId}` : draftStatus?.id
          }
          aria-keyshortcuts={callbackError ? "Alt+ArrowDown" : undefined}
          className={cn(TRIGGER_CLASS_NAME, callbackError && CELL_ERROR_CLASS_NAME)}
          onKeyDown={(event) => {
            if (session.isLocked()) return;
            if (event.key === "Escape" && !open && session.getState().status !== "idle") {
              event.preventDefault();
              event.stopPropagation();
              cancelEditing();
              return;
            }
            if (event.key === "ArrowDown" && !open) {
              event.preventDefault();
              handleOpenChange(true);
              return;
            }
            tabBetweenCells(event, open, navigation, { rowKey, colKey });
          }}
        />
        <Popover.Portal style={{ position: "relative", zIndex: "var(--z-portal)" }}>
          <Popover.Positioner sideOffset={4} side="bottom" align="start">
            <Popover.Popup
              data-slot={`${slotPrefix}-cell-calendar`}
              className={POPUP_CLASS_NAME}
              onContextMenu={(event) => event.stopPropagation()}
              onTouchStart={(event) => event.stopPropagation()}
            >
              <Calendar
                aria-label={label}
                isDisabled={session.locked}
                value={pickedDay}
                defaultFocusedValue={pickedDay ?? undefined}
                onChange={handlePick}
                minValue={minValue}
                maxValue={maxValue}
                isDateUnavailable={isDateUnavailable}
              />
              {withTime && (
                <UnwiredInput
                  type="time"
                  disabled={session.locked}
                  aria-label={`${label} (${labels.chooseTime})`}
                  value={activeDraft.time ?? ""}
                  onChange={(event) =>
                    setDraft({
                      ...activeDraft,
                      time: event.target.value || null,
                    })
                  }
                  className="astw:h-8 astw:text-body-md"
                />
              )}
              {(allowClear || withTime) && (
                <div
                  className={cn(
                    "astw:flex astw:justify-between astw:gap-2",
                    !allowClear && "astw:justify-end",
                  )}
                >
                  {allowClear && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={session.locked}
                      onClick={() => {
                        if (session.isLocked()) return;
                        setDraft({ day: null, time: null, clear: true });
                        confirmDraft(() => setOpen(false));
                      }}
                    >
                      {labels.clear}
                    </Button>
                  )}
                  {withTime && (
                    <Button
                      size="sm"
                      disabled={session.locked || timestamp === undefined}
                      onClick={() => {
                        if (!session.isLocked() && timestamp !== undefined)
                          confirmDraft(() => setOpen(false));
                      }}
                    >
                      {labels.done}
                    </Button>
                  )}
                </div>
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    ),
  });
}

export const dateEditor: CellEditor<DateEditorOptions, string | null> = {
  Editor: DateEditor,
  icon: <CalendarDays />,
};
