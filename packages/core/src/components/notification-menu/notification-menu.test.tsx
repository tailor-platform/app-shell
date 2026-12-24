import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { MemoryRouter, useLocation } from "react-router";
import { toast } from "sonner";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";

import { createAppShellWrapper } from "../../../tests/test-utils";
import { Dialog } from "../dialog";
import {
  NotificationMenu,
  type NotificationInbox,
  type NotificationMenuItem,
  type NotificationMenuProps,
} from ".";

type Item = NotificationMenuItem & { destination?: string };

const items: Item[] = [
  {
    id: "1",
    title: "PO-1042 needs approval",
    content: <strong>Requested by Avery</strong>,
    destination: "/orders/1042",
  },
  { id: "2", title: "Maintenance finished" },
  {
    id: "3",
    title: "Weekly report",
    readAt: "2025-03-18T11:00:00Z",
    destination: "https://reports.example.com/1",
  },
];

const linkInteraction: NotificationMenuProps<Item>["itemInteraction"] = {
  type: "link",
  href: (item) => item.destination,
};

function Location() {
  return <output data-testid="location">{useLocation().pathname}</output>;
}

type SetupOptions = Partial<NotificationInbox<Item>> & Omit<NotificationMenuProps<Item>, "inbox">;

function setup(options: SetupOptions = {}, locale = "en") {
  const onMarkRead = vi.fn<NotificationInbox["onMarkRead"]>(async () => {});
  const Wrapper = createAppShellWrapper(locale, "UTC");
  const ui = (next: SetupOptions = {}) => {
    const { viewAllHref, onOpenChange, itemInteraction, ...inbox } = {
      itemInteraction: linkInteraction,
      ...options,
      ...next,
    };
    return (
      <Wrapper>
        <MemoryRouter>
          <NotificationMenu
            inbox={{ items, unreadCount: 2, onMarkRead, ...inbox }}
            itemInteraction={itemInteraction}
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

function setVisibility(state: DocumentVisibilityState) {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  fireEvent(document, new Event("visibilitychange"));
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("NotificationMenu", () => {
  it("matches the open panel snapshot", async () => {
    vi.setSystemTime(new Date("2025-03-20T12:00:00Z"));
    const { user } = setup({
      items: [{ ...items[0], arrivedAt: "2025-03-20T11:55:00Z" }, ...items.slice(1)],
      onMarkAllRead: async () => {},
      viewAllHref: "/notifications",
    });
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

    it("uses the AppShell locale", () => {
      setup({}, "ja");
      expect(bell().getAttribute("aria-label")).toBe("通知、未読2件");
    });
  });

  it("shows a relative time only for items with a valid arrival time", async () => {
    vi.setSystemTime(new Date("2025-03-20T12:00:00Z"));
    const { user } = setup({
      items: [
        { ...items[0], arrivedAt: "2025-03-20T11:55:00Z" },
        items[1],
        { ...items[2], arrivedAt: "not a date" },
      ],
    });
    await user.click(bell());
    const panel = await screen.findByRole("dialog");
    expect(panel.querySelectorAll("time")).toHaveLength(1);
    expect(screen.getByText("5 minutes ago").getAttribute("datetime")).toBe(
      "2025-03-20T11:55:00.000Z",
    );
  });

  describe("choosing a notification", () => {
    it("keeps the title, unread label, and supplied JSX inside the native link", async () => {
      const { user } = setup();
      await user.click(bell());
      const link = await screen.findByRole("link", { name: /^Unread: PO-1042/ });
      expect(link.querySelector("strong")?.textContent).toBe("Requested by Avery");
    });

    it("only marks read when no interaction is configured", async () => {
      const { user, onMarkRead } = setup({ itemInteraction: undefined });
      await user.click(bell());
      await user.click(await screen.findByRole("button", { name: /PO-1042/ }));
      expect(onMarkRead).toHaveBeenCalledExactlyOnceWith("1");
      expect(screen.queryByRole("link")).toBeNull();
      expect(screen.getByRole("dialog")).toBeDefined();
    });

    it("does not accept an interaction with both a link and a click callback", () => {
      expectTypeOf<{
        type: "link";
        href: (item: Item) => string;
        onClick: (item: Item) => void;
      }>().not.toMatchTypeOf<NonNullable<NotificationMenuProps<Item>["itemInteraction"]>>();
    });

    it("hands keyboard focus to a click action's dialog and back to the bell", async () => {
      const onMarkRead = vi.fn(() => new Promise<void>(() => {}));
      const Wrapper = createAppShellWrapper("en", "UTC");
      function Harness() {
        const [title, setTitle] = useState<string>();
        return (
          <>
            <NotificationMenu
              inbox={{ items, unreadCount: 2, onMarkRead }}
              itemInteraction={{ type: "click", onClick: (item) => setTitle(item.destination) }}
            />
            <Dialog.Root
              open={title !== undefined}
              onOpenChange={(open) => !open && setTitle(undefined)}
            >
              <Dialog.Content>
                <Dialog.Title>{title}</Dialog.Title>
              </Dialog.Content>
            </Dialog.Root>
          </>
        );
      }

      const user = userEvent.setup();
      render(
        <Wrapper>
          <MemoryRouter>
            <Harness />
          </MemoryRouter>
        </Wrapper>,
      );
      await user.click(bell());
      (await screen.findByRole("button", { name: /PO-1042/ })).focus();
      await user.keyboard(" ");
      const details = await screen.findByRole("dialog", { name: "/orders/1042" });
      await waitFor(() => expect(details.contains(document.activeElement)).toBe(true));
      expect(screen.queryByRole("dialog", { name: "Notifications" })).toBeNull();
      expect(onMarkRead).toHaveBeenCalledExactlyOnceWith("1");
      await user.keyboard("{Escape}");
      await waitFor(() => expect(document.activeElement).toBe(bell()));

      await user.click(bell());
      (await screen.findByRole("button", { name: "Weekly report" })).focus();
      await user.keyboard("{Enter}");
      await screen.findByRole("dialog", { name: "https://reports.example.com/1" });
      expect(onMarkRead).toHaveBeenCalledExactlyOnceWith("1");
    });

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

    it("refreshes after the write succeeds, not before", async () => {
      const onRefresh = vi.fn();
      const write = deferred();
      const onMarkRead = () => write.promise;
      const { user } = setup({ onMarkRead, onRefresh });
      await user.click(bell());
      onRefresh.mockClear();
      await user.click(await screen.findByRole("button", { name: /Maintenance finished/ }));
      expect(onRefresh).not.toHaveBeenCalled();
      await act(async () => write.resolve());
      expect(onRefresh).toHaveBeenCalledTimes(1);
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
      const onRefresh = vi.fn();
      const onMarkRead = vi.fn().mockRejectedValue(new Error("nope"));
      const { user } = setup({ onMarkRead, onRefresh });
      await user.click(bell());
      onRefresh.mockClear();
      const row = await screen.findByRole("button", { name: /Maintenance finished/ });
      await user.click(row);
      await waitFor(() => expect(error).toHaveBeenCalledTimes(1));
      expect(error.mock.calls[0][0]).toBe("Couldn't mark the notification as read.");
      expect(onRefresh).not.toHaveBeenCalled();
      await user.click(row);
      expect(onMarkRead).toHaveBeenCalledTimes(2);
    });

    it.each(["javascript:alert(1)", "//evil.example/x", "/\\evil.example", "http://a.example"])(
      "renders no link for %s",
      async (href) => {
        const { user } = setup({ items: [{ ...items[0], destination: href }] });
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

    it("refreshes after success and shows a toast after failure", async () => {
      const error = vi.spyOn(toast, "error").mockReturnValue("id");
      const onRefresh = vi.fn();
      const onMarkAllRead = vi.fn<() => Promise<void>>().mockResolvedValueOnce();
      const { user } = setup({ onMarkAllRead, onRefresh });
      await user.click(bell());
      onRefresh.mockClear();
      await user.click(await screen.findByRole("button", { name: "Mark all as read" }));
      await waitFor(() => expect(onRefresh).toHaveBeenCalledTimes(1));

      onMarkAllRead.mockRejectedValueOnce(new Error("nope"));
      await user.click(screen.getByRole("button", { name: "Mark all as read" }));
      await waitFor(() => expect(error).toHaveBeenCalledTimes(1));
      expect(onRefresh).toHaveBeenCalledTimes(1);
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

    it.each([
      { items: [], message: "Couldn't load notifications." },
      { items, message: "Couldn't refresh notifications. Showing previously loaded items." },
    ])(
      "shows the right error message and retries: $message",
      async ({ items: loaded, message }) => {
        const onRefresh = vi.fn();
        const { user } = setup({
          items: loaded,
          loading: true,
          error: new Error("internal detail"),
          onRefresh,
        });
        await user.click(bell());
        expect((await screen.findByRole("alert")).textContent).toBe(message);
        expect(screen.queryAllByRole("listitem")).toHaveLength(loaded.length);
        expect(screen.queryByRole("status", { name: "Loading notifications" })).toBeNull();
        expect(screen.queryByText("No notifications")).toBeNull();
        onRefresh.mockClear();
        await user.click(screen.getByRole("button", { name: "Retry" }));
        // No click event: `refetch` functions passed directly would read it as variables.
        expect(onRefresh.mock.calls).toEqual([[]]);
      },
    );

    it("keeps focus in the panel when Retry disappears", async () => {
      const error = new Error("offline");
      const { user, rerender } = setup({ onRefresh: vi.fn() });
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

  describe("refreshing", () => {
    const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

    it("polls every minute by default, with the latest callback", () => {
      vi.useFakeTimers();
      const first = vi.fn();
      const second = vi.fn();
      const { rerender } = setup({ onRefresh: first });
      advance(59_999);
      expect(first).not.toHaveBeenCalled();
      // A new callback on every render must not restart the timer.
      rerender({ onRefresh: second });
      advance(1);
      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);
      advance(60_000);
      expect(second).toHaveBeenCalledTimes(2);
    });

    it("stops while the page is hidden and refreshes once on return", () => {
      vi.useFakeTimers();
      const onRefresh = vi.fn();
      setup({ onRefresh });
      setVisibility("hidden");
      advance(300_000);
      expect(onRefresh).not.toHaveBeenCalled();
      setVisibility("visible");
      expect(onRefresh).toHaveBeenCalledTimes(1);
      advance(60_000);
      expect(onRefresh).toHaveBeenCalledTimes(2);
    });

    it("has no timer when refreshInterval is false, but still refreshes on return and open", () => {
      vi.useFakeTimers();
      const onRefresh = vi.fn();
      setup({ onRefresh, refreshInterval: false });
      advance(300_000);
      expect(onRefresh).not.toHaveBeenCalled();
      setVisibility("visible");
      expect(onRefresh).toHaveBeenCalledTimes(1);
      fireEvent.click(bell());
      expect(onRefresh).toHaveBeenCalledTimes(2);
    });

    it("does not poll when the page starts hidden", () => {
      vi.useFakeTimers();
      const onRefresh = vi.fn();
      vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
      setup({ onRefresh });
      advance(300_000);
      expect(onRefresh).not.toHaveBeenCalled();
    });

    it.each([Infinity, 2 ** 31])("has no timer for an interval of %s", (refreshInterval) => {
      const setInterval = vi.spyOn(window, "setInterval");
      setup({ onRefresh: vi.fn(), refreshInterval });
      expect(setInterval.mock.calls.filter(([, delay]) => delay === refreshInterval)).toEqual([]);
    });

    it("stops after unmount", () => {
      vi.useFakeTimers();
      const onRefresh = vi.fn();
      setup({ onRefresh });
      cleanup();
      advance(120_000);
      setVisibility("visible");
      expect(onRefresh).not.toHaveBeenCalled();
    });
  });
});
