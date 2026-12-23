import type { CSSProperties, ReactNode } from "react";
import type { BadgeOptions } from "../badge-list";
import type { LinkCellOptions, MoneyCellOptions } from "../data-table/types";

// ============================================================================
// DATA CARD TYPES
// ============================================================================

/** A choice offered by a `combobox` editor. */
export interface DataCardOption<TValue extends string = string> {
  value: TValue;
  label: string;
}

/** Settings shared by every editor kind. */
interface EditorBase<TData, TValue> {
  /**
   * Whether the field can be edited for this record, checked against the
   * saved record (not unsaved edits). Default: always. When it returns
   * `false` the field keeps its display rendering in edit mode and is left out
   * of validation and of the changes.
   */
  canEdit?: (data: TData) => boolean;
  /**
   * Checks a changed value when the card is saved, during `commitChanges()`.
   * Return a message to show it under the field and stop the save, or `null`
   * when the value is valid, as with `validate` on `Field.Root`. May be async,
   * for a check on the server; catch a failed request and return a message,
   * as a throw only stops the save. `data` includes the other unsaved changes.
   */
  validate?: (value: TValue, data: Readonly<TData>) => string | null | Promise<string | null>;
}

interface RequiredOption {
  /** Shows the required marker and blocks `commitChanges()` while empty. */
  required?: boolean;
}

/**
 * Editors that can be emptied (number, date, combobox) produce `null`. On a
 * property that can't hold `null` they must set `required: true`, so an
 * empty value never reaches the changes.
 */
type ClearableOptions<TValue> = null extends TValue ? RequiredOption : { required: true };

/** Free text. Emptied, it produces `""`. */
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
type DateEditor<TData, TValue> = EditorBase<TData, TValue> & {
  editorType: "date";
} & (null extends TValue
    ? { editorOptions?: RequiredOption }
    : { editorOptions: ClearableOptions<TValue> });

/** A fixed list of choices; the value is the chosen option's `value`. */
type ComboboxEditor<TData, TValue> = EditorBase<TData, TValue> & {
  editorType: "combobox";
  editorOptions: ClearableOptions<TValue> & {
    options: readonly DataCardOption<Extract<NonNullable<TValue>, string>>[];
    placeholder?: string;
  };
};

type NumberEditor<TData, TValue> = EditorBase<TData, TValue> & {
  editorType: "number";
} & (null extends TValue
    ? { editorOptions?: RequiredOption & NumberOptions }
    : { editorOptions: ClearableOptions<TValue> & NumberOptions });

interface NumberOptions {
  min?: number;
  max?: number;
  step?: number;
}

/**
 * How a field is edited. The editor kinds a field accepts follow its value
 * type: `string` takes `text`, `textarea`, `date` or `combobox`; a union of
 * string literals takes `combobox` (its options use those values); `number`
 * takes `number`. Editors that can be emptied need `required: true` on a
 * property that can't hold `null`.
 */
export type DataCardEditor<TData, TValue> = [NonNullable<TValue>] extends [never]
  ? never
  : [NonNullable<TValue>] extends [string]
    ? string extends NonNullable<TValue>
      ?
          | TextEditor<TData, TValue>
          | TextareaEditor<TData, TValue>
          | DateEditor<TData, TValue>
          | ComboboxEditor<TData, TValue>
      : ComboboxEditor<TData, TValue>
    : [NonNullable<TValue>] extends [number]
      ? NumberEditor<TData, TValue>
      : never;

type FieldOptions<TData extends Record<string, unknown>> = {
  text: { copyable?: boolean; truncateLines?: number };
  badge: BadgeOptions & { sentenceCaseBadges?: boolean; maxVisible?: number };
  money: MoneyCellOptions<TData>;
  date: { dateFormat?: "short" | "medium" | "long" | "relative" };
  link: LinkCellOptions<TData> & { external?: boolean };
  address: { copyable?: boolean };
  reference: { referenceIdKey?: string; referenceUrlPattern?: string };
};

type FieldType = keyof FieldOptions<never>;
type FieldOptionKey = { [K in FieldType]: keyof FieldOptions<never>[K] }[FieldType];

type TypeOptions<
  TData extends Record<string, unknown>,
  K extends FieldType,
> = FieldOptions<TData>[K] & {
  [Other in Exclude<
    FieldOptionKey | "tooltip" | "currencyKey" | "hrefKey",
    keyof FieldOptions<TData>[K]
  >]?: never;
};

type BuiltInField<TData extends Record<string, unknown>> = {
  [K in FieldType]: (K extends "text" ? { type?: K } : { type: K }) &
    (K extends "link"
      ? { typeOptions: TypeOptions<TData, K> }
      : { typeOptions?: TypeOptions<TData, K> }) & { render?: never };
}[FieldType];

type CustomField<TData> = {
  type?: never;
  typeOptions?: never;
  /** Draws the value whenever this field is not showing its editor. */
  render: (data: TData) => ReactNode;
};

type DisplayField<TData extends Record<string, unknown>> = {
  /** Path to the value in the record. Only display-only fields support dot paths. */
  key: string;
  label: string;
  /** Hint shown from an info icon next to the label. */
  tooltip?: string;
  /** Grid columns the field covers, as `colSpan` on `Grid.Item`. */
  colSpan?: number | "full";
  // Reject DescriptionCard settings even on previously typed objects.
  meta?: never;
  emptyBehavior?: never;
} & (BuiltInField<TData> | CustomField<TData>);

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
export type DataCardFieldDefinition<TData extends Record<string, unknown>> =
  | DataCardField<TData>
  | { type: "divider" };

/** Field messages keyed by field `key`. */
export type DataCardErrors = Partial<Record<string, string>>;

/** Options for `useDataCard`. */
export interface UseDataCardOptions<TData extends Record<string, unknown>> {
  fields: readonly DataCardFieldDefinition<TData>[];
  /**
   * The record to show, followed as it changes, as in `DescriptionCard`.
   * While editing the card keeps the record it started from, and shows the
   * latest one again afterwards. Pass the same object until the record
   * changes: a new one replaces what was just saved.
   */
  data: TData;
  /**
   * Saves this card on its own, from `save()` or the Save button of
   * `DataCard.Actions`. Gets the changes, and the record that editing started
   * from with them applied. Send only the changes: the rest of the record may
   * be out of date by now. A returned promise keeps the card in edit mode until it settles;
   * a rejection keeps the user's changes so they can retry. Return the record
   * as saved (for example normalised by the server) to make it the card's
   * saved record.
   *
   * Leave it out for a card that is only displayed, or when the page saves
   * the whole document with `commitChanges()`.
   */
  onSave?: DataCardSaveHandler<NoInfer<TData>>;
}

type DataCardSaveHandler<TData> = (
  changes: Partial<TData>,
  data: TData,
) => void | TData | Promise<void | TData>;

/**
 * State and lifecycle of one `DataCard`: the hook owns the record and its
 * unsaved changes, consumers own persistence.
 */
export interface UseDataCardReturn<TData extends Record<string, unknown>> {
  readonly fields: readonly DataCardFieldDefinition<TData>[];
  /**
   * `savedData` with the unsaved changes applied. While editing, an
   * emptied field may hold `null` or `""` until `commitChanges()` checks it.
   */
  readonly data: TData;
  /**
   * The record that changes are measured against: the latest one, or while
   * editing the one that editing started from.
   */
  readonly savedData: TData;
  /** Whether the card shows editors. */
  readonly isEditing: boolean;
  /** Switches between view and edit mode. Leaving edit mode keeps unsaved changes; call `revert()` to drop them. */
  setEditing: (editing: boolean) => void;
  /** Whether any field that can be edited now differs from the saved record. */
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
  /** The `onSave` option. */
  readonly onSave?: DataCardSaveHandler<TData>;
  /**
   * Validates, calls `onSave` with the changes and leaves edit mode; with
   * nothing changed it only leaves edit mode. For a save button of your own,
   * as `DataCard.Actions` already calls it. Resolves to `false` when the card
   * stays in edit mode: a field is invalid, `onSave` rejected (the error is
   * logged), or a save is already running. Rejects without `onSave`.
   */
  save: () => Promise<boolean>;
  /**
   * Locks, then validates required fields and runs `validate` for the
   * changed ones. Returns the changes and stays locked on success; returns
   * `null` and releases the lock when a field is invalid. Never persists.
   * Throws when called while already locked, and releases the lock and
   * rethrows when a `validate` throws instead of returning a message.
   */
  commitChanges: () => Promise<Partial<TData> | null>;
  /**
   * Shows a confirmed record until `data` changes, and drops unsaved changes.
   * Does not release the lock.
   */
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
  /** The most columns to show, as `columns={{ max }}` on `Grid`. Default: `3`. */
  maxColumns?: 1 | 2 | 3 | 4;
  /**
   * Buttons at the end of the header: `<DataCard.Actions />` for the standard
   * Edit / Save / Cancel, your own, or both. Default: none.
   */
  actions?: ReactNode;
  /** Additional CSS classes */
  className?: string;
  /** Inline styles */
  style?: CSSProperties;
}

/** Props for `DataCard.Actions`. */
export interface DataCardActionsProps {
  /** Whether Edit is enabled, e.g. `false` while another card is being edited. Default: `true`. */
  editable?: boolean;
  /** Whether Save is enabled. Cancel stays available. Default: `true`. */
  savable?: boolean;
}
