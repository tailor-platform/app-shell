import * as React from "react";

import { Card } from "../card";
import { Field } from "../field";
import { Grid } from "../grid";
import { Text } from "../text";
import { Tooltip } from "../tooltip";
import { formatMoneyValue } from "@/lib/format-money";
import { getNestedValue, renderField, renderLinkField } from "../description-card/field-renderers";
import { LabelTooltip } from "../description-card/label-tooltip";
import { FieldEditor } from "./editors";
import { DataCardActions, DataCardContext } from "./data-card-actions";
import { getEditableFields, type EditableFieldView } from "./use-data-card";
import type { DataCardField, DataCardProps } from "./types";

// ============================================================================
// Layout contract
//
// View and edit render the same cell for every field — the same grid slot,
// the same label row and a value slot the height of a control — so editing
// only swaps what is inside the value slot. Nothing else may differ between
// the modes, or fields move:
//
// - the label row has a fixed height whatever it holds (label, required
//   marker, tooltip);
// - view values sit in `ValueSlot`, which reserves an input's height;
// - the header reserves the height of the standard buttons and the title
//   never wraps.
//
// Multi-line editors (a textarea) grow their own cell; put them last.
// ============================================================================

const LABEL_ROW = "astw:flex astw:h-5 astw:min-w-0 astw:items-center astw:gap-1";

/**
 * Where focus goes after a mode switch the user made in this card: into the
 * fields when editing starts, or to wherever the card settled afterwards.
 */
type FocusRequest = { to: "fields" | "settled" };

const FOCUSABLE = 'input, select, textarea, button, [tabindex], [contenteditable="true"]';

function focusable(root: HTMLElement | null, within?: string): HTMLElement | undefined {
  if (!root) return undefined;
  const scope = within ? root.querySelector<HTMLElement>(within) : root;
  if (!scope) return undefined;
  return Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE)).find(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled, input[type="hidden"]') &&
      !element.closest('[aria-hidden="true"], [data-slot="label-tooltip"]'),
  );
}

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

function renderDisplayField<TData extends Record<string, unknown>>(
  field: DataCardField<TData>,
  value: unknown,
  data: TData,
) {
  if (field.type === "money") {
    return (
      <Text.span variant="body-md" className="astw:text-foreground astw:tabular-nums">
        {formatMoneyValue(value, data, field.typeOptions) ?? "–"}
      </Text.span>
    );
  }
  if (field.type === "link") {
    return renderLinkField(value, () => field.typeOptions.href(data), field.typeOptions.external);
  }

  const { render } = field;
  return renderField({
    id: field.key,
    label: field.label,
    type: field.type ?? "text",
    value,
    emptyBehavior: "dash",
    meta: field.typeOptions,
    data,
    render: render ? () => render(data) : undefined,
  });
}

interface FieldCellProps<TData extends Record<string, unknown>> {
  field: DataCardField<TData>;
  data: TData;
  editor?: EditableFieldView;
  editing: boolean;
  locked: boolean;
  error?: string;
  onChange: (value: unknown) => void;
}

function FieldCell<TData extends Record<string, unknown>>({
  field,
  data,
  editor,
  editing,
  locked,
  error,
  onChange,
}: FieldCellProps<TData>) {
  const { label, tooltip } = field;
  const showEditor = editing && editor != null;
  const value = getNestedValue(data, field.key);
  const labelId = React.useId();

  return (
    <Field.Root
      invalid={showEditor && error != null}
      data-data-card-field=""
      className="astw:min-w-0 astw:items-stretch"
    >
      <div className={LABEL_ROW}>
        <Field.Label id={labelId} className="astw:truncate astw:text-muted-foreground">
          {label}
          {showEditor && editor.edit.editorOptions?.required && (
            <span
              aria-hidden="true"
              data-slot="field-required-marker"
              className="astw:ml-0.5 astw:text-danger-text"
            >
              *
            </span>
          )}
        </Field.Label>
        {tooltip && <LabelTooltip label={label} tooltip={tooltip} />}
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
        <ValueSlot labelId={labelId}>{renderDisplayField(field, value, data)}</ValueSlot>
      )}
    </Field.Root>
  );
}

// ============================================================================
// DataCard
// ============================================================================

/**
 * DataCard — One record's fields, shown and, when you opt in, edited in place.
 *
 * Fields use `type` and `typeOptions` for display, or a custom `render`.
 * Add `edit` to make a field editable. The same grid serves both modes: editing
 * swaps values for editors without moving any field. State lives in
 * {@link useDataCard}, passed in as `value`.
 *
 * - On its own the card shows the record, with no buttons. Put any in
 *   `actions`.
 * - `<DataCard.Actions />` in `actions` adds the standard Edit / Save /
 *   Cancel, for a card that saves itself through the hook's `onSave`.
 * - Without `onSave`, the page drives `setEditing` and `commitChanges`, so
 *   header cards and line items can be saved together.
 *
 * With `onSave`, Escape cancels editing.
 *
 * @example
 * ```tsx
 * const details = useDataCard({
 *   data: order,
 *   fields: [
 *     {
 *       key: "status",
 *       label: "Status",
 *       type: "badge",
 *       typeOptions: { badgeLabelMap: { CONFIRMED: "Confirmed" } },
 *     },
 *     {
 *       key: "shipTo",
 *       label: "Ship to",
 *       edit: { editorType: "combobox", editorOptions: { options: warehouses, required: true } },
 *     },
 *   ] satisfies DataCardFieldDefinition<typeof order>[],
 *   onSave: saveDetails,
 * });
 *
 * // Display only
 * <DataCard value={details} title="Order details" />
 *
 * // With Edit / Save / Cancel
 * <DataCard value={details} title="Order details" actions={<DataCard.Actions />} />
 * ```
 */
function DataCardRoot<TData extends Record<string, unknown>>({
  value: card,
  title,
  maxColumns = 3,
  actions,
  className,
  style,
}: DataCardProps<TData>) {
  const { data, isEditing: editing, isSaveLocked: locked, errors, onSave } = card;
  const editable = getEditableFields(card.fields, card.savedData);
  const editorFor = new Map(editable.map((field) => [field.key, field]));

  const formId = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const titleRef = React.useRef<HTMLHeadingElement>(null);
  const fieldsRef = React.useRef<HTMLDivElement>(null);
  // Requested by the card's own controls and Escape, so a mode switch from
  // outside (a page-level Edit) leaves focus where it is. The element to focus
  // only exists once the new mode has rendered, so an effect moves it then.
  const [focusRequest, setFocusRequest] = React.useState<FocusRequest | null>(null);

  React.useEffect(() => {
    const root = rootRef.current;
    if (focusRequest == null || root == null) return;
    if (focusRequest.to === "fields") {
      focusable(fieldsRef.current)?.focus();
    } else if (root.dataset.mode === "view") {
      const edit = root.querySelector<HTMLButtonElement>('[data-slot="data-card-edit"]');
      // Without a usable Edit button, the title keeps focus in the card
      (edit && !edit.disabled ? edit : titleRef.current)?.focus();
    } else {
      const invalid = focusable(fieldsRef.current, "[data-data-card-field][data-invalid]");
      const active = root.ownerDocument.activeElement;
      if (invalid) {
        invalid.focus();
      } else if (active == null || active === root.ownerDocument.body) {
        // Save was disabled while saving, which drops focus
        root.querySelector<HTMLElement>('[data-slot="data-card-save"]')?.focus();
      }
    }
  }, [focusRequest]);

  const startEditing = () => {
    card.setEditing(true);
    setFocusRequest({ to: "fields" });
  };

  const cancel = () => {
    card.revert();
    card.setEditing(false);
    setFocusRequest({ to: "settled" });
  };

  const save = async () => {
    if (locked) return;
    await card.save();
    setFocusRequest({ to: "settled" });
  };

  const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    // A field's `render` can draw anything: a form in a dialog, whose submit
    // React bubbles here, or a button without a `type`, which submits this one.
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    const { submitter } = event.nativeEvent;
    if (submitter && fieldsRef.current?.contains(submitter)) return;
    void save();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    // Without `onSave` the page owns the edit session, so one card can't leave it
    if (event.key !== "Escape" || !onSave || !editing || locked) return;
    // A control that handles Escape itself (closing a Combobox list) marks it
    // handled. React also bubbles events out of portals, so an Escape in a
    // popup reaches this card; it closes the popup only.
    if (event.defaultPrevented || event.nativeEvent.isComposing) return;
    if (!event.currentTarget.contains(event.target as Node)) return;
    event.preventDefault();
    cancel();
  };

  const sections: DataCardField<TData>[][] = [[]];
  for (const field of card.fields) {
    if (field.type === "divider") sections.push([]);
    else sections[sections.length - 1].push(field);
  }

  // One grid per section, the same in both modes
  const fieldSections = (
    <div ref={fieldsRef} className="astw:flex astw:flex-col astw:gap-4 astw:px-6 astw:pb-6">
      {sections.map((fields, index) => (
        <React.Fragment key={index}>
          {index > 0 && <hr className="astw:h-px astw:border-none astw:bg-border" />}
          <Grid columns={{ max: maxColumns }} gapX={6} gapY={4}>
            {fields.map((field, fieldIndex) => (
              <Grid.Item key={`${field.key}-${fieldIndex}`} colSpan={field.colSpan}>
                <FieldCell
                  field={field}
                  data={data}
                  editor={editorFor.get(field.key)}
                  editing={editing}
                  locked={locked}
                  error={errors[field.key]}
                  onChange={(next) =>
                    card.updateField(field.key as keyof TData & string, next as never)
                  }
                />
              </Grid.Item>
            ))}
          </Grid>
        </React.Fragment>
      ))}
    </div>
  );

  return (
    <Tooltip.Provider delay={300}>
      <Card.Root
        ref={rootRef}
        data-slot="data-card"
        data-mode={editing ? "edit" : "view"}
        aria-busy={locked || undefined}
        className={className}
        style={style}
        onKeyDown={handleKeyDown}
      >
        <div className="astw:flex astw:items-center astw:justify-between astw:gap-4 astw:px-6 astw:py-6">
          <Text.h3
            ref={titleRef}
            tabIndex={-1}
            variant="heading-md"
            className="astw:min-w-0 astw:truncate astw:leading-none astw:outline-none"
            data-slot="data-card-title"
          >
            {title}
          </Text.h3>
          {actions != null && (
            <div className="astw:flex astw:min-h-8 astw:shrink-0 astw:items-center astw:gap-2">
              <DataCardContext.Provider
                value={{
                  formId,
                  editing,
                  locked,
                  hasEditableFields: editable.length > 0,
                  canSave: onSave != null,
                  startEditing,
                  cancel,
                }}
              >
                {actions}
              </DataCardContext.Provider>
            </div>
          )}
        </div>
        {onSave ? (
          // Around the fields only: a button or dialog in `actions` must not
          // submit it. The standard Save points here with its `form` attribute.
          <form id={formId} noValidate onSubmit={handleSubmit}>
            {fieldSections}
          </form>
        ) : (
          fieldSections
        )}
      </Card.Root>
    </Tooltip.Provider>
  );
}

export const DataCard = Object.assign(DataCardRoot, { Actions: DataCardActions });
