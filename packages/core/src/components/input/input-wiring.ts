import { createContext, useContext } from "react";

// How an `Input` treats the field around it:
// - "none": no `Field.Root`; render a plain `<input>`.
// - "field": inside a `Field.Root`; the Input is the field's control.
// - "field-control": `Field.Control` rendered it and already wires the field,
//   so a second control would nest inside the first.
export type InputWiring = "none" | "field" | "field-control";

export const InputWiringContext = createContext<InputWiring>("none");

export function useInputWiring() {
  return useContext(InputWiringContext);
}
