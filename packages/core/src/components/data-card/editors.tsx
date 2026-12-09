import * as React from "react";
import { parseDate, type DateValue } from "@internationalized/date";

import { Combobox } from "../combobox";
import { DatePicker } from "../date-field";
import { Field } from "../field";
import { Textarea } from "../textarea";
import { useDataCardT } from "./i18n";
import type { DataCardOption } from "./types";
import type { EditableFieldView } from "./use-data-card";

interface FieldEditorProps {
  field: EditableFieldView;
  value: unknown;
  onChange: (value: unknown) => void;
  disabled: boolean;
  invalid: boolean;
}

type EditorOptions = {
  required?: boolean;
  placeholder?: string;
  rows?: number;
  min?: number;
  max?: number;
  step?: number;
  options?: readonly DataCardOption[];
};

const mapOption = (option: DataCardOption) => ({ label: option.label, key: option.value });

function toDateValue(value: unknown): DateValue | null {
  if (typeof value !== "string" || value === "") return null;
  try {
    return parseDate(value.slice(0, 10));
  } catch {
    return null;
  }
}

/**
 * The control a field shows in edit mode, picked by `edit.editorType`. Every
 * editor is controlled by the card's state and sits inside the field's
 * `Field.Root`, so `Field.Label` names it.
 */
export function FieldEditor({ field, value, onChange, disabled, invalid }: FieldEditorProps) {
  const t = useDataCardT();
  const options = (field.edit.editorOptions ?? {}) as EditorOptions;
  const ariaRequired = options.required || undefined;

  switch (field.edit.editorType) {
    case "textarea":
      return (
        <Textarea
          value={typeof value === "string" ? value : ""}
          rows={options.rows}
          placeholder={options.placeholder}
          disabled={disabled}
          aria-required={ariaRequired}
          aria-invalid={invalid || undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      );
    case "number":
      return (
        <Field.Control
          type="number"
          inputMode="decimal"
          value={typeof value === "number" ? String(value) : ""}
          min={options.min}
          max={options.max}
          step={options.step}
          disabled={disabled}
          aria-required={ariaRequired}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
            const raw = event.target.value;
            onChange(raw === "" ? null : Number(raw));
          }}
        />
      );
    case "date":
      return (
        <DatePicker
          value={toDateValue(value)}
          isDisabled={disabled}
          isRequired={options.required}
          isInvalid={invalid}
          onChange={(next) => onChange(next ? next.toString() : null)}
        />
      );
    case "combobox": {
      const choices = options.options ?? [];
      return (
        <Combobox
          items={[...choices]}
          mapItem={mapOption}
          value={choices.find((option) => option.value === value) ?? null}
          placeholder={options.placeholder}
          emptyText={t("noOptions")}
          disabled={disabled}
          required={options.required}
          onValueChange={(next) => onChange(next?.value ?? null)}
        />
      );
    }
    default:
      return (
        <Field.Control
          value={typeof value === "string" ? value : ""}
          placeholder={options.placeholder}
          disabled={disabled}
          aria-required={ariaRequired}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        />
      );
  }
}
