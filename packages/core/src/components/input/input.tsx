import type * as React from "react";
import { Input as BaseInput } from "@base-ui/react/input";

import { useOnceWarnings } from "@/hooks/use-once-warnings";
import { useInputWiring } from "./input-wiring";
import { UnwiredInput, useInputElementProps } from "./unwired-input";

type InputProps = React.ComponentProps<"input"> & {
  /** Called with the new value on every change, alongside `onChange`. */
  onValueChange?: (value: string) => void;
};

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
 * <Input type="search" aria-label="Search orders" />
 *
 * <Field.Root name="email">
 *   <Field.Label>Email</Field.Label>
 *   <Input type="email" required />
 *   <Field.Error match="valueMissing">Email is required.</Field.Error>
 * </Field.Root>
 * ```
 */
function Input(props: InputProps) {
  const wiring = useInputWiring();
  useOnceWarnings(wiring === "field-control" ? [RENDERED_BY_FIELD_CONTROL_WARNING] : []);

  return wiring === "field" ? <FieldInput {...props} /> : <UnwiredInput {...props} />;
}

function FieldInput({ onValueChange, ...props }: InputProps) {
  const inputProps = useInputElementProps(props, true);
  const { name } = inputProps;

  // Base UI fixes controlled vs uncontrolled on the first render, so a
  // `value={record?.name}` that starts undefined would never show the loaded
  // value. A `value` prop that is present means controlled: start it empty.
  const controlledValue =
    "value" in props && props.value === undefined && props.defaultValue === undefined
      ? { value: "" }
      : {};

  return (
    <BaseInput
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
