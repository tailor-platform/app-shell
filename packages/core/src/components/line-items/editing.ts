import { CellEditError } from "@/components/internals/table-core/cell-edit-error";
import { createCellEditSession } from "@/components/internals/table-core/cell-session";
import type { createLineItemsDocumentStore } from "./document/store";
import type { LineItemsColumn, LineItemsSavePreparation } from "./types";

type Store<T extends Record<string, unknown>> = ReturnType<typeof createLineItemsDocumentStore<T>>;
type Session = ReturnType<typeof createCellEditSession<unknown>>;
type Cell = { property: string; session: Session; adoptedRevision?: number };
const columnId = <T extends Record<string, unknown>>(column: LineItemsColumn<T>) =>
  (column.id ?? column.accessorKey)!;

/** Internal refusal translated by the cell owner before entering error presentation. */
export class LineItemsClearError extends Error {}

class LineItemsValidationFailure extends Error {}

function failValidation(cause: unknown): never {
  // Use the generic cell error UI even if a validator throws a CellEditError.
  throw new LineItemsValidationFailure("Cell validation failed", { cause });
}

/** Binds logical cell drafts to a document, without owning another copy of its rows. @internal */
export function createLineItemsEditing<T extends Record<string, unknown>>(
  store: Store<T>,
  initialColumns: readonly LineItemsColumn<T>[],
) {
  let columns = initialColumns;
  let active = true;
  let phase: "idle" | "preparing" | "locked" = "idle";
  let saveRevision = 0;
  let permissionInterrupted = false;
  const listeners = new Set<() => void>();
  const cells = new Map<string, Map<string, Cell>>();
  function setPhase(next: typeof phase) {
    phase = next;
    for (const rowCells of cells.values())
      for (const cell of rowCells.values()) cell.session.setLocked(next !== "idle");
    // oxlint-disable-next-line unicorn/no-useless-spread -- Subscriptions can change during notification.
    for (const listener of [...listeners]) listener();
  }
  function assertCanMutate() {
    if (phase !== "idle") throw new Error("LineItems is locked for saving");
  }
  function retireCells() {
    const previous = [...cells.values()].flatMap((rowCells) => [...rowCells.values()]);
    cells.clear();
    for (const cell of previous) {
      cell.session.reset();
      cell.session.deactivate();
    }
  }
  const columnFor = (id: string) => columns.find((column) => columnId(column) === id);
  let indexedSnapshot: readonly T[] | undefined;
  let rowsByKey = new Map<string, T>();
  function getCurrentRow(key: string) {
    const snapshot = store.getSnapshot();
    if (snapshot !== indexedSnapshot) {
      rowsByKey = new Map(snapshot.map((row) => [store.getLineKey(row), row]));
      indexedSnapshot = snapshot;
    }
    return rowsByKey.get(key);
  }

  function discardDeniedDraft(cell: Cell) {
    if (cell.adoptedRevision === cell.session.getRevision()) return;
    if (phase === "preparing" && cell.session.getState().status !== "idle")
      permissionInterrupted = true;
    cell.session.reset();
  }

  function refuseEdit(cell: Cell): never {
    if (phase === "preparing") discardDeniedDraft(cell);
    throw new Error("The cell is not editable");
  }

  function cancelProperty(key: string, property: string, source?: Session) {
    for (const cell of cells.get(key)?.values() ?? [])
      if (cell.property === property && cell.session !== source) cell.session.reset();
  }
  function purgeRemoved() {
    for (const [key, rowCells] of cells) {
      if (getCurrentRow(key)) continue;
      for (const cell of rowCells.values()) cell.session.deactivate();
      cells.delete(key);
    }
  }
  function assertColumns(next: readonly LineItemsColumn<T>[]) {
    store.assertColumns(next);
    if (next.some((column) => column.edit && column.accessorKey === store.idKey))
      throw new Error("Line IDs cannot have cell editors");
  }
  assertColumns(initialColumns);

  return {
    /** Validates proposed columns without changing committed configuration or drafts. */
    assertColumns,
    assertCanMutate,
    isSaveLocked: () => phase !== "idle",
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async commitChanges(): Promise<LineItemsSavePreparation<T>> {
      if (!active) throw new Error("The LineItems document is no longer active");
      assertCanMutate();
      const candidate = ++saveRevision;
      const comparisonColumns = columns;
      const sessions = [...cells.values()].flatMap((rowCells) =>
        [...rowCells.values()].map((cell) => cell.session),
      );
      try {
        permissionInterrupted = false;
        setPhase("preparing");
        // A normal commit supersedes sibling drafts; preparation must not choose one by column order.
        for (const rowCells of cells.values()) {
          const pendingProperties = new Set<string>();
          for (const cell of rowCells.values()) {
            if (cell.session.getState().status === "idle") continue;
            if (pendingProperties.has(cell.property))
              throw new Error("Confirm or discard duplicate-property drafts before saving");
            pendingProperties.add(cell.property);
          }
        }
        const results = await Promise.all(sessions.map((session) => session.confirmPending()));
        if (!active || candidate !== saveRevision) return { status: "interrupted" };
        const interrupted =
          permissionInterrupted ||
          results.some(
            (success, index) => !success && sessions[index].getState().status !== "failed",
          );
        if (interrupted) {
          setPhase("idle");
          return { status: "interrupted" };
        }
        if (results.includes(false)) {
          for (const [index, success] of results.entries()) {
            if (success) continue;
            const failure = sessions[index].getFailure()?.error;
            if (failure instanceof LineItemsValidationFailure) throw failure.cause;
          }
          setPhase("idle");
          return { status: "invalid" };
        }
        const changes = store.getChanges(comparisonColumns);
        setPhase("locked");
        return {
          status: "ready",
          changes,
          finish() {
            if (candidate === saveRevision && phase === "locked") setPhase("idle");
          },
        };
      } catch (error) {
        if (active && candidate === saveRevision) setPhase("idle");
        throw error;
      }
    },
    reset(confirmedLines?: readonly T[]) {
      if (!active) throw new Error("The LineItems document is no longer active");
      if (confirmedLines !== undefined) {
        if (phase === "preparing") throw new Error("Cannot replace lines during cell preparation");
        store.replaceLines(confirmedLines, retireCells);
        return;
      }
      assertCanMutate();
      store.revert();
      for (const rowCells of cells.values())
        for (const cell of rowCells.values()) cell.session.reset();
      purgeRemoved();
    },
    getLineKey: store.getLineKey,
    /**
     * A cell deliberately reuses its session across rerenders and view remounts.
     * On-the-fly editor replacement (type or options) during an active draft is not
     * a targeted LineItems use case, so we do not compare editor contracts or migrate
     * drafts between editor-specific shapes. Keep that configuration stable mid-draft;
     * ordinary callback recreation and canEdit changes are supported independently.
     *
     * shortcut: Live editor replacement is unsupported, add session versioning if a concrete use case requires it.
     */
    getSession(row: T, column: LineItemsColumn<T>): Session {
      const key = store.getLineKey(row);
      let rowCells = cells.get(key);
      if (!rowCells) {
        rowCells = new Map();
        cells.set(key, rowCells);
      }
      let cell = rowCells.get(columnId(column));
      if (!cell) {
        const session = createCellEditSession<unknown>();
        session.setLocked(phase !== "idle");
        if (!active) session.deactivate();
        cell = { property: column.accessorKey!, session };
        rowCells.set(columnId(column), cell);
      }
      return cell.session;
    },
    /** Only a still-current successful cell check can write to the current row. */
    commitField(key: string, id: string, value: unknown) {
      const row = getCurrentRow(key);
      const column = columnFor(id);
      const cell = cells.get(key)?.get(id);
      if (!active || !row || !column?.edit || column.accessorKey === undefined || !cell)
        throw new Error("The edited cell no longer exists");
      const source = cell.session;
      if (phase === "locked") throw new Error("LineItems is locked for saving");
      if (!(column.edit.canEdit?.(row) ?? true)) refuseEdit(cell);
      const revision = source.getRevision();
      if (value === null) {
        if (column.edit.clearValue === false)
          throw new LineItemsClearError("The cell cannot be cleared");
        value = column.edit.clearValue ? column.edit.clearValue() : null;
        if (typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function") {
          void Promise.resolve(value).catch(() => {});
          throw new Error("LineItems clearValue must return a synchronous value");
        }
        if (Object.is(value, row[column.accessorKey])) return;
      }
      // The correlated property contract is checked before this heterogeneous cell boundary.
      const check = column.edit.validate as
        | ((value: unknown, row: Readonly<T>) => string | null | Promise<string | null>)
        | undefined;
      const adopt = (message: string | null | undefined) => {
        if (message) throw new CellEditError(message);
        const current = getCurrentRow(key);
        const currentColumn = columnFor(id);
        if (
          !active ||
          !current ||
          source.getRevision() !== revision ||
          !currentColumn?.edit ||
          currentColumn.accessorKey !== column.accessorKey
        )
          return;
        if (phase === "locked") throw new Error("LineItems is locked for saving");
        if (!(currentColumn.edit.canEdit?.(current) ?? true)) refuseEdit(cell);
        store.updateField(key, column.accessorKey!, value as T[keyof T & string], () => {
          // Reconciliation can run on publication, before confirmation settles.
          cell.adoptedRevision = revision;
        });
        cancelProperty(key, column.accessorKey!, source);
      };
      let result: ReturnType<NonNullable<typeof check>> | undefined;
      try {
        result = check?.(value, row);
      } catch (error) {
        failValidation(error);
      }
      if (result && typeof result !== "string")
        return Promise.resolve(result).then(adopt, failValidation);
      return adopt(result);
    },
    addLine(input: T) {
      assertCanMutate();
      return store.addLine(input);
    },
    updateField<K extends keyof T & string>(key: string, property: K, value: T[K]) {
      assertCanMutate();
      store.updateField(key, property, value);
      // Even a no-op direct write supersedes the editor's intent.
      cancelProperty(key, property);
    },
    removeLine(key: string) {
      assertCanMutate();
      store.removeLine(key);
      purgeRemoved();
    },
    /** Adopts committed columns and retires removed cells or denied drafts. */
    reconcileColumns(next: readonly LineItemsColumn<T>[]) {
      assertColumns(next);
      columns = next;
      for (const [key, rowCells] of cells) {
        for (const [id, cell] of rowCells) {
          const after = columnFor(id);
          if (!after?.edit) {
            const { session } = cell;
            const retire = () => {
              session.reset();
              session.deactivate();
            };
            rowCells.delete(id);
            // Publishing an adopted value can remove its editor before confirmation settles.
            const pending =
              cell.adoptedRevision === session.getRevision() && session.getPendingConfirmation();
            if (pending) void pending.then(retire);
            else retire();
            continue;
          }
          if (after.accessorKey !== cell.property) {
            cell.property = after.accessorKey!;
            cell.session.reset();
          }
          const row = getCurrentRow(key);
          if (row && !(after.edit.canEdit?.(row) ?? true)) discardDeniedDraft(cell);
          if (active) cell.session.activate(true);
        }
        if (rowCells.size === 0) cells.delete(key);
      }
    },
    deactivate() {
      active = false;
      saveRevision++;
      for (const rowCells of cells.values())
        for (const cell of rowCells.values()) cell.session.deactivate();
      setPhase("idle");
    },
    activate() {
      active = true;
      for (const rowCells of cells.values())
        for (const cell of rowCells.values()) cell.session.activate(true);
    },
  };
}

export type LineItemsEditing<T extends Record<string, unknown>> = ReturnType<
  typeof createLineItemsEditing<T>
>;
/** Internal document handle; enumerable symbol properties survive shallow copies. */
export const LINE_ITEMS_EDITING = Symbol("LineItems.editing");

export function getLineItemsEditing<T extends Record<string, unknown>>(
  value: object,
): LineItemsEditing<T> {
  const editing = (value as { [LINE_ITEMS_EDITING]?: LineItemsEditing<T> })[LINE_ITEMS_EDITING];
  if (!editing) throw new Error("Editable LineItems requires the value returned by useLineItems");
  return editing;
}
