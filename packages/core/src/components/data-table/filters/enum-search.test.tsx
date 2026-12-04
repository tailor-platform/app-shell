import { afterEach, describe, it, expect } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Column } from "../types";
import { TestFilters, type TestRow, makeControl, openValueEditor, wrapper } from "./test-utils";
import { ENUM_SEARCH_THRESHOLD } from "./inputs";

afterEach(() => {
  cleanup();
});

const COLORS = ["Red", "Green", "Blue", "Yellow", "Purple", "Orange", "Black", "White", "Gray"];

function colorColumn(count: number): Column<TestRow> {
  return {
    id: "color",
    label: "Color",
    render: (r) => String(r.color ?? ""),
    filter: {
      type: "enum",
      field: "color",
      options: COLORS.slice(0, count).map((label) => ({ value: label.toLowerCase(), label })),
    },
  };
}

function enumList() {
  return document.querySelector('[data-slot="data-table-filter-enum"]') as HTMLElement;
}

function visibleOptionLabels() {
  return Array.from(enumList().querySelectorAll("label")).map((el) => el.textContent);
}

describe("EnumOptionList search", () => {
  it("uses a threshold of 8 options", () => {
    expect(ENUM_SEARCH_THRESHOLD).toBe(8);
  });

  it("does not show a search box below the threshold", async () => {
    const user = userEvent.setup();
    const control = makeControl({
      filters: [{ field: "color", operator: "in", value: ["red"] }],
    });
    render(<TestFilters control={control} columns={[colorColumn(ENUM_SEARCH_THRESHOLD - 1)]} />, {
      wrapper,
    });

    await openValueEditor(user);
    await screen.findByText("Green");

    expect(screen.queryByRole("searchbox", { name: "Search options" })).toBeNull();
    expect(visibleOptionLabels()).toHaveLength(ENUM_SEARCH_THRESHOLD - 1);
  });

  it("shows a search box at the threshold and narrows options case-insensitively", async () => {
    const user = userEvent.setup();
    const control = makeControl({
      filters: [{ field: "color", operator: "in", value: ["red"] }],
    });
    render(<TestFilters control={control} columns={[colorColumn(ENUM_SEARCH_THRESHOLD)]} />, {
      wrapper,
    });

    await openValueEditor(user);
    const search = await screen.findByRole("searchbox", { name: "Search options" });
    expect(search.getAttribute("placeholder")).toBe("Search options");

    fireEvent.change(search, { target: { value: "GR" } });
    expect(visibleOptionLabels()).toEqual(["Green"]);

    fireEvent.change(search, { target: { value: "e" } });
    expect(visibleOptionLabels()).toEqual([
      "Red",
      "Green",
      "Blue",
      "Yellow",
      "Purple",
      "Orange",
      "White",
    ]);
  });

  it("shows the no-results state when nothing matches", async () => {
    const user = userEvent.setup();
    const control = makeControl({
      filters: [{ field: "color", operator: "in", value: ["red"] }],
    });
    render(<TestFilters control={control} columns={[colorColumn(9)]} />, { wrapper });

    await openValueEditor(user);
    const search = await screen.findByRole("searchbox", { name: "Search options" });
    fireEvent.change(search, { target: { value: "zzz" } });

    expect(visibleOptionLabels()).toEqual([]);
    expect(within(enumList()).getByText("No results")).toBeDefined();
  });

  it("chip editor: toggling while filtered keeps selections hidden by the query", async () => {
    const user = userEvent.setup();
    const control = makeControl({
      filters: [{ field: "color", operator: "in", value: ["red"] }],
    });
    render(<TestFilters control={control} columns={[colorColumn(9)]} />, { wrapper });

    await openValueEditor(user);
    const search = await screen.findByRole("searchbox", { name: "Search options" });
    fireEvent.change(search, { target: { value: "blu" } });
    expect(visibleOptionLabels()).toEqual(["Blue"]);

    await user.click(within(enumList()).getByText("Blue"));

    // "red" is hidden by the query but must stay selected.
    expect(control.addFilter).toHaveBeenCalledWith("color", "in", ["red", "blue"]);
  });

  it("add panel: selections survive query changes and are applied together", async () => {
    const user = userEvent.setup();
    const control = makeControl({ filters: [] });
    render(<TestFilters control={control} columns={[colorColumn(9)]} />, { wrapper });

    await user.click(screen.getByRole("button", { name: /Add filter/ }));
    await user.click(await screen.findByRole("button", { name: /^Color$/ }));

    const search = await screen.findByRole("searchbox", { name: "Search options" });
    fireEvent.change(search, { target: { value: "red" } });
    await user.click(within(enumList()).getByText("Red"));

    fireEvent.change(search, { target: { value: "gray" } });
    expect(visibleOptionLabels()).toEqual(["Gray"]);
    await user.click(within(enumList()).getByText("Gray"));

    fireEvent.change(search, { target: { value: "" } });
    const red = within(enumList()).getByText("Red").closest("label")!;
    expect(within(red).getByRole("checkbox").getAttribute("aria-checked")).toBe("true");

    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(control.addFilter).toHaveBeenCalledWith("color", "in", ["red", "gray"]);
  });
});
