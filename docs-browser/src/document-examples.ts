import type { ComponentType } from "react";

export interface Example {
  id: string;
  label: string;
  code: string;
  Component: ComponentType;
}

const ANCHOR = /^<example-preview name="([\w-]+)"><\/example-preview>$/;

// shortcut: read docs-kit's standalone marker + TSX fence format; use a Markdown AST if nested markers are supported.
// Track other fences so marker-like text inside a code block stays literal.
export function prepareExamples(markdown: string, exampleExports: Record<string, unknown>) {
  const lines = markdown.split(/\r?\n/);
  const body: string[] = [];
  const previewLines = new Set<number>();
  const examples = new Map<string, Example>();

  for (let i = 0; i < lines.length; i++) {
    const fence = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(lines[i]);
    if (!fence || (fence[1][0] === "`" && fence[2].includes("`"))) {
      body.push(lines[i]);
      continue;
    }

    const start = i;
    const marker = fence[1];
    const close = new RegExp(`^ {0,3}${marker[0]}{${marker.length},}[ \\t]*$`);
    while (++i < lines.length && !close.test(lines[i])) {
      // Find the end of the current fence before looking for another example.
    }

    const id = lines[start - 1] === "" ? ANCHOR.exec(lines[start - 2] ?? "")?.[1] : undefined;
    if (lines[start] === "```tsx" && i < lines.length && id) {
      // The generated Markdown already contains the snippet; only omit its preview marker.
      previewLines.add(start - 2);
      previewLines.add(start - 1);
      const words = id.split(/[-_]/).map((word) => word.charAt(0).toUpperCase() + word.slice(1));
      const name = words.join("");
      const Component = exampleExports[name];
      if (typeof Component === "function" && Object.hasOwn(exampleExports, name)) {
        if (!examples.has(id)) {
          examples.set(id, {
            id,
            label: words.join(" "),
            code: lines.slice(start + 1, i).join("\n"),
            Component: Component as ComponentType,
          });
        }
        continue;
      }
    }

    body.push(...lines.slice(start, i + 1));
  }

  return {
    markdown: body.join("\n"),
    copyMarkdown: lines.filter((_, i) => !previewLines.has(i)).join("\n"),
    examples: [...examples.values()],
  };
}
