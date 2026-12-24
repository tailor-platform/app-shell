import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createAppShellWrapper } from "../../../tests/test-utils";
import {
  NotificationMenu,
  type NotificationInbox,
  type NotificationMenuItem,
  type NotificationMenuProps,
} from ".";

const items: NotificationMenuItem[] = [
  {
    id: "1",
    title: "PO-1042 needs approval",
    body: "Requested by Avery",
    arrivedAt: "2025-03-20T10:00:00Z",
    severity: "warning",
    href: "/orders/1042",
  },
  { id: "2", title: "Maintenance finished", arrivedAt: "2025-03-19T10:00:00Z" },
  {
    id: "3",
    title: "Weekly report",
    arrivedAt: "2025-03-18T10:00:00Z",
    readAt: "2025-03-18T11:00:00Z",
    href: "https://reports.example.com/1",
  },
];

function Location() {
  return <output data-testid="location">{useLocation().pathname}</output>;
}

type SetupOptions = Partial<NotificationInbox> & Omit<NotificationMenuProps, "inbox">;

function setup(options: SetupOptions = {}, locale = "en") {
  const onMarkRead = vi.fn<NotificationInbox["onMarkRead"]>(async () => {});
  const Wrapper = createAppShellWrapper(locale, "UTC");
  const ui = (next: SetupOptions = {}) => {
    const { viewAllHref, onOpenChange, ...inbox } = { ...options, ...next };
    return (
      <Wrapper>
        <MemoryRouter>
          <NotificationMenu
            inbox={{ items, unreadCount: 2, onMarkRead, ...inbox }}
            viewAllHref={viewAllHref}
            onOpenChange={onOpenChange}
          />
          <Location />
        </MemoryRouter>
      </Wrapper>
    );
  };
  const view = render(ui());
  return {
    onMarkRead,
    user: userEvent.setup(),
    rerender: (next: SetupOptions) => view.rerender(ui(next)),
  };
}

const bell = () => screen.getByRole("button", { name: /^(Notifications|通知)/ });

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("NotificationMenu", () => {
  it("matches the open panel snapshot", async () => {
    const { user } = setup({ onMarkAllRead: async () => {}, viewAllHref: "/notifications" });
    await user.click(bell());
    expect((await screen.findByRole("dialog")).innerHTML).toMatchSnapshot();
  });

  describe("bell", () => {
    it("shows the unread count and names it", () => {
      setup();
      expect(bell().getAttribute("aria-label")).toBe("Notifications, 2 unread");
      expect(bell().textContent).toBe("2");
    });

    it("caps the badge at 99+ but keeps the real count in the name", () => {
      setup({ unreadCount: 100 });
      expect(bell().textContent).toBe("99+");
      expect(bell().getAttribute("aria-label")).toBe("Notifications, 100 unread");
    });

    it("shows no badge when nothing is unread", () => {
      setup({ unreadCount: 0 });
      expect(bell().textContent).toBe("");
      expect(bell().getAttribute("aria-label")).toBe("Notifications");
    });

    it("shows updated unread counts while the panel is closed", () => {
      const { rerender } = setup();
      rerender({ unreadCount: 3 });
      expect(bell().getAttribute("aria-label")).toBe("Notifications, 3 unread");
    });

    it("uses the AppShell locale", () => {
      setup({}, "ja");
      expect(bell().getAttribute("aria-label")).toBe("通知、未読2件");
    });
  });

  describe("choosing a notification", () => {
    it("navigates and closes without waiting for the write", async () => {
      const onMarkRead = vi.fn(() => new Promise<void>(() => {}));
      const { user } = setup({ onMarkRead });
      await user.click(bell());
      await user.click(await screen.findByRole("link", { name: /PO-1042/ }));

      expect(screen.getByTestId("location").textContent).toBe("/orders/1042");
      expect(onMarkRead).toHaveBeenCalledExactlyOnceWith("1");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("marks nothing read just by opening", async () => {
      const { user, onMarkRead } = setup();
      await user.click(bell());
      await screen.findByRole("dialog");
      expect(onMarkRead).not.toHaveBeenCalled();
    });

    it("does not mark a read notification again, and opens https links in a new tab", async () => {
      const { user, onMarkRead } = setup();
      await user.click(bell());
      const link = await screen.findByRole("link", { name: /Weekly report/ });
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
      // Keep the test DOM from fetching the page.
      document.addEventListener("click", (event) => event.preventDefault(), { once: true });
      await user.click(link);
      expect(onMarkRead).not.toHaveBeenCalled();
    });

    it("stays open and keeps the page for a modified click", async () => {
      const { user, onMarkRead } = setup();
      await user.click(bell());
      fireEvent.click(await screen.findByRole("link", { name: /PO-1042/ }), { metaKey: true });
      expect(onMarkRead).toHaveBeenCalledWith("1");
      expect(screen.getByRole("dialog")).toBeDefined();
      expect(screen.getByTestId("location").textContent).toBe("/");
    });

    it("marks a notification without a link read and stays open", async () => {
      const { user, onMarkRead } = setup();
      await user.click(bell());
      await user.click(await screen.findByRole("button", { name: /Maintenance finished/ }));
      expect(onMarkRead).toHaveBeenCalledExactlyOnceWith("2");
      expect(screen.getByRole("dialog")).toBeDefined();
    });

    it("marks a notification read on middle click and stays open", async () => {
      const { user, onMarkRead } = setup();
      await user.click(bell());
      const link = await screen.findByRole("link", { name: /PO-1042/ });
      fireEvent(link, new MouseEvent("auxclick", { bubbles: true, button: 1 }));
      expect(onMarkRead).toHaveBeenCalledExactlyOnceWith("1");
      expect(screen.getByRole("dialog")).toBeDefined();
    });

    it("sends one write while the first is pending", async () => {
      const onMarkRead = vi.fn(() => new Promise<void>(() => {}));
      const { user } = setup({ onMarkRead });
      await user.click(bell());
      const row = await screen.findByRole("button", { name: /Maintenance finished/ });
      await user.click(row);
      await user.click(row);
      expect(onMarkRead).toHaveBeenCalledTimes(1);
    });

    it("shows a toast when the write fails, and allows a retry", async () => {
      const error = vi.spyOn(toast, "error").mockReturnValue("id");
      const onMarkRead = vi.fn().mockRejectedValue(new Error("nope"));
      const { user } = setup({ onMarkRead });
      await user.click(bell());
      const row = await screen.findByRole("button", { name: /Maintenance finished/ });
      await user.click(row);
      await waitFor(() => expect(error).toHaveBeenCalledTimes(1));
      expect(error.mock.calls[0][0]).toBe("Couldn't mark the notification as read.");
      await user.click(row);
      expect(onMarkRead).toHaveBeenCalledTimes(2);
    });

    it.each(["javascript:alert(1)", "//evil.example/x", "/\\evil.example", "http://a.example"])(
      "renders no link for %s",
      async (href) => {
        const { user } = setup({ items: [{ ...items[0], href }] });
        await user.click(bell());
        await screen.findByRole("button", { name: /PO-1042/ });
        expect(screen.queryByRole("link")).toBeNull();
      },
    );
  });

  describe("mark all as read", () => {
    it("is hidden without the callback and disabled when nothing is unread", async () => {
      const { user, rerender } = setup();
      await user.click(bell());
      await screen.findByRole("dialog");
      expect(screen.queryByRole("button", { name: "Mark all as read" })).toBeNull();
      rerender({ onMarkAllRead: async () => {}, unreadCount: 0 });
      const button = screen.getByRole<HTMLButtonElement>("button", { name: "Mark all as read" });
      expect(button.disabled).toBe(true);
    });

    it("is disabled while the write is pending, and keeps focus in the panel", async () => {
      const write = deferred();
      const onMarkAllRead = () => write.promise;
      const { user } = setup({ onMarkAllRead });
      await user.click(bell());
      const button = await screen.findByRole<HTMLButtonElement>("button", {
        name: "Mark all as read",
      });
      button.focus();
      await user.keyboard("{Enter}");
      expect(button.disabled).toBe(true);
      expect(document.activeElement).toBe(screen.getByRole("dialog"));
      await act(async () => write.resolve());
      expect(button.disabled).toBe(false);
    });

    it("shows a toast when the write fails", async () => {
      const error = vi.spyOn(toast, "error").mockReturnValue("id");
      const onMarkAllRead = vi.fn<() => Promise<void>>().mockRejectedValue(new Error("nope"));
      const { user } = setup({ onMarkAllRead });
      await user.click(bell());
      await user.click(await screen.findByRole("button", { name: "Mark all as read" }));
      await waitFor(() => expect(error).toHaveBeenCalledTimes(1));
    });
  });

  describe("list states", () => {
    it("shows loading only while there is nothing to show", async () => {
      const { user, rerender } = setup({ items: [], loading: true });
      await user.click(bell());
      expect(await screen.findByRole("status", { name: "Loading notifications" })).toBeDefined();
      rerender({ items, loading: true });
      expect(screen.queryByRole("status", { name: "Loading notifications" })).toBeNull();
      rerender({ items: [], loading: false });
      expect(screen.getByText("No notifications")).toBeDefined();
    });

    it("keeps loaded items beside an error and calls onRetry only from Retry", async () => {
      const onRetry = vi.fn();
      const onMarkRead = vi.fn(async () => {});
      const onMarkAllRead = vi.fn(async () => {});
      const { user } = setup({
        error: new Error("internal detail"),
        onRetry,
        onMarkRead,
        onMarkAllRead,
      });
      await user.click(bell());
      expect((await screen.findByRole("alert")).textContent).toBe("Couldn't load notifications.");
      expect(screen.getByText("Weekly report")).toBeDefined();
      await user.click(screen.getByRole("button", { name: /Maintenance finished/ }));
      await user.click(screen.getByRole("button", { name: "Mark all as read" }));
      expect(onMarkRead).toHaveBeenCalledExactlyOnceWith("2");
      expect(onMarkAllRead).toHaveBeenCalledTimes(1);
      expect(onRetry).not.toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: "Retry" }));
      // No click event: `refetch` functions passed directly would read it as variables.
      expect(onRetry.mock.calls).toEqual([[]]);
    });

    it("shows an error without a Retry button when onRetry is omitted", async () => {
      const { user } = setup({ error: new Error("offline") });
      await user.click(bell());
      expect(await screen.findByRole("alert")).toBeDefined();
      expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
    });

    it("keeps focus in the panel when Retry disappears", async () => {
      const error = new Error("offline");
      const { user, rerender } = setup({ onRetry: vi.fn() });
      rerender({ error });
      await user.click(bell());
      const retry = await screen.findByRole("button", { name: "Retry" });
      retry.focus();
      await user.keyboard("{Enter}");
      rerender({ error: null });
      expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
      expect(document.activeElement).toBe(screen.getByRole("dialog"));
    });
  });

  it("closes and navigates from the view-all link", async () => {
    const { user } = setup({ viewAllHref: "/notifications" });
    await user.click(bell());
    await user.click(await screen.findByRole("link", { name: "View all notifications" }));
    expect(screen.getByTestId("location").textContent).toBe("/notifications");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("focuses the panel on open and the bell on Escape", async () => {
    const onOpenChange = vi.fn();
    const { user } = setup({ onOpenChange, onMarkAllRead: async () => {} });
    bell().focus();
    await user.keyboard("{Enter}");
    const panel = await screen.findByRole("dialog", { name: "Notifications" });
    await waitFor(() => expect(document.activeElement).toBe(panel));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(document.activeElement).toBe(bell()));
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });
});
