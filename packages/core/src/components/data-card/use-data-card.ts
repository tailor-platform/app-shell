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
  validate?: (value: never, data: never) => string | null | Promise<string | null>;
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

/**
 * A failed save keeps the card in edit mode with the user's changes so they
 * can retry. The caller reports the failure (`setErrors`, a toast); log it
 * rather than rethrow, as a rethrow would surface as an unhandled rejection.
 */
function reportSaveFailure(error: unknown) {
  console.error("[DataCard] Save failed:", error);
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

/**
 * useDataCard — owns one record's values, unsaved changes and save lock for
 * a `DataCard`. Consumers own persistence: either `onSave`, or a page that
 * commits several cards (and its line items) in one handler.
 *
 * @example
 * ```tsx
 * // The card saves itself
 * const details = useDataCard({ data: order, fields, onSave: saveDetails });
 * <DataCard value={details} title="Order details" actions={<DataCard.Actions />} />
 *
 * // Or, without `onSave`, the page saves the whole document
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
  data: source,
  onSave,
}: UseDataCardOptions<TData>): UseDataCardReturn<TData> {
  const t = useDataCardT();
  // The record that editing started from, or null in view mode. Keeping it means
  // a refetch can't change fields under the user, or hand `onSave` a newer
  // version than the one they saw.
  const [session, setSession] = React.useState<TData | null>(null);
  // A confirmed record, shown until the consumer passes a new one.
  const [confirmed, setConfirmed] = React.useState<{ record: TData; source: TData } | null>(null);
  const [draft, setDraft] = React.useState<Partial<TData>>({});
  const [errors, setErrorsState] = React.useState<DataCardErrors>({});
  const [isSaveLocked, setIsSaveLocked] = React.useState(false);
  // State updates are async; the ref makes a second call in the same tick see the lock.
  const lockRef = React.useRef(false);

  const isEditing = session != null;
  const latest = confirmed?.source === source ? confirmed.record : source;
  const baseline = session ?? latest;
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
        if (!(field.key in changes) || !field.edit.validate) continue;
        const validate = field.edit.validate as (
          value: unknown,
          data: TData,
        ) => string | null | Promise<string | null>;
        const message = await validate(value, data);
        if (message) nextErrors[field.key] = message;
      }

      if (Object.keys(nextErrors).length > 0) {
        setErrorsState(nextErrors);
        lock(false);
        return null;
      }
      setErrorsState({});
      return changes;
    } catch (error) {
      // Anything unexpected (a `validate` that throws) must not leave the card locked.
      lock(false);
      throw error;
    }
  };

  const setEditing = (editing: boolean) =>
    setSession((current) => (editing ? (current ?? latest) : null));

  const replaceData = (next: TData) => {
    setConfirmed({ record: next, source });
    setSession((current) => current && next);
    setDraft({});
    setErrorsState({});
  };

  const revert = () => {
    assertUnlocked("revert");
    setDraft({});
    setErrorsState({});
  };

  const isDirty = Object.keys(getChanges()).length > 0;

  const save = async (): Promise<boolean> => {
    if (!onSave) throw new Error("[useDataCard] save needs the onSave option.");
    if (lockRef.current) return false;
    if (!isDirty) {
      setEditing(false);
      return true;
    }
    let changes: Partial<TData> | null;
    try {
      changes = await commitChanges();
    } catch (error) {
      reportSaveFailure(error);
      return false;
    }
    if (changes == null) return false;
    try {
      const saved = await onSave(changes, { ...baseline, ...changes });
      // A returned record (normalised by the server) becomes the saved one.
      // Otherwise build on the latest, which others may have changed meanwhile.
      replaceData(saved ?? { ...latest, ...changes });
      setEditing(false);
      return true;
    } catch (error) {
      reportSaveFailure(error);
      return false;
    } finally {
      lock(false);
    }
  };

  return {
    fields,
    data,
    savedData: baseline,
    isEditing,
    setEditing,
    isDirty,
    getChanges,
    updateField,
    errors,
    setErrors: setErrorsState,
    isSaveLocked,
    onSave,
    save,
    commitChanges,
    replaceData,
    finishSave: () => lock(false),
    revert,
  };
}
