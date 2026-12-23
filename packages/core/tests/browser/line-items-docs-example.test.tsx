import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SidebarLayout, defineModule } from "@tailor-platform/app-shell";
import { AppShell } from "@tailor-platform/app-shell/testing";
import { BasicUsage } from "../../../../docs-src/components/line-items.docs.examples";

afterEach(cleanup);

const input = (label: string, row = 1) =>
  screen.getByRole<HTMLInputElement>("textbox", { name: `${label}, Row ${row}` });
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
const waitForSave = (message: string) =>
  waitFor(
    () => expect(screen.getByRole("status", { name: "Save status" }).textContent).toBe(message),
    {
      timeout: 3000,
    },
  );

async function setup() {
  render(
    <AppShell
      memory
      initialEntries={["/lines"]}
      locale="en"
      modules={[
        defineModule({
          path: "lines",
          meta: { title: "Lines" },
          component: BasicUsage,
          resources: [],
        }),
      ]}
    >
      <SidebarLayout />
    </AppShell>,
  );
  await screen.findByRole("table", { name: "Order lines" });
  return userEvent.setup();
}

it("retains invalid input and saves a corrected draft from the docs example", async () => {
  const user = await setup();
  const draftQuantity = async (value: string) => {
    await user.click(input("Quantity"));
    await user.clear(input("Quantity"));
    await user.type(input("Quantity"), value);
  };
  await draftQuantity("0");
  await user.click(button("Save"));
  await waitForSave("Correct the invalid cells and retry.");
  expect(input("Quantity").value).toBe("0");
  expect(input("Quantity").getAttribute("aria-invalid")).toBe("true");

  await draftQuantity("5");
  await user.click(button("Save"));
  for (const control of ["Save", "Add line", "Discard changes", "Remove Notebook"]) {
    expect(button(control).disabled).toBe(true);
  }
  await waitForSave("Saved.");
  expect(button("Save").disabled).toBe(false);
  await draftQuantity("7");
  await user.click(button("Discard changes"));
  expect(input("Quantity").value).toBe("5");
});

it("uses the saved row order and membership when discarding changes in the docs example", async () => {
  const user = await setup();
  await user.click(button("Reorder line 1"));
  await user.keyboard("{ArrowDown}");
  await user.click(button("Add line"));
  await user.click(button("Save"));
  await waitForSave("Saved.");

  await user.click(button("Remove Pen"));
  await user.click(button("Discard changes"));
  expect(input("Item").value).toBe("Pen");
  expect(input("Item", 2).value).toBe("Notebook");
  expect(input("Item", 3).value).toBe("New item");
});
