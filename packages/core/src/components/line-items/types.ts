import type { LineItemsColumn } from "./document";
import type { LineItemsChangeset, LineItemsIdentityOptions } from "./document/types";
import type { LINE_ITEMS_EDITING } from "./editing";

export type { LineItemsChangeset, LineItemsColumn, LineItemsEditor } from "./document/types";

/** Owns one local document, cell editing, and save preparation; consumers own persistence. */
/** Manual reordering policy; sorting will be configured separately. */
export type LineItemsReordering = "manual" | "none";

export type UseLineItemsOptions<TRow extends Record<string, unknown>> = {
  columns: readonly LineItemsColumn<TRow>[];
  /** Read once. ID-less rows are unsaved creations and are removed by reset(). Use reset(rows) for confirmed data; remount the hook's owner to display another document. */
  defaultLines?: readonly TRow[];
  /**
   * How users can change line order by hand. `"manual"` (default) shows drag handles and keyboard movement;
   * `"none"` hides them and disables reorderLine. Neither restricts other row commands.
   */
  reordering?: LineItemsReordering;
} & LineItemsIdentityOptions<TRow>;

export type LineItemsSavePreparation<TRow extends Record<string, unknown>> =
  | {
      readonly status: "ready";
      readonly changes: LineItemsChangeset<TRow>;
      /** Releases only this save's lock. Call in finally; repeated calls do nothing. */
      readonly finish: () => void;
    }
  | { readonly status: "invalid" }
  | { readonly status: "interrupted" };

export type UseLineItemsReturn<TRow extends Record<string, unknown>> = {
  /** Internal handle retained by object spread; not a second owner of row data. */
  readonly [LINE_ITEMS_EDITING]: object;
  readonly columns: readonly LineItemsColumn<TRow>[];
  readonly lines: readonly TRow[];
  readonly reordering: LineItemsReordering;
  /** Adopted changes or unsaved creations; unconfirmed cell drafts are not included. */
  readonly isDirty: boolean;
  /** Side-effect-free net changes using this render's column equality; does not confirm drafts, validate, save, or advance the baseline. */
  getChanges: () => LineItemsChangeset<TRow>;
  /** Blocks new user edits and mutation commands throughout preparation and consumer-owned saving. */
  readonly isSaveLocked: boolean;
  /** Locks immediately and confirms drafts. Only a ready result holds the lock; invalid input or interrupted confirmation releases it. Never persists or advances the baseline. Rejects on concurrent use or unexpected errors, including validators that throw or reject. */
  commitChanges: () => Promise<LineItemsSavePreparation<TRow>>;
  /** With no rows, restores the saved baseline and discards unsaved creations and drafts; unavailable while save-locked. With rows, adopts them as the new baseline and discards drafts; every row requires a persisted ID. Available after preparation without releasing the save lock. */
  reset: (confirmedLines?: readonly TRow[]) => void;
  getLineKey: (row: TRow) => string;
  /** Updates an accessorKey-owned property and discards its drafts; persisted identity cannot change. */
  updateField: <K extends keyof TRow & string>(lineKey: string, key: K, value: TRow[K]) => void;
  /** Appends a new creation without requiring an ID; removes any supplied persisted ID. */
  addLine: (line: TRow) => string;
  removeLine: (lineKey: string) => void;
  /** Moves a line after another current line; null moves it to the front. Requires reordering: "manual". */
  reorderLine: (lineKey: string, afterLineKey: string | null) => void;
};
