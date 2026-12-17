import { createContext, useContext } from "react";

// How an `Input` treats the field around it:
// - "none": no `Field.Root` (or an AppShell component's own input, such as a
//   search box or cell editor, that must not take over a field it sits in).
//   A plain `<input>`, exactly as before Input became Field-aware.
// - "field": inside a `Field.Root`; the Input is the field's control.
// - "field-control": `Field.Control` rendered it and already wires the field,
//   so a second control would nest inside the first.
export type InputWiring = "none" | "field" | "field-control";

export const InputWiringContext = createContext<InputWiring>("none");

export function useInputWiring() {
  return useContext(InputWiringContext);
}
