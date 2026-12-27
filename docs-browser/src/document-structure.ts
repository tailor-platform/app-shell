import type { AllowElement, ExtraProps } from "react-markdown";

type Element = NonNullable<ExtraProps["node"]>;
type Root = Extract<NonNullable<Parameters<AllowElement>[2]>, { type: "root" }>;

export interface TocEntry {
  id: string;
  label: string;
  depth: number;
}

function headingText(node: Element["children"][number]): string {
  if (node.type === "text") return node.value;
  if (node.type !== "element") return "";
  if (node.tagName === "img") return String(node.properties.alt ?? "");
  return node.children.map(headingText).join("");
}

function textContent(node: Element["children"][number]): string {
  if (node.type === "text") return node.value;
  return node.type === "element" ? node.children.map(textContent).join("") : "";
}

export function codeFence(pre: Element | undefined): { code: string; lang: string } {
  const code = pre?.children.find((child) => child.type === "element");
  const classes = code?.properties.className;
  const language = Array.isArray(classes)
    ? classes.map(String).find((name) => name.startsWith("language-"))
    : undefined;
  return {
    code: (pre?.children.map(textContent).join("") ?? "").replace(/\n$/, ""),
    lang: language?.slice("language-".length) ?? "text",
  };
}

// Use the rendered headings for both the links and their destinations; code fences
// and inline Markdown formatting do not become part of the ToC.
export function rehypeDocumentStructure() {
  return (tree: Root) => {
    const toc: TocEntry[] = [];
    const ids = new Set<string>();
    const children = tree.children
      .filter((node) => node.type !== "doctype")
      .map((node) => {
        if (node.type !== "element") return node;
        if (node.tagName === "p") {
          const content = node.children.filter(
            (child) => child.type !== "text" || child.value.trim(),
          );
          const [marker] = content;
          // rehype-raw can leave a standalone marker inside a paragraph. Hoist it so
          // the live example's block elements are not rendered inside a <p>.
          if (
            content.length === 1 &&
            marker?.type === "element" &&
            marker.tagName === "example-preview"
          ) {
            return marker;
          }
        }
        if (/^h[1-6]$/.test(node.tagName)) {
          const label = headingText(node).replace(/\s+/g, " ").trim();
          if (!label) return node;
          const base =
            label
              .toLowerCase()
              .replace(/[^\p{L}\p{M}\p{N}_\s-]/gu, "")
              .replace(/ /g, "-") || "section";
          let id = base;
          for (let suffix = 1; ids.has(id); suffix++) id = `${base}-${suffix}`;
          ids.add(id);
          node.properties.id = id;
          toc.push({ id, label, depth: Math.max(0, Number(node.tagName[1]) - 2) });
        }
        return node;
      });

    const body: Element & { data: { toc: TocEntry[] } } = {
      type: "element",
      tagName: "doc-body",
      properties: {},
      children,
      data: { toc },
    };
    return { ...tree, children: [body] };
  };
}
