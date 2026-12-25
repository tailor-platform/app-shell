---
kind: code-backed
slug: markdown
title: MarkdownRenderer
description: Render Markdown with themed content and a responsive table of contents
sources:
  - packages/core/src/components/markdown-renderer/**
---

# MarkdownRenderer

Use `useMarkdownRenderer` to prepare a Markdown document, then pass its result to `MarkdownRenderer`. The hook owns the source, heading IDs, and rendering rules. The component owns the layout and accepts `className` on its outer container. Neither requires a router or AppShell provider.

The table of contents sits above the document in narrow containers and on the right in wide containers. It links to top-level headings and is omitted when there are none. Its title follows the AppShell locale and falls back to English outside AppShell. Headings preserve their level and use [`Text`](./text.md); tables use [`Table`](./table.md). The renderer displays block content, so do not place it inside a paragraph.

## Basic usage

<!-- example: basic-usage -->

<!-- api -->

## Customize the rendering

Pass rendering replacements to `useMarkdownRenderer`. The supported element keys are `h1`–`h6`, `p`, `blockquote`, `ul`, `ol`, `li`, `pre`, `code`, and `table`. These replacements receive the corresponding HTML element's props. A custom heading should preserve its level and forward its `id` so that the table of contents still links to it. Use `getHeadingSlug` to change the base ID; the hook assigns unique IDs from the same parse for both the headings and the table of contents.

`components.a` receives `{ href, title, children }` only for allowed destinations. Use it to choose, for example, a router link for a relative URL. `components.codeBlock` receives `{ code, lang }` for a fenced block, without any other fence metadata. It takes precedence over `pre` and `code` for that block and does not affect inline code.

For purely visual changes, set `className` on `MarkdownRenderer` and style descendants within that scope.

## Add a named block

Register a lowercase name in `directives` and use the standalone directive syntax inspired by [`remark-directive`](https://github.com/remarkjs/remark-directive):

- `:::name` opens a container, closed by `:::` on its own line. A registered component receives `{ children }`, the rendered Markdown body.
- `::name[text]` is a single-line text directive. Register `{ mode: "text", component }` to receive `{ text }`, with surrounding whitespace trimmed. The label is literal text, not rendered Markdown.

Start directives at the beginning of a line and separate them from ordinary surrounding Markdown with blank lines. Unregistered directives and mismatched modes display as text. Inline, nested and attribute-bearing directives are not supported; text labels do not support escaped or nested brackets.

GitHub-style `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, and `> [!CAUTION]` remain static callouts and are separate from the custom directive registry.

<!-- example: customization -->

## Input restrictions

Raw HTML and JSX are rendered as text. Links allow relative destinations, fragments, and `http`, `https`, and `mailto` URLs; other destinations lose the link but keep the label. Images show their alt text instead of loading a resource. Code fences keep their text and a simple language identifier, ignoring any extra attributes. Task-list checkboxes are not editable. Only register directive components that are safe to render when the Markdown author requests them.
