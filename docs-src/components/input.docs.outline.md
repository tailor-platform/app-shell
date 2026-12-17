---
kind: code-backed
slug: input
title: Input
description: Styled text input with consistent theming
sources:
  - packages/core/src/components/input/**
---

# Input

The `Input` component is a styled text input. Inside a `Field.Root` it connects to the field like every other AppShell control; outside one it is a plain standalone input.

## Import

```tsx
import { Input } from "@tailor-platform/app-shell";
```

## Basic Usage

<!-- example: basic-usage -->

## Props

Accepts all standard HTML `<input>` props.

| Prop            | Type                      | Default  | Description                                                     |
| --------------- | ------------------------- | -------- | --------------------------------------------------------------- |
| `type`          | `string`                  | `"text"` | HTML input type                                                 |
| `placeholder`   | `string`                  | -        | Placeholder text                                                |
| `disabled`      | `boolean`                 | `false`  | Disables the input                                              |
| `className`     | `string`                  | -        | Additional CSS classes                                          |
| `onValueChange` | `(value: string) => void` | -        | Called with the new value on every change, alongside `onChange` |

## In a form

Place `Input` directly under `Field.Root`. The field's label, description and error are linked to it, it takes the field's `disabled` state, and `Form`'s `onFormSubmit` receives its value under the field's `name`. The element itself takes the field's `name` unless the `Input` has its own, such as one from React Hook Form's `register()`.

<!-- example: in-a-field -->

Inside a `Form`, constraint attributes such as `required`, `type="email"`, `min` and `max` block `onFormSubmit` while the value is invalid, even with `noValidate`. Show the reason with `Field.Error`.

Don't wrap `Input` in `Field.Control` (`<Field.Control render={<Input />} />`). That still works but is deprecated: it logs a console warning, and the `no-field-control-input` lint rule reports it.

## Examples

### Text Input

<!-- example: text-input -->

### Email Input

<!-- example: email-input -->

### Number Input

<!-- example: number-input -->

### Disabled Input

<!-- example: disabled-input -->

### With onChange Handler

```tsx
const [value, setValue] = useState("");

<Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Type something..." />;
```

## TypeScript

```typescript
import { type InputProps } from "@tailor-platform/app-shell";
```

## Related Components

- [Button](./button.md) - Pair with inputs in forms
- [Textarea](./textarea.md) - Multi-line counterpart, for free-text that outgrows one line
- [Checkbox](./checkbox.md) - Boolean control with the same `Field` / React Hook Form integration
