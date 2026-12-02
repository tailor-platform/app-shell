import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ActionPanel } from "@tailor-platform/app-shell";
import { expect, it, vi } from "vitest";

it("opens a scrollable confirmation at the title without scrolling to the footer", async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  render(
    <ActionPanel
      title="Actions"
      actions={[
        {
          key: "delete",
          label: "Delete order",
          icon: null,
          variant: "destructive",
          confirmation: {
            title: "Delete this order?",
            description: (
              <span style={{ display: "block", height: "120vh" }}>This cannot be undone.</span>
            ),
          },
          onClick,
        },
      ]}
    />,
  );

  await user.click(screen.getByRole("button", { name: "Delete order" }));
  const dialog = await screen.findByRole("dialog", { name: "Delete this order?" });
  const title = within(dialog).getByRole("heading", { name: "Delete this order?" });
  const cancel = within(dialog).getByRole("button", { name: "Cancel" });

  await waitFor(() => expect(document.activeElement).toBe(title));
  expect(dialog.scrollTop).toBe(0);
  expect(cancel.getBoundingClientRect().top).toBeGreaterThan(dialog.getBoundingClientRect().bottom);
  expect(onClick).not.toHaveBeenCalled();
});
