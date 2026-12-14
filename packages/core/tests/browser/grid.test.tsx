import { render, screen } from "@testing-library/react";
import { Grid } from "@tailor-platform/app-shell";
import { describe, expect, it } from "vitest";

// Container queries need real layout: how many columns a `columns={{ max }}`
// grid shows depends on the width it is given.

// `data-testid` lands on the wrapper; the tracks are on the grid inside it.
const gridIn = (wrapper: HTMLElement) =>
  wrapper.querySelector<HTMLElement>(":scope > [data-slot=grid]")!;

const trackCount = (wrapper: HTMLElement) =>
  getComputedStyle(gridIn(wrapper)).gridTemplateColumns.split(" ").filter(Boolean).length;

function Cells({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>Cell {i + 1}</div>
      ))}
    </>
  );
}

describe("Grid columns={{ max }}", () => {
  it("follows a width set on the Grid, not the parent's width", () => {
    render(
      <div style={{ width: 1000 }}>
        <Grid columns={{ max: 4 }} style={{ width: 300 }} data-testid="grid">
          <Cells count={4} />
        </Grid>
      </div>,
    );
    // 300px is under the 400px step, so one column even in a 1000px parent.
    expect(trackCount(screen.getByTestId("grid"))).toBe(1);
  });

  it("shows up to max columns when there is room", () => {
    render(
      <div style={{ width: 1000 }}>
        <Grid columns={{ max: 4 }} data-testid="grid">
          <Cells count={4} />
        </Grid>
      </div>,
    );
    expect(trackCount(screen.getByTestId("grid"))).toBe(4);
  });

  it("clamps a span wider than the columns shown, including spans above 4", () => {
    render(
      <div style={{ width: 500 }}>
        <Grid columns={{ max: 2 }} data-testid="grid">
          <Grid.Item colSpan={5} data-testid="wide">
            Wide
          </Grid.Item>
          <div>Next</div>
        </Grid>
      </div>,
    );
    const grid = screen.getByTestId("grid");
    // No implicit columns: still two tracks, and the item spans both.
    expect(trackCount(grid)).toBe(2);
    expect(Math.round(screen.getByTestId("wide").getBoundingClientRect().width)).toBe(
      Math.round(grid.getBoundingClientRect().width),
    );
  });

  it("hides the whole grid when hidden is set, leaving no space", () => {
    render(
      <div data-testid="parent" style={{ width: 600 }}>
        <Grid columns={{ max: 2 }} hidden>
          <Cells count={2} />
        </Grid>
      </div>,
    );
    expect(screen.getByTestId("parent").getBoundingClientRect().height).toBe(0);
  });

  it("keeps explicit colStart placement", () => {
    render(
      <div style={{ width: 700 }}>
        <Grid columns={{ max: 3 }} gap={0} data-testid="grid">
          <Grid.Item colStart={2} colSpan={2} data-testid="placed">
            Placed
          </Grid.Item>
        </Grid>
      </div>,
    );
    const grid = screen.getByTestId("grid").getBoundingClientRect();
    const placed = screen.getByTestId("placed").getBoundingClientRect();
    // Columns 2 and 3 of three: starts a third of the way in and runs to the end.
    expect(Math.round(placed.left - grid.left)).toBe(Math.round(grid.width / 3));
    expect(Math.round(placed.right)).toBe(Math.round(grid.right));
  });
});
