import * as React from "react";
import { InfoIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "../button";
import { Card } from "../card";
import { Field } from "../field";
import { Text } from "../text";
import { Tooltip } from "../tooltip";
import { getNestedValue, renderField } from "../description-card/field-renderers";
import { FieldEditor } from "./editors";
import { useDataCardT } from "./i18n";
import { GRID_CLASS, spanClass } from "./layout";
import { getEditableFields, isDivider, type EditableFieldView } from "./use-data-card";
import type { DataCardField, DataCardFieldLabel, DataCardProps } from "./types";

// ============================================================================
// Layout contract
//
// View and edit render the same cell for every field — the same grid slot,
// the same label row and a value slot the height of a control — so editing
// only swaps what is inside the value slot. Nothing else may differ between
// the modes, or fields move:
//
// - the label row has a fixed height whatever it holds (label, required
//   marker, hint, icon);
// - view values sit in `ValueSlot`, which reserves an input's height;
// - the header's action area has a fixed height and the title never wraps.
//
// Multi-line editors (a textarea) grow their own cell; put them last.
// ============================================================================

const LABEL_ROW = "astw:flex astw:h-5 astw:min-w-0 astw:items-center astw:gap-1";

type AnyField = DataCardField<Record<string, unknown>>;

/** Where focus goes once a mode switch the user started has rendered. */
type FocusTarget = "fields" | "edit" | "save" | "error";

const FOCUSABLE = 'input, select, textarea, button, [tabindex], [contenteditable="true"]';

function focusable(root: HTMLElement | null, within?: string): HTMLElement | undefined {
  if (!root) return undefined;
  const scope = within ? root.querySelector<HTMLElement>(within) : root;
  if (!scope) return undefined;
  return Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE)).find(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled, input[type="hidden"]') &&
      !element.closest('[aria-hidden="true"], [data-slot="data-card-label-hint"]'),
  );
}

/**
 * A failed save keeps the card in edit mode with the user's changes so they
 * can retry. The caller reports the failure (`setErrors`, a toast); log it
 * rather than rethrow, as a rethrow would surface as an unhandled rejection.
 */
function reportSaveFailure(error: unknown) {
  console.error("[DataCard] onSave failed:", error);
}

const labelText = (label: DataCardFieldLabel) => (typeof label === "string" ? label : label.value);

// ============================================================================
// Field parts
// ============================================================================

/**
 * A read-only value in the control's place. It reserves an input's height so
 * values line up with editors beside them, and is a `group` named by the
 * field's label so screen readers read label and value together.
 */
function ValueSlot({ labelId, children }: { labelId: string; children: React.ReactNode }) {
  return (
    <div
      data-slot="data-card-value"
      // eslint-disable-next-line jsx-a11y/prefer-tag-over-role -- A fieldset would add a legend and border; this only names a value by its label.
      role="group"
      aria-labelledby={labelId}
      className="astw:flex astw:min-h-9 astw:w-full astw:min-w-0 astw:items-center astw:text-body-md astw:text-foreground"
    >
      <div className="astw:min-w-0">{children}</div>
    </div>
  );
}

function LabelHint({ label, hint, icon }: { label: string; hint: string; icon?: React.ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <button
            type="button"
            data-slot="data-card-label-hint"
            aria-label={`${label}: ${hint}`}
            className="astw:inline-flex astw:size-4 astw:shrink-0 astw:items-center astw:justify-center astw:rounded-sm astw:text-muted-foreground astw:hover:text-foreground"
          />
        }
      >
        {icon ?? <InfoIcon className="astw:size-3.5" aria-hidden="true" />}
      </Tooltip.Trigger>
      <Tooltip.Content position={{ side: "top" }}>{hint}</Tooltip.Content>
    </Tooltip.Root>
  );
}

interface FieldCellProps {
  field: AnyField;
  data: Record<string, unknown>;
  editor?: EditableFieldView;
  editing: boolean;
  locked: boolean;
  error?: string;
  className?: string;
  onChange: (value: unknown) => void;
}

function FieldCell({
  field,
  data,
  editor,
  editing,
  locked,
  error,
  className,
  onChange,
}: FieldCellProps) {
  const label = labelText(field.label);
  const { hint, icon } = typeof field.label === "string" ? {} : field.label;
  const showEditor = editing && editor != null;
  const value = getNestedValue(data, field.key);
  const { render } = field;
  const labelId = React.useId();

  return (
    <Field.Root
      invalid={showEditor && error != null}
      data-data-card-field=""
      className={cn("astw:min-w-0 astw:items-stretch", className)}
    >
      <div className={LABEL_ROW}>
        <Field.Label
          id={labelId}
          required={showEditor && Boolean(editor.edit.editorOptions?.required)}
          className="astw:truncate astw:text-muted-foreground"
        >
          {label}
        </Field.Label>
        {hint ? (
          <LabelHint label={label} hint={hint} icon={icon} />
        ) : (
          icon && (
            <span className="astw:inline-flex astw:shrink-0 astw:text-muted-foreground">
              {icon}
            </span>
          )
        )}
      </div>
      {showEditor ? (
        <>
          <FieldEditor
            field={editor}
            value={value}
            onChange={onChange}
            disabled={locked}
            invalid={error != null}
          />
          {error != null && <Field.Error match>{error}</Field.Error>}
        </>
      ) : (
        <ValueSlot labelId={labelId}>
          {renderField({
            id: field.key,
            label,
            type: field.type ?? "text",
            value,
            emptyBehavior: "dash",
            meta: field.meta,
            data,
            render: render ? () => render(data) : undefined,
          })}
        </ValueSlot>
      )}
    </Field.Root>
  );
}

// ============================================================================
// DataCard
// ============================================================================

/**
 * DataCard — One record's fields, shown and edited in place.
 *
 * Fields are described once, with `DescriptionCard`'s display settings plus
 * an optional `edit` config, and the same grid serves both modes: pressing
 * Edit swaps values for editors without moving any field. State lives in
 * {@link useDataCard}, passed in as `value`.
 *
 * - With `onSave`, the card shows Edit / Save / Cancel and saves only itself.
 *   It has no Edit button when no field can be edited.
 * - Without `onSave`, the card shows no buttons: the page drives
 *   `setEditing` and `commitChanges`, so header cards and line items can be
 *   saved together.
 *
 * Edit moves focus to the first editor; Cancel, Escape and a successful
 * save return it to Edit. A rejected `onSave` keeps the user's changes.
 *
 * @example
 * ```tsx
 * const details = useDataCard({
 *   defaultData: order,
 *   fields: [
 *     { key: "status", label: "Status", type: "badge" },
 *     {
 *       key: "shipTo",
 *       label: "Ship to",
 *       edit: { editorType: "combobox", editorOptions: { options: warehouses, required: true } },
 *     },
 *   ],
 * });
 *
 * <DataCard value={details} title="Order details" onSave={saveDetails} />
 * ```
 */
export function DataCard<TData extends Record<string, unknown>>({
  value: card,
  title,
  maxColumns = 3,
  onSave,
  editDisabled = false,
  className,
  style,
}: DataCardProps<TData>) {
  const t = useDataCardT();
  const { data, isEditing: editing, isSaveLocked: locked, errors } = card;
  const record = data as Record<string, unknown>;
  const editable = getEditableFields(card.fields, card.savedData);
  const editorFor = new Map(editable.map((field) => [field.key, field]));
  const hasActions = onSave != null && (editing || editable.length > 0);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const fieldsRef = React.useRef<HTMLDivElement>(null);
  const editButtonRef = React.useRef<HTMLButtonElement>(null);
  const saveButtonRef = React.useRef<HTMLButtonElement>(null);
  // Set by the card's own buttons and Escape, so a mode switch from outside
  // (a page-level Edit) leaves focus where it is. The element to focus only
  // exists once the new mode has rendered, so the effect moves it after that.
  const focusAfterSwitch = React.useRef<FocusTarget | null>(null);

  React.useEffect(() => {
    const target = focusAfterSwitch.current;
    if (target == null || locked) return;
    focusAfterSwitch.current = null;
    if (target === "fields" && editing) {
      focusable(fieldsRef.current)?.focus();
    } else if (target === "error" && editing) {
      focusable(fieldsRef.current, "[data-data-card-field][data-invalid]")?.focus();
    } else if (target === "edit" && !editing) {
      editButtonRef.current?.focus();
    } else if (target === "save" && editing) {
      // Save was disabled while saving, which drops focus.
      const active = rootRef.current?.ownerDocument.activeElement;
      if (active == null || active === active.ownerDocument.body) saveButtonRef.current?.focus();
    }
  }, [editing, locked, errors]);

  const switchMode = (next: boolean) => {
    focusAfterSwitch.current = next ? "fields" : "edit";
    card.setEditing(next);
  };

  const cancel = () => {
    card.revert();
    switchMode(false);
  };

  const save = async () => {
    if (!onSave || locked) return;
    if (!card.isDirty) {
      switchMode(false);
      return;
    }
    // Set before committing: the failed commit's render may land before
    // `commitChanges` resolves here. The effect waits while the card is locked.
    focusAfterSwitch.current = "error";
    let changes: Partial<TData> | null;
    try {
      changes = await card.commitChanges();
    } catch (error) {
      focusAfterSwitch.current = null;
      reportSaveFailure(error);
      return;
    }
    if (changes == null) return;
    focusAfterSwitch.current = null;
    const next = { ...card.savedData, ...changes };
    try {
      const saved = await onSave(changes, next);
      // A returned record (normalised by the server) becomes the saved one
      card.replaceData(saved ?? next);
      switchMode(false);
    } catch (error) {
      focusAfterSwitch.current = "save";
      reportSaveFailure(error);
    } finally {
      card.finishSave();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape" || !onSave || !editing || locked) return;
    // A control that handles Escape itself (closing a Combobox list) marks it
    // handled. React also bubbles events out of portals, so an Escape in a
    // popup reaches this card; it closes the popup only.
    if (event.defaultPrevented || event.nativeEvent.isComposing) return;
    if (!event.currentTarget.contains(event.target as Node)) return;
    event.preventDefault();
    cancel();
  };

  const sections: AnyField[][] = [[]];
  for (const config of card.fields) {
    if (isDivider(config as never)) sections.push([]);
    else sections[sections.length - 1].push(config as AnyField);
  }

  const body = (
    <>
      {/* Header — one line, with an action area of fixed height */}
      <div className="astw:flex astw:items-center astw:justify-between astw:gap-4 astw:px-6 astw:py-6">
        <Text.h3
          variant="heading-md"
          className="astw:min-w-0 astw:truncate astw:leading-none"
          data-slot="data-card-title"
        >
          {title}
        </Text.h3>
        {hasActions && (
          <div className="astw:flex astw:h-8 astw:shrink-0 astw:items-center astw:gap-2">
            {editing ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={locked}
                  onClick={cancel}
                >
                  {t("cancel")}
                </Button>
                <Button ref={saveButtonRef} type="submit" size="sm" disabled={locked}>
                  {t("save")}
                </Button>
              </>
            ) : (
              <Button
                ref={editButtonRef}
                type="button"
                variant="outline"
                size="sm"
                disabled={editDisabled}
                onClick={() => switchMode(true)}
              >
                {t("edit")}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Fields — one grid per section, the same in both modes */}
      <div ref={fieldsRef} className="astw:flex astw:flex-col astw:gap-4 astw:px-6 astw:pb-6">
        {sections.map((fields, index) => (
          <React.Fragment key={index}>
            {index > 0 && <hr className="astw:h-px astw:border-none astw:bg-border" />}
            <div
              data-slot="data-card-grid"
              className={cn("astw:grid astw:gap-x-6 astw:gap-y-4", GRID_CLASS[maxColumns])}
            >
              {fields.map((field, fieldIndex) => (
                <FieldCell
                  key={`${field.key}-${fieldIndex}`}
                  field={field}
                  data={record}
                  editor={editorFor.get(field.key)}
                  editing={editing}
                  locked={locked}
                  error={errors[field.key]}
                  className={spanClass(field.colSpan, maxColumns)}
                  onChange={(next) =>
                    card.updateField(field.key as keyof TData & string, next as never)
                  }
                />
              ))}
            </div>
          </React.Fragment>
        ))}
      </div>
    </>
  );

  return (
    <Tooltip.Provider delay={300}>
      <Card.Root
        ref={rootRef}
        data-slot="data-card"
        data-mode={editing ? "edit" : "view"}
        aria-busy={locked || undefined}
        className={cn("astw:@container", className)}
        style={style}
        onKeyDown={handleKeyDown}
      >
        {onSave ? (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            {body}
          </form>
        ) : (
          body
        )}
      </Card.Root>
    </Tooltip.Provider>
  );
}
