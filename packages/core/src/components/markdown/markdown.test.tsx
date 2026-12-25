import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { Markdown } from ".";

// The component deliberately does not require a router or AppShell provider.
afterEach(cleanup);

describe("Markdown", () => {
  it("renders AppShell typography, nested lists and aligned tables under one root", () => {
    const { container } = render(
      <Markdown className="release-notes">
        {
          "## Updates\n\nReview **both** changes.\n\n- First\n  - Nested\n\n| Name | Count |\n| --- | ---: |\n| Ready | 4 |"
        }
      </Markdown>,
    );
    expect(container.firstElementChild?.getAttribute("data-slot")).toBe("markdown");
    expect(container.firstElementChild?.classList.contains("release-notes")).toBe(true);
    expect(screen.getByRole("heading", { level: 2 }).getAttribute("data-slot")).toBe("text");
    expect(screen.getByText("both").tagName).toBe("STRONG");
    expect(screen.getAllByRole("list")).toHaveLength(2);
    const table = screen.getByRole("table");
    expect(table.parentElement?.getAttribute("data-slot")).toBe("table-container");
    expect(within(table).getByRole("columnheader", { name: "Count" }).getAttribute("scope")).toBe(
      "col",
    );
    expect(within(table).getByRole("cell", { name: "4" }).style.textAlign).toBe("right");
  });

  it("renders fenced code literally and does not make task items editable", () => {
    render(<Markdown>{"```tsx\n<h2>Literal</h2>\n```\n\n- [x] Done"}</Markdown>);
    const code = screen.getByText("<h2>Literal</h2>");
    expect(code.matches("pre > code.language-tsx")).toBe(true);
    const task = screen.getByRole<HTMLInputElement>("checkbox");
    expect(task.checked).toBe(true);
    expect(task.disabled).toBe(true);
  });

  it("passes only code text and a plain language identifier to code replacements", () => {
    render(
      <Markdown
        components={{
          pre: (props) => <pre data-custom-pre="" {...props} />,
          code: (props) => <code {...props} />,
        }}
      >
        {
          '```ts data-note="yes" style="color:red"\nRegular code\n```\n\n```ts&#32;extra\nEncoded language\n```'
        }
      </Markdown>,
    );
    const code = screen.getByText("Regular code");
    expect(code.matches("pre[data-custom-pre] > code.language-ts")).toBe(true);
    expect(code.getAttributeNames()).toEqual(["class"]);
    expect(screen.getByText("Encoded language").className).toBe("");
  });

  it("uses a replacement only for the chosen tag, including inside directives", () => {
    render(
      <Markdown
        components={{ h2: ({ children }) => <h2 data-custom-heading="">{children}</h2> }}
        directives={{
          details: ({ children }) => <section aria-label="Runbook">{children}</section>,
        }}
      >
        {"# Outside heading\n\n> [!DETAILS]\n> ## Steps\n>\n> 1. **Run** the task\n\nOutside body."}
      </Markdown>,
    );
    const runbook = within(screen.getByRole("region", { name: "Runbook" }));
    expect(runbook.getByRole("heading", { level: 2 }).hasAttribute("data-custom-heading")).toBe(
      true,
    );
    expect(runbook.getByRole("list")).toBeDefined();
    expect(runbook.getByText("Run").tagName).toBe("STRONG");
    expect(runbook.queryByText("Outside body.")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 }).getAttribute("data-slot")).toBe("text");
  });

  it("renders known alerts without a live region, supports overrides, and keeps unknown blocks", () => {
    const inherited = vi.fn(() => null);
    const directives = Object.assign(Object.create({ constructor: inherited }), {
      warning: () => <strong>Custom warning</strong>,
    });
    const { container } = render(
      <Markdown directives={directives}>
        {
          "> [!NOTE]\n> Read this.\n\n> [!WARNING]\n> Replaced.\n\n> [!CONSTRUCTOR]\n> Still visible."
        }
      </Markdown>,
    );
    expect(within(screen.getByRole("note")).getByText("Read this.")).toBeDefined();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("Custom warning")).toBeDefined();
    expect(container.querySelector("blockquote")?.textContent).toContain("CONSTRUCTOR");
    expect(container.querySelector("blockquote")?.textContent).toContain("Still visible.");
    expect(inherited).not.toHaveBeenCalled();
  });

  it("leaves raw HTML and JSX inert and never loads images", () => {
    const directive = vi.fn(() => <strong>Directive</strong>);
    const { container } = render(
      <Markdown directives={{ details: directive }}>
        {
          'Inline <em>raw</em>.\n\n<Details>Raw JSX</Details>\n\n<img src="https://example.test/raw.png">\n\n![Preview](https://example.test/preview.png)'
        }
      </Markdown>,
    );
    expect(container.querySelector("em, details, img")).toBeNull();
    expect(container.textContent).toContain("<em>raw</em>");
    expect(screen.getByText("Preview")).toBeDefined();
    expect(directive).not.toHaveBeenCalled();
  });

  it("leaves unsafe link labels as content with the parser's default sanitizer", () => {
    render(<Markdown>{"[**Unsafe**](javascript&#58;noop) [Data](data:text/plain,no)"}</Markdown>);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Unsafe").tagName).toBe("STRONG");
  });

  it("only links to destinations allowed by AppShell", () => {
    render(
      <Markdown>
        {
          "[Relative](../notes) [Fragment](#chapter) [Secure](https://example.test) [Email](mailto:hi@example.test) [Phone](tel:+123) [FTP](ftp://example.test) [Protocol relative](//example.test) [Encoded slashes](&#47;&#47;example.test)"
        }
      </Markdown>,
    );
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "../notes",
      "#chapter",
      "https://example.test",
      "mailto:hi@example.test",
    ]);
    expect(screen.getByText(/Protocol relative/)).toBeDefined();
  });
});
