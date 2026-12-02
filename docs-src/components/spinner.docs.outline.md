---
kind: code-backed
group: spinner
title: Spinner
description: Lightweight loading indicator component with accessible defaults and preset sizes
sources:
  - packages/core/src/components/spinner/**
---

# Spinner

`Spinner` is AppShell's reusable loading indicator. It renders a small rotating SVG and is used throughout the built-in UI for loading states such as `ActionPanel`, command palette search, and CSV import progress.

## Import

```tsx
import { Spinner } from "@tailor-platform/app-shell";
```

The examples below also import `Button` from `@tailor-platform/app-shell`.

## Basic usage

<!-- example: basic-usage -->

## Props

`Spinner` accepts all standard `<svg>` props plus one AppShell prop:

| Prop   | Type                                | Default     | Description                                                                |
| ------ | ----------------------------------- | ----------- | -------------------------------------------------------------------------- |
| `size` | `"xs" \| "sm" \| "default" \| "lg"` | `"default"` | Preset square size. Ignored when `width` or `height` is passed explicitly. |

Preset sizes map to:

| `size`      | Pixels |
| ----------- | ------ |
| `"xs"`      | `12`   |
| `"sm"`      | `14`   |
| `"default"` | `16`   |
| `"lg"`      | `20`   |

## Accessibility

`Spinner` defaults to decorative output unless you give it an accessible name:

- with `aria-label` or `aria-labelledby`, it renders with `role="status"`
- with `aria-hidden={true}`, it stays decorative
- with neither, it is treated as decorative and gets `aria-hidden="true"`

Use a label when the spinner is the primary visible loading affordance:

<!-- example: accessible-loading -->

When the surrounding control already has its own accessible name, keep the spinner decorative:

<!-- example: decorative-loading -->

## Sizing and styling

Compare the four size presets with an explicit `width` / `height` override. The spinner uses `currentColor`, so it inherits the surrounding text color unless you set its own color through `className`.

<!-- example: sizing-and-styling -->

## Related

- [ActionPanel](./action-panel.md) - uses `Spinner` for per-row loading states
- [WithGuard](./with-guard.md) - common place to render a loading spinner while guards resolve
