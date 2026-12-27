// Undo and redo for the theme input.
//
// A burst of changes (dragging the radius, the colour picker) becomes one
// step: a change within MERGE_MS of the previous one replaces it instead of
// adding a step.
import { useCallback, useReducer } from "react";
import type { ThemeInput } from "../engine/model.ts";

const LIMIT = 100;
const MERGE_MS = 500;

interface State {
  past: ThemeInput[];
  present: ThemeInput;
  future: ThemeInput[];
  changedAt: number;
}

type Action =
  | { type: "set"; next: ThemeInput; at: number; merge: boolean }
  | { type: "undo" }
  | { type: "redo" };

export function reduce(state: State, action: Action): State {
  if (action.type === "undo") {
    const previous = state.past.at(-1);
    return previous
      ? {
          past: state.past.slice(0, -1),
          present: previous,
          future: [state.present, ...state.future],
          changedAt: 0,
        }
      : state;
  }
  if (action.type === "redo") {
    const [next, ...rest] = state.future;
    return next
      ? { past: [...state.past, state.present], present: next, future: rest, changedAt: 0 }
      : state;
  }
  if (action.next === state.present) return state;
  const merging = action.merge && action.at - state.changedAt < MERGE_MS && state.past.length > 0;
  return {
    past: merging ? state.past : [...state.past, state.present].slice(-LIMIT),
    present: action.next,
    future: [],
    // After a change that must stay its own step (Random), the next change starts a new step too.
    changedAt: action.merge ? action.at : 0,
  };
}

export function useHistory(initial: ThemeInput) {
  const [state, dispatch] = useReducer(reduce, {
    past: [],
    present: initial,
    future: [],
    changedAt: 0,
  });
  /** `merge: false` makes the change its own step even right after another. Random uses it. */
  const set = useCallback((update: (prev: ThemeInput) => ThemeInput, merge = true) => {
    dispatch({ type: "set", next: update(stateRef.current), at: Date.now(), merge });
  }, []);
  const stateRef = useLatest(state.present);
  return {
    input: state.present,
    set,
    undo: useCallback(() => dispatch({ type: "undo" }), []),
    redo: useCallback(() => dispatch({ type: "redo" }), []),
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}

function useLatest<T>(value: T) {
  const [ref] = useReducer((r: { current: T }) => r, { current: value });
  ref.current = value;
  return ref;
}
