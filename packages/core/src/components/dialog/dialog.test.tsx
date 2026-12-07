import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Dialog } from "./dialog";

afterEach(() => {
  cleanup();
});

const isPopup = (el: HTMLElement) => el.getAttribute("data-slot") === "dialog-content";
const getDialogPanel = () => document.querySelector('[data-slot="dialog-content"]') as HTMLElement;

describe("Dialog", () => {
  // ==========================================================================
  // Snapshots — verify full DOM structure for dialog variations
  // ==========================================================================

  describe("snapshots", () => {
    it("closed dialog (trigger only)", () => {
      const { container } = render(
        <Dialog.Root>
          <Dialog.Trigger>Open</Dialog.Trigger>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Title</Dialog.Title>
            </Dialog.Header>
          </Dialog.Content>
        </Dialog.Root>,
      );
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("open dialog with header", async () => {
      const { baseElement } = render(
        <Dialog.Root defaultOpen>
          <Dialog.Trigger>Open</Dialog.Trigger>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Dialog Title</Dialog.Title>
              <Dialog.Description>Dialog description text</Dialog.Description>
            </Dialog.Header>
          </Dialog.Content>
        </Dialog.Root>,
      );

      await waitFor(() => {
        expect(screen.getByText("Dialog Title")).toBeDefined();
      });
      expect(baseElement.innerHTML).toMatchSnapshot();
    });

    it("open dialog with header and footer", async () => {
      const { baseElement } = render(
        <Dialog.Root defaultOpen>
          <Dialog.Trigger>Open</Dialog.Trigger>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Confirm Action</Dialog.Title>
              <Dialog.Description>Are you sure?</Dialog.Description>
            </Dialog.Header>
            <Dialog.Footer>
              <button>Cancel</button>
              <button>Confirm</button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Root>,
      );

      await waitFor(() => {
        expect(screen.getByText("Confirm Action")).toBeDefined();
      });
      expect(baseElement.innerHTML).toMatchSnapshot();
    });
  });

  it("renders trigger", () => {
    render(
      <Dialog.Root>
        <Dialog.Trigger data-testid="trigger">Open</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Title</Dialog.Title>
          </Dialog.Header>
        </Dialog.Content>
      </Dialog.Root>,
    );

    expect(screen.getByTestId("trigger")).toBeDefined();
    expect(screen.getByText("Open")).toBeDefined();
  });

  it("opens dialog when trigger is clicked", async () => {
    const user = userEvent.setup();

    render(
      <Dialog.Root>
        <Dialog.Trigger data-testid="trigger">Open</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Dialog Title</Dialog.Title>
            <Dialog.Description>Dialog description</Dialog.Description>
          </Dialog.Header>
        </Dialog.Content>
      </Dialog.Root>,
    );

    expect(screen.queryByText("Dialog Title")).toBeNull();

    await user.click(screen.getByTestId("trigger"));

    await waitFor(() => {
      expect(screen.getByText("Dialog Title")).toBeDefined();
      expect(screen.getByText("Dialog description")).toBeDefined();
    });
  });

  it("closes dialog when close button is clicked", async () => {
    const user = userEvent.setup();

    render(
      <Dialog.Root>
        <Dialog.Trigger data-testid="trigger">Open</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Dialog Title</Dialog.Title>
          </Dialog.Header>
        </Dialog.Content>
      </Dialog.Root>,
    );

    await user.click(screen.getByTestId("trigger"));

    await waitFor(() => {
      expect(screen.getByText("Dialog Title")).toBeDefined();
    });

    // Click the close button (has sr-only text "Close")
    const closeButton = screen.getByText("Close").closest("button");
    expect(closeButton).toBeDefined();
    // 16px icon + 4px padding on each side = the 24px WCAG target size.
    expect(closeButton!.className).toContain("astw:p-1");
    await user.click(closeButton!);

    await waitFor(() => {
      expect(screen.queryByText("Dialog Title")).toBeNull();
    });
  });

  it("calls onOpenChange when dialog state changes", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <Dialog.Root onOpenChange={onOpenChange}>
        <Dialog.Trigger data-testid="trigger">Open</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Dialog Title</Dialog.Title>
          </Dialog.Header>
        </Dialog.Content>
      </Dialog.Root>,
    );

    await user.click(screen.getByTestId("trigger"));

    await waitFor(() => {
      // Base UI calls onOpenChange with (open, eventDetails)
      expect(onOpenChange).toHaveBeenCalled();
      expect(onOpenChange.mock.calls[0][0]).toBe(true);
    });
  });

  it("supports controlled open state", async () => {
    const onOpenChange = vi.fn();

    const { rerender } = render(
      <Dialog.Root open={false} onOpenChange={onOpenChange}>
        <Dialog.Trigger data-testid="trigger">Open</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Dialog Title</Dialog.Title>
          </Dialog.Header>
        </Dialog.Content>
      </Dialog.Root>,
    );

    expect(screen.queryByText("Dialog Title")).toBeNull();

    rerender(
      <Dialog.Root open={true} onOpenChange={onOpenChange}>
        <Dialog.Trigger data-testid="trigger">Open</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Dialog Title</Dialog.Title>
          </Dialog.Header>
        </Dialog.Content>
      </Dialog.Root>,
    );

    await waitFor(() => {
      expect(screen.getByText("Dialog Title")).toBeDefined();
    });
  });

  it("right-aligns footer buttons at their own width at every size", () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Footer</Dialog.Title>
          <Dialog.Footer>
            <button>Save</button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>,
    );
    const footer = screen.getByText("Save").parentElement!;
    expect(footer.className).toContain("astw:justify-end");
    expect(footer.className).not.toContain("flex-col");
  });

  it("renders DialogFooter", async () => {
    const user = userEvent.setup();

    render(
      <Dialog.Root>
        <Dialog.Trigger data-testid="trigger">Open</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Dialog Title</Dialog.Title>
          </Dialog.Header>
          <Dialog.Footer>
            <button>Submit</button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>,
    );

    await user.click(screen.getByTestId("trigger"));

    await waitFor(() => {
      expect(screen.getByText("Submit")).toBeDefined();
    });
  });

  it("sizes the panel with the size prop, defaulting to md", () => {
    const { rerender } = render(
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Sized</Dialog.Title>
        </Dialog.Content>
      </Dialog.Root>,
    );
    expect(getDialogPanel().className).toContain("astw:sm:max-w-[min(32rem,calc(100%-2rem))]");

    rerender(
      <Dialog.Root defaultOpen>
        <Dialog.Content size="xl">
          <Dialog.Title>Sized</Dialog.Title>
        </Dialog.Content>
      </Dialog.Root>,
    );
    expect(getDialogPanel().className).toContain("astw:sm:max-w-[min(60rem,calc(100%-2rem))]");
    expect(getDialogPanel().className).not.toContain("32rem");
  });

  // lg and xl are wider than the sm breakpoint; a bare `sm:max-w-[45rem]`
  // would replace the base margin and touch the screen edges up to 45rem.
  it.each(["sm", "md", "lg", "xl"] as const)(
    "keeps the 1rem side margin at every width for size %s",
    (size) => {
      render(
        <Dialog.Root defaultOpen>
          <Dialog.Content size={size}>
            <Dialog.Title>Sized</Dialog.Title>
          </Dialog.Content>
        </Dialog.Root>,
      );
      const smMaxWidth = getDialogPanel()
        .className.split(/\s+/)
        .filter((c) => c.startsWith("astw:sm:max-w-"));
      expect(smMaxWidth).toHaveLength(1);
      expect(smMaxWidth[0]).toMatch(/^astw:sm:max-w-\[min\(\d+rem,calc\(100%-2rem\)\)\]$/);
    },
  );

  it("only lets Dialog.Body shrink, so other children keep their height", () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Long</Dialog.Title>
          <Dialog.Body>Body content</Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>,
    );
    expect(getDialogPanel().className).toContain(
      "astw:[&>*:not([data-slot=dialog-body])]:shrink-0",
    );
    const body = screen.getByText("Body content");
    expect(body.className).toContain("astw:flex-1");
    expect(body.className).toContain("astw:min-h-0");
  });

  it("caps the panel at the viewport height and scrolls Dialog.Body", () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Long</Dialog.Title>
          <Dialog.Body>Body content</Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>,
    );
    const panel = document.querySelector('[data-slot="dialog-content"]') as HTMLElement;
    expect(panel.className).toContain("astw:max-h-[calc(100dvh-2rem)]");
    const body = screen.getByText("Body content");
    expect(body!.getAttribute("data-slot")).toBe("dialog-body");
    expect(body.className).toContain("astw:overflow-y-auto");
  });

  it("closes dialog when pressing Escape", async () => {
    const user = userEvent.setup();

    render(
      <Dialog.Root>
        <Dialog.Trigger data-testid="trigger">Open</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Dialog Title</Dialog.Title>
          </Dialog.Header>
        </Dialog.Content>
      </Dialog.Root>,
    );

    await user.click(screen.getByTestId("trigger"));

    await waitFor(() => {
      expect(screen.getByText("Dialog Title")).toBeDefined();
    });

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByText("Dialog Title")).toBeNull();
    });
  });
  // jsdom has no layout, so these check the classes that keep a tall dialog
  // inside the viewport, and that a consumer className still replaces them.
  describe("height", () => {
    it("caps the height to the viewport and scrolls the content", async () => {
      render(
        <Dialog.Root defaultOpen>
          <Dialog.Content>
            <Dialog.Title>Tall</Dialog.Title>
          </Dialog.Content>
        </Dialog.Root>,
      );

      const content = await screen.findByRole("dialog");
      expect(content.className).toContain("astw:max-h-[calc(100dvh-2rem)]");
      expect(content.className).toContain("astw:overflow-y-auto");
    });

    it("lets className replace the max height and overflow", async () => {
      render(
        <Dialog.Root defaultOpen>
          <Dialog.Content className="astw:max-h-[85vh] astw:overflow-hidden">
            <Dialog.Title>Custom</Dialog.Title>
          </Dialog.Content>
        </Dialog.Root>,
      );

      const content = await screen.findByRole("dialog");
      expect(content.className).toContain("astw:max-h-[85vh]");
      expect(content.className).toContain("astw:overflow-hidden");
      expect(content.className).not.toContain("astw:max-h-[calc(100dvh-2rem)]");
      expect(content.className).not.toContain("astw:overflow-y-auto");
    });

    it("scrolls Dialog.Body while the header and footer stay pinned", async () => {
      render(
        <Dialog.Root defaultOpen>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Pinned</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>Long content</Dialog.Body>
            <Dialog.Footer>Actions</Dialog.Footer>
          </Dialog.Content>
        </Dialog.Root>,
      );

      const content = await screen.findByRole("dialog");
      expect(content.className).toContain("astw:flex-col");
      // Every child but the body keeps its height; the body shrinks and scrolls.
      expect(content.className).toContain("astw:[&>*:not([data-slot=dialog-body])]:shrink-0");
      const body = screen.getByText("Long content");
      expect(body.dataset.slot).toBe("dialog-body");
      expect(body.className).toContain("astw:min-h-0");
      expect(body.className).toContain("astw:overflow-y-auto");
    });
  });
  // jsdom has no layout, so overflow is simulated by stubbing the popup's
  // scrollHeight and clientHeight, and the first control's position by
  // stubbing its rect: `firstControlTop` is relative to the popup's box.
  describe("initial focus", () => {
    const stubOverflow = (firstControlTop: number) => {
      vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(
        function (this: HTMLElement) {
          return isPopup(this) ? 1000 : 0;
        },
      );
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
        function (this: HTMLElement) {
          return isPopup(this) ? 500 : 0;
        },
      );
      vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(
        () => [{}] as unknown as DOMRectList,
      );
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
        function (this: HTMLElement) {
          const top = isPopup(this) ? 0 : firstControlTop;
          const height = isPopup(this) ? 500 : 40;
          return { top, bottom: top + height } as DOMRect;
        },
      );
    };

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("focuses the first control when the content fits", async () => {
      render(
        <Dialog.Root defaultOpen>
          <Dialog.Content>
            <Dialog.Title>Fits</Dialog.Title>
            <button>First</button>
          </Dialog.Content>
        </Dialog.Root>,
      );

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByText("First"));
      });
    });

    it("focuses the first control when the content overflows but the control is in view", async () => {
      stubOverflow(100);
      render(
        <Dialog.Root defaultOpen>
          <Dialog.Content>
            <Dialog.Title>Tall form</Dialog.Title>
            <input aria-label="Name" />
          </Dialog.Content>
        </Dialog.Root>,
      );

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByLabelText("Name"));
      });
    });

    it("focuses the dialog itself when the first control is below the fold, so it opens at the top", async () => {
      stubOverflow(900);
      render(
        <Dialog.Root defaultOpen>
          <Dialog.Content>
            <Dialog.Title>Tall</Dialog.Title>
            <button>First</button>
          </Dialog.Content>
        </Dialog.Root>,
      );

      const content = await screen.findByRole("dialog");
      await waitFor(() => {
        expect(document.activeElement).toBe(content);
      });
    });

    it("lets initialFocus override the default", async () => {
      stubOverflow(900);
      function Example() {
        const ref = React.useRef<HTMLButtonElement>(null);
        return (
          <Dialog.Root defaultOpen>
            <Dialog.Content initialFocus={ref}>
              <Dialog.Title>Tall</Dialog.Title>
              <button>First</button>
              <button ref={ref}>Second</button>
            </Dialog.Content>
          </Dialog.Root>
        );
      }
      render(<Example />);

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByText("Second"));
      });
    });
  });
});
