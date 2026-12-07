import type { CSSProperties, ReactNode } from "react";
import type { FieldDefinition, FieldDivider } from "../description-card/types";

// ============================================================================
// DATA CARD TYPES
// ============================================================================

/** A choice offered by a `combobox` editor. */
export interface DataCardOption {
  value: string;
  label: string;
}

/** Settings shared by every editor kind. */
interface EditorBase<TData, TValue> {
  /**
   * Whether the field can be edited for this record. Default: always. When it
   * returns `false` the field keeps its display rendering in edit mode and is
   * left out of validation and of the changes.
   */
  canEdit?: (data: TData) => boolean;
  /**
   * Checks a changed value during `commitChanges()`, before it is accepted.
   * Throw (or reject) to keep the draft and show the error's message under
   * the field. Not persistence: saving stays with `onSave` or the page.
   */
  onValueCommitted?: (data: Readonly<TData>, value: TValue) => void | Promise<void>;
}

interface RequiredOption {
  /** Shows the required marker and blocks `commitChanges()` while empty. */
  required?: boolean;
}

interface TextEditor<TData, TValue> extends EditorBase<TData, TValue> {
  editorType: "text";
  editorOptions?: RequiredOption & { placeholder?: string };
}

/** Multi-line text. DataCard-only: tables have no textarea editor. */
interface TextareaEditor<TData, TValue> extends EditorBase<TData, TValue> {
  editorType: "textarea";
  editorOptions?: RequiredOption & { placeholder?: string; rows?: number };
}

/** Date-only values, stored as `"YYYY-MM-DD"`. */
interface DateEditor<TData, TValue> extends EditorBase<TData, TValue> {
  editorType: "date";
  editorOptions?: RequiredOption;
}

/** A fixed list of choices; the value is the chosen option's `value`. */
interface ComboboxEditor<TData, TValue> extends EditorBase<TData, TValue> {
  editorType: "combobox";
  editorOptions: RequiredOption & {
    options: readonly DataCardOption[];
    placeholder?: string;
  };
}

interface NumberEditor<TData, TValue> extends EditorBase<TData, TValue> {
  editorType: "number";
  editorOptions?: RequiredOption & { min?: number; max?: number; step?: number };
}

/**
 * How a field is edited. The editor kinds a field accepts follow its value
 * type: string values take `text`, `textarea`, `date` or `combobox`, number
 * values take `number`. Names follow LineItems' `edit` config.
 */
export type DataCardEditor<TData, TValue> = [NonNullable<TValue>] extends [never]
  ? never
  : [NonNullable<TValue>] extends [string]
    ?
        | TextEditor<TData, TValue>
        | TextareaEditor<TData, TValue>
        | DateEditor<TData, TValue>
        | ComboboxEditor<TData, TValue>
    : [NonNullable<TValue>] extends [number]
      ? NumberEditor<TData, TValue>
      : never;

/** All editor kinds. */
export type DataCardEditorType = DataCardEditor<unknown, string | number>["editorType"];

/**
 * A field label. Use the object form to add a hint (shown in a tooltip in
 * both modes) or an icon next to the label. Neither affects editability.
 */
export type DataCardFieldLabel =
  | string
  | {
      value: string;
      hint?: string;
      icon?: ReactNode;
    };

/**
 * Display settings, the same as a `DescriptionCard` field so one `fields`
 * array can describe both cards. `emptyBehavior: "hide"` isn't supported:
 * hiding a field would move the others when editing starts.
 */
type DisplayField<TData extends Record<string, unknown>> = Omit<
  FieldDefinition<TData>,
  "label" | "emptyBehavior"
> & {
  label: DataCardFieldLabel;
  /** Grid columns the field covers, as `colSpan` on `Grid.Item`. */
  colSpan?: number | "full";
};

/** A display-only field. `key` may be a dot path, as in `DescriptionCard`. */
type ReadOnlyField<TData extends Record<string, unknown>> = DisplayField<TData> & {
  edit?: never;
};

/** An editable field: `key` names a property of the record. */
type EditableField<TData extends Record<string, unknown>> = {
  [K in keyof TData & string]: [DataCardEditor<TData, TData[K]>] extends [never]
    ? never
    : DisplayField<TData> & {
        key: K;
        /** Makes the field editable. Leave it out for a display-only field. */
        edit: DataCardEditor<TData, TData[K]>;
      };
}[keyof TData & string];

/** One field of a `DataCard`. */
export type DataCardField<TData extends Record<string, unknown>> =
  | EditableField<TData>
  | ReadOnlyField<TData>;

/** A field or a `{ type: "divider" }` between groups of fields. */
export type DataCardFieldConfig<TData extends Record<string, unknown>> =
  | DataCardField<TData>
  | FieldDivider;

/** Field messages keyed by field `key`. */
export type DataCardErrors = Partial<Record<string, string>>;

/** Options for `useDataCard`. */
export interface UseDataCardOptions<TData extends Record<string, unknown>> {
  fields: readonly DataCardFieldConfig<TData>[];
  /**
   * The saved record, read once. After a save, pass the confirmed record to
   * `replaceData`; remount the hook's owner to show another record.
   */
  defaultData: TData;
}

/**
 * State and lifecycle of one `DataCard`, following `useLineItems`: the hook
 * owns the record and its unsaved changes, consumers own persistence.
 */
export interface UseDataCardReturn<TData extends Record<string, unknown>> {
  readonly fields: readonly DataCardFieldConfig<TData>[];
  /** The saved record with the unsaved changes applied. */
  readonly data: TData;
  /** Whether the card shows editors. */
  readonly isEditing: boolean;
  /** Switches between view and edit mode. Leaving edit mode keeps unsaved changes; call `revert()` to drop them. */
  setEditing: (editing: boolean) => void;
  /** Whether any editable field differs from the saved record. */
  readonly isDirty: boolean;
  /** The changed properties only. Side-effect free: no validation, no lock. */
  getChanges: () => Partial<TData>;
  /** Updates one editable property and clears its error. Unavailable while save-locked. */
  updateField: <K extends keyof TData & string>(key: K, value: TData[K]) => void;
  /** Field messages, from validation or from `setErrors`. */
  readonly errors: DataCardErrors;
  /** Shows messages under fields, typically from a rejected save. A field's message clears when it is edited. */
  setErrors: (errors: DataCardErrors) => void;
  /** Blocks edits while changes are prepared and saved. */
  readonly isSaveLocked: boolean;
  /**
   * Locks, then validates required fields and runs `onValueCommitted` for the
   * changed ones. Returns the changes and stays locked on success; returns
   * `null` and releases the lock when a field is invalid. Never persists.
   * Throws when called while already locked.
   */
  commitChanges: () => Promise<Partial<TData> | null>;
  /** Adopts a confirmed record as the saved record and drops unsaved changes. Does not release the lock. */
  replaceData: (data: TData) => void;
  /** Releases the save lock without changing data. Call in `finally` after a successful `commitChanges()`. */
  finishSave: () => void;
  /** Drops unsaved changes and errors. Unavailable while save-locked. */
  revert: () => void;
}

/**
 * Props for the DataCard component.
 */
export interface DataCardProps<TData extends Record<string, unknown>> {
  /** The state returned by `useDataCard`. */
  value: UseDataCardReturn<TData>;
  /** Card title */
  title: ReactNode;
  /** The most columns to show, as `maxColumns` on `Grid`. Default: `3`. */
  maxColumns?: 1 | 2 | 3 | 4;
  /**
   * Saves this card on its own. When set, the card shows Edit / Save /
   * Cancel and handles Escape; Save calls `commitChanges()`, then `onSave`
   * with the changes. A returned promise keeps the card in edit mode until it
   * settles; a rejection keeps the user's changes so they can retry.
   *
   * Leave it out when the page saves the whole document: the card shows no
   * buttons and the page drives `setEditing` and `commitChanges`.
   */
  onSave?: (changes: Partial<TData>, data: TData) => void | Promise<void>;
  /** Disables the Edit button, e.g. while another card is being edited. */
  editDisabled?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Inline styles */
  style?: CSSProperties;
}
