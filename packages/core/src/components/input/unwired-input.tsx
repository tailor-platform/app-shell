import * as React from "react";

import { inputBaseClasses } from "@/lib/input-classes";
import { cn } from "@/lib/utils";
import { mergeRefs, useToolbarItem } from "../toolbar/toolbar";
import type { InputProps } from "./input";

export function useInputElementProps(
  { className, type, ref: forwardedRef, name, ...props }: React.ComponentProps<"input">,
  inField = false,
) {
  const ref = React.useRef<HTMLInputElement>(null);
  useToolbarItem(ref, { handlesDirectionalKeys: true });

  return {
    ref: mergeRefs(ref, forwardedRef),
    type,
    name,
    "data-slot": "input",
    className: cn(
      inputBaseClasses,
      "astw:file:text-foreground astw:file:inline-flex astw:file:h-7 astw:file:border-0 astw:file:bg-transparent astw:file:text-label-md",
      "astw:aria-invalid:ring-danger-solid/20 astw:dark:aria-invalid:ring-danger-solid/40 astw:aria-invalid:border-danger-solid",
      inField &&
        "astw:data-invalid:ring-danger-solid/20 astw:dark:data-invalid:ring-danger-solid/40 astw:data-invalid:border-danger-solid",
      className,
    ),
    ...props,
  };
}

/**
 * `Input` that never connects to a surrounding `Field.Root`. For inputs that
 * are part of another AppShell component, so a `TreePicker` or `DataTable`
 * placed in a field doesn't hand the field its search box. Internal only.
 */
export function UnwiredInput({ onValueChange, ...props }: InputProps) {
  const inputProps = useInputElementProps(props);
  return (
    <input
      {...inputProps}
      onChange={(event) => {
        props.onChange?.(event);
        onValueChange?.(event.currentTarget.value);
      }}
    />
  );
}
