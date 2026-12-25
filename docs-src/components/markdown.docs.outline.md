---
kind: code-backed
slug: markdown
title: Markdown
description: Render Markdown with AppShell typography, tables, and named blocks
sources:
  - packages/core/src/components/markdown/**
---

# Markdown

Render a Markdown string with AppShell styling, without requiring a router or AppShell provider. Headings preserve their level and use [`Text`](./text.md); tables use [`Table`](./table.md). The component renders block content, so do not place it inside a paragraph.

## Basic usage

<!-- example: basic-usage -->

<!-- api -->

## Replace an element

For a visual change, set `className` on `Markdown` and target the relevant HTML elements from that class. For example, target `.release-notes h2` to add a colored border to level-two headings.

Use `components` when the element needs different markup. Supported keys are `h1`–`h6`, `p`, `blockquote`, `ul`, `ol`, `li`, `pre`, `code`, and `table`. Replacements receive the corresponding HTML element's props, including rendered children. Omitted keys keep the AppShell defaults. Preserve the semantics of the element you replace (for example, render an `h2` for Markdown level-two headings).

## Add a named block

A quote that starts with `> [!NAME]` on its own line is a named block. `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, and `CAUTION` render as static callouts by default. Register a lowercase name in `directives` to add your own block or replace a built-in callout. An unregistered name displays as a quote with its name and body intact.

A directive component receives only `children`: the rendered body of that block, not the marker or rest of the document. Its contents use the same mappings as the rest of the document. Keep configuration such as labels and component props in your React code, not in the Markdown string.

<!-- example: customization -->

## Input restrictions

Raw HTML and JSX are rendered as text. Links allow relative destinations, fragments, and `http`, `https`, and `mailto` URLs; other destinations lose the link but keep the label. Images show their alt text instead of loading a resource. Code fences keep their text and a simple language identifier, ignoring any extra attributes. Task-list checkboxes are not editable. Only register directive components that are safe to render when the Markdown author requests them.
