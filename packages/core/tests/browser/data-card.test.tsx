import { render, screen } from "@testing-library/react";
import { DataCard, useDataCard } from "@tailor-platform/app-shell";
import { describe, expect, it } from "vitest";

const RECORD = { a: "A", b: "B", c: "C", d: "D", wide: "Wide", notes: "Notes" };
const FIELDS = [
  { key: "a" as const, label: "Field A" },
  { key: "b" as const, label: "Field B" },
  { key: "c" as const, label: "Field C" },
  { key: "d" as const, label: "Field D" },
];

type MaxColumns = 1 | 2 | 3 | 4;

function TestCard({ maxColumns }: { maxColumns?: MaxColumns }) {
  const card = useDataCard({
    defaultData: RECORD,
    fields: [
      ...FIELDS,
      { type: "divider" },
      { key: "wide", label: "Wide field", colSpan: 3 },
      { key: "notes", label: "Notes field", colSpan: "full" },
    ],
  });
  return <DataCard value={card} title="Data" maxColumns={maxColumns} />;
}

const gridAround = (label: string) => {
  let element = screen.getByText(label).parentElement;
  while (element && getComputedStyle(element).display !== "grid") element = element.parentElement;
  if (!element) throw new Error(`No grid around "${label}"`);
  return element;
};
const columnsOf = (grid: Element) => getComputedStyle(grid).gridTemplateColumns.split(" ").length;

describe("DataCard columns", () => {
  it.each([
    [380, 4, 1],
    [500, 4, 2],
    [750, 4, 3],
    [960, 4, 4],
    [960, 2, 2],
    [960, 1, 1],
  ] as const)("keeps spans inside the columns shown (%ipx, max %i)", (width, max, columns) => {
    render(
      <div style={{ width }}>
        <TestCard maxColumns={max} />
      </div>,
    );
    const grid = gridAround("Wide field");
    expect(columnsOf(grid)).toBe(columns);

    const gap = 24;
    const track = (grid.clientWidth - gap * (columns - 1)) / columns;
    const span = Math.min(3, columns);
    const [wide, notes] = Array.from(grid.children, (cell) => cell.getBoundingClientRect().width);
    expect(wide).toBeCloseTo(track * span + gap * (span - 1), 0);
    expect(notes).toBeCloseTo(grid.clientWidth, 0);
  });
});
