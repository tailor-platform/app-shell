import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { AppShellConfigContext, buildConfigurations } from "@/contexts/appshell-context";
import { MarkdownRenderer, useMarkdownRenderer, type UseMarkdownRendererOptions } from ".";

// The component deliberately does not require a router or AppShell provider.
afterEach(cleanup);

function Document({
  children,
  className,
  ...options
}: Omit<UseMarkdownRendererOptions, "source"> & { children: string; className?: string }) {
  const value = useMarkdownRenderer({ source: children, ...options });
  return <MarkdownRenderer value={value} className={className} />;
}

describe("MarkdownRenderer", () => {
  it("renders AppShell typography, nested lists and aligned tables under one root", () => {
    const { container } = render(
      <Document className="release-notes">
        {
          "## Updates\n\nReview **both** changes.\n\n- First\n  - Nested\n\n| Name | Count |\n| --- | ---: |\n| Ready | 4 |"
        }
      </Document>,
    );
    expect(container.firstElementChild?.getAttribute("data-slot")).toBe("markdown-renderer");
    expect(container.firstElementChild?.classList.contains("release-notes")).toBe(true);
    expect(
      screen.getByRole("heading", { level: 2, name: "Updates" }).getAttribute("data-slot"),
    ).toBe("text");
    expect(screen.getByText("both").tagName).toBe("STRONG");
    expect(container.querySelectorAll("[data-slot=markdown-content] ul")).toHaveLength(2);
    const table = screen.getByRole("table");
    expect(table.parentElement?.getAttribute("data-slot")).toBe("table-container");
    expect(within(table).getByRole("columnheader", { name: "Count" }).getAttribute("scope")).toBe(
      "col",
    );
    expect(within(table).getByRole("cell", { name: "4" }).style.textAlign).toBe("right");
  });

  it("uses the same unique IDs in the table of contents and the rendered headings", () => {
    render(
      <Document getHeadingSlug={(label) => `doc-${label}`}>
        {"## **使い方**\n\n### `使い方`\n\n## 使い方-1\n\n```md\n## Fenced\n```\n\n> ## Quoted"}
      </Document>,
    );
    const links = within(
      screen.getByRole("navigation", { name: "Table of Contents" }),
    ).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["使い方", "使い方", "使い方-1"]);
    expect(links.map((link) => decodeURIComponent(link.getAttribute("href")!.slice(1)))).toEqual([
      "doc-使い方",
      "doc-使い方-1",
      "doc-使い方-1-1",
    ]);
    for (const link of links) {
      const id = decodeURIComponent(link.getAttribute("href")!.slice(1));
      expect(document.getElementById(id)?.textContent).toBe(link.textContent);
    }
  });

  it("uses the translated title to label the table of contents", () => {
    render(
      <AppShellConfigContext.Provider
        value={{ configurations: buildConfigurations({ modules: [], locale: "ja-JP" }) }}
      >
        <Document>{"## 概要"}</Document>
      </AppShellConfigContext.Provider>,
    );
    const nav = within(screen.getByRole("navigation", { name: "目次" }));
    expect(nav.getByRole("heading", { name: "目次" })).toBeDefined();
    expect(nav.getByRole("link", { name: "概要" })).toBeDefined();
  });

  it("keeps a heading's anchor distinct from a footnote's anchor", () => {
    render(<Document>{"A note.[^section]\n\n## !!!\n\n[^section]: Explanation."}</Document>);
    expect(screen.getByRole("link", { name: "!!!" }).getAttribute("href")).toBe("#section-1");
    expect(screen.getByRole("heading", { name: "!!!" }).id).toBe("section-1");
    expect(screen.getByRole("link", { name: "section" }).getAttribute("href")).toBe("#section");
    expect(document.getElementById("section")?.textContent).toContain("Explanation.");
  });

  it("renders fenced code literally and does not make task items editable", () => {
    render(<Document>{"```tsx\n<h2>Literal</h2>\n```\n\n- [x] Done"}</Document>);
    expect(screen.getByText("<h2>Literal</h2>").matches("pre > code.language-tsx")).toBe(true);
    const task = screen.getByRole<HTMLInputElement>("checkbox");
    expect(task.checked).toBe(true);
    expect(task.disabled).toBe(true);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("passes only code text and safe language names to code replacements", () => {
    const codeBlock = vi.fn(({ code, lang }: { code: string; lang?: string }) => (
      <pre data-language={lang}>{code}</pre>
    ));
    render(
      <Document components={{ codeBlock }}>
        {
          '```ts data-note="yes" style="color:red"\nRegular code\n```\n\n```ts&#32;extra\nEncoded language\n```\n\n`inline`'
        }
      </Document>,
    );
    expect(codeBlock.mock.calls.map(([props]) => props)).toEqual([
      { code: "Regular code", lang: "ts" },
      { code: "Encoded language", lang: undefined },
    ]);
    expect(screen.getByText("inline").tagName).toBe("CODE");
  });

  it("uses a replacement only for the chosen tag, including inside directives", () => {
    render(
      <Document
        components={{
          h2: ({ children, ...props }) => (
            <h2 data-custom-heading="" {...props}>
              {children}
            </h2>
          ),
        }}
        directives={{
          details: ({ children }) => <section aria-label="Runbook">{children}</section>,
        }}
      >
        {
          "# Outside heading\n\n:::details\n\n## Steps\n\n1. **Run** the [task][run]\n\n:::\n\nOutside body.\n\n[run]: /tasks"
        }
      </Document>,
    );
    const runbook = within(screen.getByRole("region", { name: "Runbook" }));
    expect(runbook.getByRole("heading", { level: 2 }).getAttribute("id")).toBe("steps");
    expect(runbook.getByRole("heading", { level: 2 }).hasAttribute("data-custom-heading")).toBe(
      true,
    );
    expect(runbook.getByRole("list")).toBeDefined();
    expect(runbook.getByText("Run").tagName).toBe("STRONG");
    expect(runbook.getByRole("link", { name: "task" }).getAttribute("href")).toBe("/tasks");
    expect(
      within(screen.getByRole("navigation")).queryByRole("link", { name: "Steps" }),
    ).toBeNull();
    expect(runbook.queryByText("Outside body.")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 }).getAttribute("data-slot")).toBe("text");
  });

  it("uses a single leaf directive for distinct plain-text IDs", () => {
    const Example = vi.fn(({ text }: { text: string }) => <div data-example={text}>{text}</div>);
    render(
      <Document directives={{ docexamples: { mode: "text", component: Example } }}>
        {"::docexamples[basic-usage]\n::docexamples[ customization ]\n\n::docexamples[**literal**]"}
      </Document>,
    );
    expect(Example.mock.calls.map(([props]) => props.text)).toEqual([
      "basic-usage",
      "customization",
      "**literal**",
    ]);
  });

  it("keeps alerts separate and leaves unregistered or mismatched directives visible", () => {
    const inherited = vi.fn(() => null);
    const directives = Object.assign(Object.create({ constructor: inherited }), {
      warning: () => <strong>Custom warning</strong>,
    });
    render(
      <Document directives={directives}>
        {[
          "> [!WARNING]\n> Read this.",
          ":::warning\nA custom warning.\n:::",
          "::warning[wrong mode]",
          "::constructor[unknown]",
          ":::other\nStill visible.\n:::",
          "> [!APPSHELLDIRECTIVEA]\n> An ordinary quote.",
        ].join("\n\n")}
      </Document>,
    );
    expect(within(screen.getByRole("note")).getByText("Read this.")).toBeDefined();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("Custom warning")).toBeDefined();
    expect(screen.getByText("::warning[wrong mode]")).toBeDefined();
    expect(screen.getByText("::constructor[unknown]")).toBeDefined();
    expect(screen.getByText(/Still visible\./)).toBeDefined();
    expect(screen.getByText("An ordinary quote.").closest("blockquote")).not.toBeNull();
    expect(inherited).not.toHaveBeenCalled();
  });

  it("does not let an unregistered container define anchors or references", () => {
    render(
      <Document>
        {
          ":::unknown\n\n## Overview\n\n[hidden]: /unseen\n\n:::\n\n## Overview\n\n[reference][hidden]"
        }
      </Document>,
    );
    expect(screen.getByRole("heading", { name: "Overview" }).id).toBe("overview");
    expect(screen.getByText("[reference][hidden]")).toBeDefined();
    expect(screen.queryByRole("link", { name: "reference" })).toBeNull();
  });

  it("resumes recognizing directives after a list item's code fence", () => {
    const Example = vi.fn(({ text }: { text: string }) => <div>{text}</div>);
    render(
      <Document directives={{ example: { mode: "text", component: Example } }}>
        {"- ```md\n  ::example[in code]\n  ```\n\n::example[after list]"}
      </Document>,
    );
    expect(screen.getByText("::example[in code]").tagName).toBe("CODE");
    expect(Example.mock.calls.map(([props]) => props.text)).toEqual(["after list"]);
  });

  it("does not interpret fenced or incomplete directives", () => {
    const Example = vi.fn(() => <div />);
    render(
      <Document directives={{ example: { mode: "text", component: Example }, summary: Example }}>
        {
          "~~~md\n::example[in code]\n\n:::summary\nIn code too.\n:::\n~~~\n\n:::summary\nNo closing fence."
        }
      </Document>,
    );
    expect(screen.getByText(/::example\[in code\]/).tagName).toBe("CODE");
    expect(screen.getByText(/No closing fence\./)).toBeDefined();
    expect(Example).not.toHaveBeenCalled();
  });

  it("leaves raw HTML and JSX inert and never loads images", () => {
    const directive = vi.fn(() => <strong>Directive</strong>);
    const { container } = render(
      <Document directives={{ details: directive }}>
        {
          'Inline <em>raw</em>.\n\n<Details>Raw JSX</Details>\n\n<img src="https://example.test/raw.png">\n\n![Preview](https://example.test/preview.png)'
        }
      </Document>,
    );
    expect(container.querySelector("em, details, img")).toBeNull();
    expect(container.textContent).toContain("<em>raw</em>");
    expect(screen.getByText("Preview")).toBeDefined();
    expect(directive).not.toHaveBeenCalled();
  });

  it("passes only allowed links to custom rendering, including reference and auto links", () => {
    const link = vi.fn(({ href, children }: { href: string; children: ReactNode }) => (
      <a href={href}>{children}</a>
    ));
    render(
      <Document components={{ a: link }}>
        {
          "[Relative][r] [Fragment](#chapter) <https://example.test> [Email](mailto:hi@example.test) [Phone](tel:+123) [FTP](ftp://example.test) [Protocol relative](//example.test) [Encoded slashes](&#47;&#47;example.test) [**Unsafe**](javascript&#58;noop) [Data](data:text/plain,no)\n\n[r]: ../notes"
        }
      </Document>,
    );
    expect(link.mock.calls.map(([props]) => props.href)).toEqual([
      "../notes",
      "#chapter",
      "https://example.test",
      "mailto:hi@example.test",
    ]);
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.getByText("Unsafe").tagName).toBe("STRONG");
    expect(screen.getByText(/Protocol relative/)).toBeDefined();
  });
});
