import * as React from "react";
import { Field as BaseField } from "@base-ui/react/field";

import { cn } from "@/lib/utils";
import { inputBaseClasses } from "@/lib/input-classes";
import { useInputWiring } from "./input-wiring";
import { mergeRefs, useToolbarItem } from "../toolbar/toolbar";

type InputProps = React.ComponentProps<"input"> & {
  /** Called with the new value on every change, alongside `onChange`. */
  onValueChange?: (value: string) => void;
};

// Once per page load, not per instance: a form can hold dozens of these.
let warnedRenderedByFieldControl = false;

const RENDERED_BY_FIELD_CONTROL_WARNING =
  "Input: `<Field.Control render={<Input />} />` is deprecated. Input connects to Field.Root by itself — place `<Input />` directly under <Field.Root>. The Field.Control wrapper will stop being supported in v2.";

/**
 * A styled text input.
 *
 * Inside a `Field.Root` it connects to the field like every other AppShell
 * control: the label, description and error are linked, and it takes the
 * field's `name`, `disabled` and validation state. Outside a `Field.Root` it is
 * a plain standalone input.
 *
 * @example
 * ```tsx
 * import { Field, Input } from "@tailor-platform/app-shell";
 *
 * <Input type="search" placeholder="Search orders" />
 *
 * <Field.Root name="email">
 *   <Field.Label>Email</Field.Label>
 *   <Input type="email" required />
 *   <Field.Error match="valueMissing">Email is required.</Field.Error>
 * </Field.Root>
 * ```
 */
function Input({ className, type, ref: forwardedRef, name, onValueChange, ...props }: InputProps) {
  const ref = React.useRef<HTMLInputElement>(null);
  useToolbarItem(ref, { handlesDirectionalKeys: true });
  const wiring = useInputWiring();
  const renderedByFieldControl = wiring === "field-control";
  React.useEffect(() => {
    if (!renderedByFieldControl || warnedRenderedByFieldControl) return;
    warnedRenderedByFieldControl = true;
    console.warn(RENDERED_BY_FIELD_CONTROL_WARNING);
  }, [renderedByFieldControl]);

  const inputProps = {
    ref: mergeRefs(ref, forwardedRef),
    type,
    name,
    "data-slot": "input",
    className: cn(
      inputBaseClasses,
      "astw:file:text-foreground astw:file:inline-flex astw:file:h-7 astw:file:border-0 astw:file:bg-transparent astw:file:text-label-md",
      "astw:aria-invalid:ring-danger-solid/20 astw:dark:aria-invalid:ring-danger-solid/40 astw:aria-invalid:border-danger-solid",
      // Field sets `data-invalid`; outside a field the classes stay as they were.
      wiring === "field" &&
        "astw:data-invalid:ring-danger-solid/20 astw:dark:data-invalid:ring-danger-solid/40 astw:data-invalid:border-danger-solid",
      className,
    ),
    ...props,
  };

  if (wiring !== "field") {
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

  // Base UI fixes controlled vs uncontrolled on the first render, so a
  // `value={record?.name}` that starts undefined would never show the loaded
  // value. A `value` prop that is present means controlled: start it empty.
  const controlledValue =
    "value" in props && props.value === undefined && props.defaultValue === undefined
      ? { value: "" }
      : {};

  return (
    <BaseField.Control
      {...inputProps}
      {...controlledValue}
      onValueChange={onValueChange}
      // The field's name wins in Base UI, but React Hook Form's `register()`
      // finds the field by the input's own name, so keep one that was given.
      render={(renderProps) => <input {...renderProps} {...(name !== undefined && { name })} />}
    />
  );
}

export { Input, type InputProps };
