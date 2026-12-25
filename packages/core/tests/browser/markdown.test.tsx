import { render, screen } from "@testing-library/react";
import { Markdown } from "@tailor-platform/app-shell";
import { expect, it } from "vitest";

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
  const { container } = render(
    <div style={{ width: 220 }}>
      <Markdown>{source}</Markdown>
    </div>,
  );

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
