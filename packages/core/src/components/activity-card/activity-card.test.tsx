import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { resetLocalTimeZone } from "@internationalized/date";
import { createAppShellWrapper } from "../../../tests/test-utils";
import { ActivityCard } from "./standalone";

const mockActivities = [
  {
    id: "1",
    actor: { name: "Hanna" },
    description: "changed the status from DRAFT to CONFIRMED",
    timestamp: new Date("2025-03-21T09:00:00"),
  },
  {
    id: "2",
    actor: { name: "Pradeep Kumar" },
    description: "created this PO",
    timestamp: new Date("2025-03-21T15:16:00"),
  },
];

afterEach(() => {
  cleanup();
});

describe("ActivityCard (standalone)", () => {
  it("renders title when provided", () => {
    render(<ActivityCard items={mockActivities} title="Updates" />);
    expect(screen.getByText("Updates")).toBeDefined();
  });

  it("renders empty state when no activities", () => {
    render(<ActivityCard items={[]} title="Updates" />);
    expect(screen.getByText("No activities yet")).toBeDefined();
  });

  it("renders activity descriptions and timestamps", () => {
    render(<ActivityCard items={mockActivities} title="Updates" />);
    expect(screen.getByText(/Hanna/)).toBeDefined();
    expect(screen.getByText(/changed the status/)).toBeDefined();
    expect(screen.getByText(/Pradeep Kumar/)).toBeDefined();
    expect(screen.getByText(/created this PO/)).toBeDefined();
  });

  it("shows overflow count and opens dialog on click", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 8 }, (_, i) => ({
      ...mockActivities[0],
      id: `id-${i}`,
    }));
    render(<ActivityCard items={many} title="Updates" maxVisible={6} />);
    const overflowButton = screen.getByText("2 more activities");
    expect(overflowButton).toBeDefined();
    await user.click(overflowButton);
    expect(screen.getByText("All activities")).toBeDefined();
  });

  it("scrolls the full list in the dialog's body, keeping the title in view", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 8 }, (_, i) => ({
      ...mockActivities[0],
      id: `id-${i}`,
    }));
    render(<ActivityCard items={many} title="Updates" maxVisible={6} />);
    await user.click(screen.getByText("2 more activities"));

    // Only Dialog.Body shrinks in a dialog: a plain scrolling child would grow
    // to its full height and scroll the whole panel, title included.
    const dialog = await screen.findByRole("dialog");
    const body = dialog.querySelector<HTMLElement>('[data-slot="dialog-body"]');
    expect(body).not.toBeNull();
    expect(body?.contains(screen.getByText("All activities"))).toBe(false);
    expect(body?.querySelectorAll('[data-slot="activity-card-item"]')).toHaveLength(8);
  });

  it("uses count overflow label when overflowLabel is count", () => {
    const many = Array.from({ length: 8 }, (_, i) => ({
      ...mockActivities[0],
      id: `id-${i}`,
    }));
    render(<ActivityCard items={many} title="Updates" maxVisible={6} overflowLabel="count" />);
    expect(screen.getByText("+2")).toBeDefined();
  });
});

interface CustomActivity {
  id: string;
  timestamp: Date | string;
  description: string;
}

interface CustomMessageActivity {
  id: string;
  timestamp: Date | string;
  message: string;
}

describe("ActivityCard (compound)", () => {
  it("renders with custom items via Root/Items/Item", () => {
    render(
      <ActivityCard.Root<CustomActivity> items={mockActivities} title="Custom">
        <ActivityCard.Items<CustomActivity>>
          {(item) => (
            <ActivityCard.Item>
              <p>{item.description}</p>
            </ActivityCard.Item>
          )}
        </ActivityCard.Items>
      </ActivityCard.Root>,
    );
    expect(screen.getByText("Custom")).toBeDefined();
    expect(screen.getByText("changed the status from DRAFT to CONFIRMED")).toBeDefined();
    expect(screen.getByText("created this PO")).toBeDefined();
  });

  it("renders indicator when provided", () => {
    render(
      <ActivityCard.Root<CustomActivity> items={mockActivities} title="With Indicator">
        <ActivityCard.Items<CustomActivity>>
          {(item) => (
            <ActivityCard.Item indicator={<span data-testid="icon">★</span>}>
              <p>{item.description}</p>
            </ActivityCard.Item>
          )}
        </ActivityCard.Items>
      </ActivityCard.Root>,
    );
    expect(screen.getAllByTestId("icon")).toHaveLength(2);
  });

  it("shows overflow in compound mode", async () => {
    const user = userEvent.setup();
    const many: CustomMessageActivity[] = Array.from({ length: 8 }, (_, i) => ({
      id: `id-${i}`,
      timestamp: new Date("2025-03-21T09:00:00"),
      message: `Activity ${i}`,
    }));
    render(
      <ActivityCard.Root<CustomMessageActivity> items={many} title="Overflow" maxVisible={6}>
        <ActivityCard.Items<CustomMessageActivity>>
          {(item) => (
            <ActivityCard.Item>
              <p>{item.message}</p>
            </ActivityCard.Item>
          )}
        </ActivityCard.Items>
      </ActivityCard.Root>,
    );
    const overflowButton = screen.getByText("2 more activities");
    expect(overflowButton).toBeDefined();
    await user.click(overflowButton);
    expect(screen.getByText("All activities")).toBeDefined();
  });
});

describe("ActivityCard AppShell timeZone", () => {
  const laWrapper = createAppShellWrapper("en", "America/Los_Angeles");

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    resetLocalTimeZone();
  });

  function stubUtcBrowser() {
    vi.stubEnv("TZ", "UTC");
    resetLocalTimeZone();
  }

  // 03:00 UTC on Mar 21 is 20:00 on Mar 20 in Los Angeles.
  const items = [
    {
      id: "1",
      actor: { name: "Hanna" },
      description: "created this PO",
      timestamp: new Date("2026-03-21T03:00:00Z"),
    },
  ];

  it("formats timestamps in the AppShell timeZone", () => {
    stubUtcBrowser();
    render(<ActivityCard items={items} />, { wrapper: laWrapper });
    expect(screen.getByText("Mar 20, 2026, 8:00 PM")).toBeDefined();
  });

  it("formats timestamps in the browser timeZone when AppShell has none", () => {
    stubUtcBrowser();
    render(<ActivityCard items={items} />);
    expect(screen.getByText("Mar 21, 2026, 3:00 AM")).toBeDefined();
  });

  it("groups an invalid timestamp under its raw value instead of throwing", () => {
    stubUtcBrowser();
    render(<ActivityCard groupBy="day" items={[{ ...items[0], timestamp: "not-a-date" }]} />, {
      wrapper: laWrapper,
    });
    expect(screen.getAllByText("not-a-date").length).toBeGreaterThan(0);
  });

  it("groups by day in the AppShell timeZone", () => {
    stubUtcBrowser();
    vi.useFakeTimers({ toFake: ["Date"] });
    // Now is Mar 21 in UTC but still Mar 20 in Los Angeles.
    vi.setSystemTime(new Date("2026-03-21T04:00:00Z"));
    render(
      <ActivityCard
        groupBy="day"
        items={[
          { ...items[0], id: "today", timestamp: new Date("2026-03-20T20:00:00Z") },
          { ...items[0], id: "yesterday", timestamp: new Date("2026-03-20T03:00:00Z") },
          { ...items[0], id: "older", timestamp: new Date("2026-03-18T20:00:00Z") },
        ]}
      />,
      { wrapper: laWrapper },
    );
    expect(screen.getByText("TODAY")).toBeDefined();
    expect(screen.getByText("YESTERDAY")).toBeDefined();
    expect(screen.getByText("Mar 18, 2026")).toBeDefined();
  });
});
