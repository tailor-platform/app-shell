import * as React from "react";
import type { FieldDivider } from "../description-card/types";
import { useDataCardT } from "./i18n";
import type {
  DataCardErrors,
  DataCardFieldConfig,
  UseDataCardOptions,
  UseDataCardReturn,
} from "./types";

type AnyEditor = {
  editorType: string;
  editorOptions?: { required?: boolean };
  canEdit?: (data: never) => boolean;
  onValueCommitted?: (data: never, value: never) => void | Promise<void>;
};

/** A field with an `edit` config, seen without its per-key value typing. */
export interface EditableFieldView {
  key: string;
  edit: AnyEditor;
}

/** `{ type: "divider" }` between groups of fields. */
export function isDivider(field: DataCardFieldConfig<never>): field is FieldDivider {
  return field.type === "divider";
}

const isEmptyValue = (value: unknown) => value === null || value === undefined || value === "";

/**
 * Fields with an `edit` config whose `canEdit` allows editing. Pass the saved
 * record, so an unsaved edit can't make other fields appear or disappear.
 */
export function getEditableFields<TData extends Record<string, unknown>>(
  fields: readonly DataCardFieldConfig<TData>[],
  data: TData,
): EditableFieldView[] {
  const editable: EditableFieldView[] = [];
  for (const field of fields as readonly (FieldDivider | Partial<EditableFieldView>)[]) {
    if (!("edit" in field) || field.edit == null || field.key == null) continue;
    const canEdit = field.edit.canEdit as ((data: TData) => boolean) | undefined;
    if (canEdit?.(data) ?? true) editable.push(field as EditableFieldView);
  }
  return editable;
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message !== "" ? error.message : fallback;
}

/**
 * useDataCard — owns one record's values, unsaved changes and save lock for
 * a `DataCard`. Consumers own persistence: either the card's `onSave`, or a
 * page that commits several cards (and its line items) in one handler.
 *
 * @example
 * ```tsx
 * const details = useDataCard({ defaultData: order, fields });
 *
 * // The card saves itself
 * <DataCard value={details} title="Order details" onSave={saveDetails} />
 *
 * // Or the page saves the whole document
 * const save = async () => {
 *   const changes = await details.commitChanges();
 *   if (!changes) return; // a field is invalid; the card shows why
 *   try {
 *     const saved = await saveOrder(changes);
 *     details.replaceData(saved);
 *     details.setEditing(false);
 *   } finally {
 *     details.finishSave();
 *   }
 * };
 * ```
 */
export function useDataCard<TData extends Record<string, unknown>>({
  fields,
  defaultData,
}: UseDataCardOptions<TData>): UseDataCardReturn<TData> {
  const t = useDataCardT();
  const [baseline, setBaseline] = React.useState(defaultData);
  const [draft, setDraft] = React.useState<Partial<TData>>({});
  const [errors, setErrorsState] = React.useState<DataCardErrors>({});
  const [isEditing, setIsEditing] = React.useState(false);
  const [isSaveLocked, setIsSaveLocked] = React.useState(false);
  // State updates are async; the ref makes a second call in the same tick see the lock.
  const lockRef = React.useRef(false);

  const data = React.useMemo(() => ({ ...baseline, ...draft }), [baseline, draft]);

  const editable = getEditableFields(fields, baseline);

  // Only fields that are editable now count: a draft left on a field that
  // `canEdit` no longer allows is neither validated nor saved.
  const getChanges = (): Partial<TData> => {
    const changes: Partial<TData> = {};
    for (const { key } of editable as { key: keyof TData & string }[]) {
      if (key in draft && !Object.is(draft[key], baseline[key])) changes[key] = draft[key];
    }
    return changes;
  };

  const assertUnlocked = (action: string) => {
    if (lockRef.current) throw new Error(`[useDataCard] ${action} is unavailable while saving.`);
  };

  const updateField = <K extends keyof TData & string>(key: K, value: TData[K]) => {
    assertUnlocked("updateField");
    setDraft((current) => ({ ...current, [key]: value }));
    setErrorsState((current) => {
      if (current[key] === undefined) return current;
      const { [key]: _cleared, ...rest } = current;
      return rest;
    });
  };

  const lock = (locked: boolean) => {
    lockRef.current = locked;
    setIsSaveLocked(locked);
  };

  const commitChanges = async (): Promise<Partial<TData> | null> => {
    if (lockRef.current) throw new Error("[useDataCard] commitChanges is already running.");
    lock(true);

    try {
      const changes = getChanges();
      const nextErrors: DataCardErrors = {};
      for (const field of editable) {
        const value = data[field.key];
        if (field.edit.editorOptions?.required && isEmptyValue(value)) {
          nextErrors[field.key] = t("required");
          continue;
        }
        if (!(field.key in changes) || !field.edit.onValueCommitted) continue;
        try {
          await (field.edit.onValueCommitted as (d: TData, v: unknown) => unknown)(data, value);
        } catch (error) {
          nextErrors[field.key] = errorMessage(error, t("invalid"));
        }
      }

      if (Object.keys(nextErrors).length > 0) {
        setErrorsState(nextErrors);
        lock(false);
        return null;
      }
      setErrorsState({});
      return changes;
    } catch (error) {
      // Anything unexpected (a throwing `canEdit`) must not leave the card locked.
      lock(false);
      throw error;
    }
  };

  const replaceData = (next: TData) => {
    setBaseline(next);
    setDraft({});
    setErrorsState({});
  };

  const revert = () => {
    assertUnlocked("revert");
    setDraft({});
    setErrorsState({});
  };

  return {
    fields,
    data,
    savedData: baseline,
    isEditing,
    setEditing: setIsEditing,
    isDirty: Object.keys(getChanges()).length > 0,
    getChanges,
    updateField,
    errors,
    setErrors: setErrorsState,
    isSaveLocked,
    commitChanges,
    replaceData,
    finishSave: () => lock(false),
    revert,
  };
}
