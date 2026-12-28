import { render, screen, within } from "@testing-library/react";
import { MarkdownRenderer, useMarkdownRenderer } from "@tailor-platform/app-shell";
import { expect, it } from "vitest";

function Document({ source, width }: { source: string; width: number }) {
  const value = useMarkdownRenderer({ source });
  return (
    <div style={{ width }}>
      <MarkdownRenderer value={value} />
    </div>
  );
}

it.each([360, 880])("places the table of contents in the default layout at %ipx", (width) => {
  const { container } = render(<Document source={"## Overview\n\nContent."} width={width} />);
  const nav = screen.getByRole("navigation").getBoundingClientRect();
  const content = container.querySelector("[data-slot=markdown-content]")!.getBoundingClientRect();
  if (width < 768) {
    expect(nav.bottom).toBeLessThan(content.top);
  } else {
    expect(nav.left).toBeGreaterThan(content.right);
    expect(getComputedStyle(screen.getByRole("navigation")).position).toBe("sticky");
  }
});

it("indents heading links and wraps long labels in the table of contents", () => {
  render(
    <Document
      source={`## Overview\n\n### ${"Long heading ".repeat(8)}\n\n#### Detail`}
      width={360}
    />,
  );
  const nav = within(screen.getByRole("navigation", { name: "Table of Contents" }));
  const [overview, nested, detail] = nav.getAllByRole("link");
  expect(
    [overview, nested, detail].map((link) => getComputedStyle(link).paddingInlineStart),
  ).toEqual(["8px", "20px", "32px"]);
  expect(nested.getBoundingClientRect().height).toBeGreaterThan(
    overview.getBoundingClientRect().height,
  );
});

it("scrolls wide tables and code locally, including inside callouts", () => {
  const wide = "longvalue".repeat(24);
  const source = [
    "| Name |",
    "| --- |",
    `| ${wide} |`,
    "",
    "> [!NOTE]",
    "> ```text",
    `> ${wide}`,
    "> ```",
  ].join("\n");
  const { container } = render(<Document source={source} width={220} />);

  const parent = container.firstElementChild as HTMLElement;
  const tableScroll = screen.getByRole("table").parentElement!;
  const codeScroll = screen.getByRole("note").querySelector("pre")!;
  for (const scroller of [tableScroll, codeScroll]) {
    expect(getComputedStyle(scroller).overflowX).toBe("auto");
    expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
    expect(scroller.clientWidth).toBeLessThanOrEqual(parent.clientWidth);
  }
  expect(parent.scrollWidth).toEqual(parent.clientWidth);
});
