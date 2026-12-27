import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPortal } from "react-dom";
import { MemoryRouter } from "react-router";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAppShellWrapper } from "../../../tests/test-utils";
import { DataCard } from "./data-card";
import { useDataCard } from "./use-data-card";
import type {
  DataCardFieldDefinition,
  DataCardProps,
  UseDataCardOptions,
  UseDataCardReturn,
} from "./types";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Order = {
  status: string;
  shipTo: string;
  quantity: number | null;
  currency?: string;
  createdBy: string;
  notes: string;
  carrier?: string | null;
};

const ORDER: Order = {
  status: "Confirmed",
  shipTo: "Osaka DC",
  quantity: 12,
  createdBy: "Priya Nair",
  notes: "Dock 3",
  carrier: null,
};

const FIELDS: DataCardFieldDefinition<Order>[] = [
  { key: "status", label: "Status", tooltip: "Set by the approval flow." },
  {
    key: "shipTo",
    label: "Ship to",
    edit: { editorType: "text", editorOptions: { required: true } },
  },
  { key: "quantity", label: "Quantity", edit: { editorType: "number" } },
  { key: "createdBy", label: "Created by" },
  { type: "divider" },
  { key: "notes", label: "Notes", colSpan: "full", edit: { editorType: "textarea" } },
];

type HarnessProps = Partial<Omit<DataCardProps<Order>, "value">> & {
  fields?: DataCardFieldDefinition<Order>[];
  data?: Order;
  editing?: boolean;
  onSave?: UseDataCardOptions<Order>["onSave"];
  cardRef?: React.RefObject<UseDataCardReturn<Order> | null>;
};

function OrderCard({
  fields = FIELDS,
  data = ORDER,
  editing = false,
  onSave,
  // The standard buttons for a card that saves itself
  actions = onSave && <DataCard.Actions />,
  cardRef,
  ...props
}: HarnessProps) {
  const card = useDataCard({ data, fields, onSave });
  const [started] = React.useState(() => editing);
  React.useLayoutEffect(() => {
    if (started) card.setEditing(true);
    // Only on mount: the harness starts some tests in edit mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (cardRef) cardRef.current = card;
  return <DataCard value={card} title="Order details" actions={actions} {...props} />;
}

const renderCard = (ui: React.ReactElement, locale = "en") =>
  render(ui, { wrapper: createAppShellWrapper(locale) });

const allCells = () =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-data-card-field]")).map(
    (el) => el.querySelector('[data-slot="field-label"]')?.firstChild?.textContent,
  );

const cell = (label: string) =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-data-card-field]")).find((el) =>
    el.querySelector('[data-slot="field-label"]')?.textContent?.startsWith(label),
  )!;

const control = (label: string) =>
  cell(label).querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea")!;

const button = (name: string) => screen.getByRole("button", { name });

function deferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("DataCard", () => {
  beforeEach(() => {
    // A failed save is logged; keep the test output clean.
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  describe("snapshots", () => {
    it("view mode", () => {
      const { container } = renderCard(<OrderCard onSave={() => {}} />);
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("edit mode", () => {
      const { container } = renderCard(<OrderCard onSave={() => {}} editing />);
      expect(container.innerHTML).toMatchSnapshot();
    });
  });

  // ==========================================================================
  // Modes
  // ==========================================================================

  it("shows values and an Edit button in view mode", () => {
    renderCard(<OrderCard onSave={() => {}} />);
    expect(screen.getByText("Osaka DC")).toBeDefined();
    expect(screen.getByText("12")).toBeDefined();
    expect(button("Edit")).toBeDefined();
    expect(document.querySelector("input, textarea")).toBeNull();
  });

  it("swaps editable values for editors and keeps the same cells", async () => {
    const user = userEvent.setup();
    renderCard(<OrderCard onSave={() => {}} />);
    const before = allCells();

    await user.click(button("Edit"));

    expect(allCells()).toEqual(before);
    expect(control("Ship to").value).toBe("Osaka DC");
    expect(control("Quantity").value).toBe("12");
    expect(control("Notes").value).toBe("Dock 3");
    expect(cell("Ship to").querySelector('[data-slot="field-required-marker"]')).not.toBeNull();
    // Display-only fields keep their value
    expect(cell("Created by").querySelector("input")).toBeNull();
    expect(screen.getByText("Priya Nair")).toBeDefined();
  });

  it("keeps a field whose canEdit returns false as a value", async () => {
    const user = userEvent.setup();
    const fields: DataCardFieldDefinition<Order>[] = [
      {
        key: "shipTo",
        label: "Ship to",
        edit: { editorType: "text", canEdit: (order) => order.status === "Draft" },
      },
      { key: "notes", label: "Notes", edit: { editorType: "text" } },
    ];
    renderCard(<OrderCard fields={fields} onSave={() => {}} />);
    await user.click(button("Edit"));
    expect(cell("Ship to").querySelector("input")).toBeNull();
    expect(control("Notes")).toBeDefined();
  });

  it("has no Edit button when no field can be edited", () => {
    const fields: DataCardFieldDefinition<Order>[] = [
      { key: "status", label: "Status" },
      { key: "shipTo", label: "Ship to", edit: { editorType: "text", canEdit: () => false } },
    ];
    renderCard(<OrderCard fields={fields} onSave={() => {}} />);
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  });

  it("shows no Edit button without actions", () => {
    renderCard(<OrderCard onSave={() => {}} actions={null} />);
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  });

  it("shows custom actions beside the standard ones", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onPrint = vi.fn();
    renderCard(
      <OrderCard
        onSave={onSave}
        actions={
          <>
            {/* No `type`: a plain button must not submit the card */}
            {/* eslint-disable-next-line react/button-has-type */}
            <button onClick={onPrint}>Print</button>
            <DataCard.Actions />
          </>
        }
      />,
    );
    await user.click(button("Edit"));
    await user.type(control("Ship to"), "!");
    await user.click(button("Print"));
    expect(onPrint).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
    expect(button("Save")).toBeDefined();
  });

  // A field can draw anything, so what's inside one must not save the card.
  it.each([
    [
      "a plain button",
      // eslint-disable-next-line react/button-has-type -- The missing type is the case under test
      <button key="plain">Inner</button>,
    ],
    [
      "a form in a portal",
      createPortal(
        <form onSubmit={(event) => event.preventDefault()}>
          <button type="submit">Inner</button>
        </form>,
        document.body,
      ),
    ],
  ])("does not save from %s drawn by a field", async (_name, inner) => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const fields: DataCardFieldDefinition<Order>[] = [
      { key: "shipTo", label: "Ship to", edit: { editorType: "text" } },
      { key: "status", label: "Status", render: () => inner },
    ];
    renderCard(<OrderCard fields={fields} onSave={onSave} />);
    await user.click(button("Inner"));
    expect(document.activeElement).toBe(button("Inner"));

    await user.click(button("Edit"));
    await user.type(control("Ship to"), "!");
    await user.click(button("Inner"));
    expect(onSave).not.toHaveBeenCalled();
    expect(control("Ship to").value).toBe("Osaka DC!");
  });

  it("copies a value while editing without saving", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const fields: DataCardFieldDefinition<Order>[] = [
      { key: "shipTo", label: "Ship to", edit: { editorType: "text" } },
      { key: "status", label: "Status", typeOptions: { copyable: true } },
    ];
    renderCard(<OrderCard fields={fields} onSave={onSave} />);
    await user.click(button("Edit"));
    await user.type(control("Ship to"), "!");
    await user.click(cell("Status").querySelector("button")!);
    expect(onSave).not.toHaveBeenCalled();
    expect(control("Ship to").value).toBe("Osaka DC!");
  });

  it("offers Edit and Cancel but no Save without onSave", async () => {
    const user = userEvent.setup();
    renderCard(<OrderCard actions={<DataCard.Actions />} />);
    await user.click(button("Edit"));
    expect(button("Cancel")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("rejects DataCard.Actions outside a card", () => {
    expect(() => renderCard(<DataCard.Actions />)).toThrow(/within the actions of a DataCard/);
  });

  it("shows a dash for an empty value", () => {
    renderCard(<OrderCard fields={[{ key: "carrier", label: "Carrier" }]} />);
    expect(cell("Carrier").textContent).toContain("–");
  });

  it("names a value by its label", () => {
    renderCard(<OrderCard />);
    expect(screen.getByRole("group", { name: "Created by" }).textContent).toBe("Priya Nair");
  });

  it("renders the badge label from typeOptions", () => {
    renderCard(
      <OrderCard
        fields={[
          {
            key: "status",
            label: "Status",
            type: "badge",
            typeOptions: { badgeLabelMap: { Confirmed: "Approved" } },
          },
        ]}
      />,
    );
    expect(screen.getByRole("group", { name: "Status" }).textContent).toBe("Approved");
  });

  it("formats money with DataTable's currency resolver and precision options", () => {
    renderCard(
      <OrderCard
        data={{ ...ORDER, quantity: 12.345, currency: "USD" }}
        fields={[
          {
            key: "quantity",
            label: "Amount",
            type: "money",
            typeOptions: {
              currency: (order) => order.currency ?? "JPY",
              locale: "en-US",
              maxDecimals: 3,
            },
          },
        ]}
      />,
    );
    expect(screen.getByRole("group", { name: "Amount" }).textContent).toBe("$12.345");
  });

  it("only renders a link when href provides a destination", () => {
    renderCard(
      <MemoryRouter>
        <OrderCard
          fields={[
            { key: "shipTo", label: "Ship to", type: "link", typeOptions: { href: () => null } },
            {
              key: "status",
              label: "Status",
              type: "link",
              typeOptions: { href: (order) => `/statuses/${order.status.toLowerCase()}` },
            },
          ]}
        />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("link", { name: "Osaka DC" })).toBeNull();
    expect(screen.getByRole("group", { name: "Ship to" }).textContent).toBe("Osaka DC");
    expect(screen.getByRole("link", { name: "Confirmed" }).getAttribute("href")).toBe(
      "/statuses/confirmed",
    );
  });

  it("shows the tooltip in both modes", async () => {
    const user = userEvent.setup();
    renderCard(<OrderCard onSave={() => {}} />);
    expect(button("Status: Set by the approval flow.")).toBeDefined();
    await user.click(button("Edit"));
    expect(button("Status: Set by the approval flow.")).toBeDefined();
  });

  it("keeps the tooltip on a field while it shows its editor", async () => {
    const user = userEvent.setup();
    const fields: DataCardFieldDefinition<Order>[] = [
      {
        key: "shipTo",
        label: "Ship to",
        tooltip: "Where the goods go.",
        edit: { editorType: "text" },
      },
    ];
    renderCard(<OrderCard fields={fields} onSave={() => {}} />);
    await user.click(button("Edit"));
    expect(control("Ship to")).toBeDefined();
    expect(button("Ship to: Where the goods go.")).toBeDefined();
  });

  it("renders Japanese labels", () => {
    renderCard(<OrderCard onSave={() => {}} />, "ja");
    expect(button("編集")).toBeDefined();
  });

  // ==========================================================================
  // Cancel and focus
  // ==========================================================================

  it("drops changes on Cancel and returns focus to Edit", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderCard(<OrderCard onSave={onSave} />);

    await user.click(button("Edit"));
    expect(document.activeElement).toBe(control("Ship to"));
    await user.clear(control("Ship to"));
    await user.type(control("Ship to"), "Kobe DC");
    await user.click(button("Cancel"));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText("Osaka DC")).toBeDefined();
    expect(document.activeElement).toBe(button("Edit"));
  });

  it("cancels on Escape", async () => {
    const user = userEvent.setup();
    renderCard(<OrderCard onSave={() => {}} />);
    await user.click(button("Edit"));
    await user.type(control("Ship to"), "!");
    await user.keyboard("{Escape}");
    expect(screen.getByText("Osaka DC")).toBeDefined();
    expect(document.querySelector("input")).toBeNull();
  });

  // ==========================================================================
  // Per-card save
  // ==========================================================================

  it("saves only the changes and leaves edit mode", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderCard(<OrderCard onSave={onSave} />);

    await user.click(button("Edit"));
    await user.clear(control("Ship to"));
    await user.type(control("Ship to"), "Kobe DC");
    await user.click(button("Save"));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toEqual({ shipTo: "Kobe DC" });
    expect(onSave.mock.calls[0][1]).toMatchObject({ shipTo: "Kobe DC", status: "Confirmed" });
    await waitFor(() => expect(screen.getByText("Kobe DC")).toBeDefined());
    expect(document.activeElement).toBe(button("Edit"));
  });

  it("saves a cleared number as null", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderCard(<OrderCard onSave={onSave} />);
    await user.click(button("Edit"));
    await user.clear(control("Quantity"));
    await user.click(button("Save"));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ quantity: null }, expect.anything()));
  });

  it("leaves edit mode without calling onSave when nothing changed", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderCard(<OrderCard onSave={onSave} />);
    await user.click(button("Edit"));
    await user.click(button("Save"));
    expect(onSave).not.toHaveBeenCalled();
    expect(button("Edit")).toBeDefined();
  });

  it("does not save while a required field is empty", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderCard(<OrderCard onSave={onSave} />);
    await user.click(button("Edit"));
    await user.clear(control("Ship to"));
    await user.click(button("Save"));

    await waitFor(() => expect(screen.getByText("This field is required.")).toBeDefined());
    expect(onSave).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(control("Ship to"));
  });

  it("shows the message returned by validate and does not save", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const fields: DataCardFieldDefinition<Order>[] = [
      {
        key: "shipTo",
        label: "Ship to",
        edit: {
          editorType: "text",
          validate: (value) => (value === "Mars" ? "We don't ship there." : null),
        },
      },
    ];
    renderCard(<OrderCard fields={fields} onSave={onSave} />);
    await user.click(button("Edit"));
    await user.clear(control("Ship to"));
    await user.type(control("Ship to"), "Mars");
    await user.click(button("Save"));

    await waitFor(() => expect(screen.getByText("We don't ship there.")).toBeDefined());
    expect(onSave).not.toHaveBeenCalled();
  });

  it("waits for an async validate, given the other unsaved changes", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const validate = vi.fn(async (value: string, order: Readonly<Order>) =>
      order.status === "changed" && value === "Mars" ? "Not for this status." : null,
    );
    const fields: DataCardFieldDefinition<Order>[] = [
      { key: "status", label: "Status", edit: { editorType: "text" } },
      { key: "shipTo", label: "Ship to", edit: { editorType: "text", validate } },
    ];
    renderCard(<OrderCard fields={fields} onSave={onSave} />);
    await user.click(button("Edit"));
    await user.clear(control("Status"));
    await user.type(control("Status"), "changed");
    await user.clear(control("Ship to"));
    await user.type(control("Ship to"), "Mars");
    await user.click(button("Save"));
    await waitFor(() => expect(screen.getByText("Not for this status.")).toBeDefined());
    expect(onSave).not.toHaveBeenCalled();

    await user.clear(control("Ship to"));
    await user.type(control("Ship to"), "Moon");
    await user.click(button("Save"));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({ status: "changed", shipTo: "Moon" }, expect.anything()),
    );
  });

  it("releases the lock when validate throws", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const fields: DataCardFieldDefinition<Order>[] = [
      {
        key: "shipTo",
        label: "Ship to",
        edit: { editorType: "text", validate: () => Promise.reject(new Error("offline")) },
      },
    ];
    renderCard(<OrderCard fields={fields} onSave={onSave} />);
    await user.click(button("Edit"));
    await user.type(control("Ship to"), "!");
    await user.click(button("Save"));

    await waitFor(() => expect(log).toHaveBeenCalled());
    expect((button("Save") as HTMLButtonElement).disabled).toBe(false);
    expect(onSave).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it("disables the buttons and marks the card busy while saving", async () => {
    const user = userEvent.setup();
    const save = deferred();
    renderCard(<OrderCard onSave={() => save.promise} />);
    await user.click(button("Edit"));
    await user.type(control("Ship to"), "!");
    await user.click(button("Save"));

    await waitFor(() => expect((button("Save") as HTMLButtonElement).disabled).toBe(true));
    expect((button("Cancel") as HTMLButtonElement).disabled).toBe(true);
    expect(document.querySelector('[data-slot="data-card"]')?.getAttribute("aria-busy")).toBe(
      "true",
    );
    await act(async () => save.resolve());
    await waitFor(() => expect(button("Edit")).toBeDefined());
  });

  it("keeps the user's changes when onSave rejects", async () => {
    const user = userEvent.setup();
    const save = deferred();
    renderCard(<OrderCard onSave={() => save.promise} />);
    await user.click(button("Edit"));
    await user.clear(control("Ship to"));
    await user.type(control("Ship to"), "Kobe DC");
    await user.click(button("Save"));
    await act(async () => save.reject(new Error("offline")));

    await waitFor(() => expect((button("Save") as HTMLButtonElement).disabled).toBe(false));
    expect(control("Ship to").value).toBe("Kobe DC");
    expect(document.activeElement).toBe(button("Save"));
  });

  it("shows errors set from a rejected save and clears one when its field is edited", async () => {
    const user = userEvent.setup();
    const cardRef = React.createRef<UseDataCardReturn<Order>>();
    renderCard(<OrderCard onSave={() => {}} cardRef={cardRef} editing />);

    act(() => cardRef.current!.setErrors({ shipTo: "Warehouse is closed." }));
    expect(screen.getByText("Warehouse is closed.")).toBeDefined();
    expect(cell("Ship to").hasAttribute("data-invalid")).toBe(true);

    await user.type(control("Ship to"), "!");
    expect(screen.queryByText("Warehouse is closed.")).toBeNull();
  });

  it("disables Edit when editable is false", () => {
    renderCard(<OrderCard onSave={() => {}} actions={<DataCard.Actions editable={false} />} />);
    expect((button("Edit") as HTMLButtonElement).disabled).toBe(true);
  });

  it("blocks saving but not Cancel when savable is false", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderCard(<OrderCard onSave={onSave} actions={<DataCard.Actions savable={false} />} />);
    await user.click(button("Edit"));
    await user.type(control("Ship to"), "!");
    await user.click(button("Save"));
    expect(onSave).not.toHaveBeenCalled();
    expect((button("Save") as HTMLButtonElement).disabled).toBe(true);
    await user.click(button("Cancel"));
    expect(screen.getByText("Osaka DC")).toBeDefined();
  });

  it("moves focus to the title on Escape when there is no Edit button", async () => {
    const user = userEvent.setup();
    renderCard(<OrderCard onSave={() => {}} actions={null} editing />);
    await user.type(control("Ship to"), "!");
    await user.keyboard("{Escape}");
    expect(screen.getByText("Osaka DC")).toBeDefined();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Order details" }));
  });

  it("leaves Escape to the page without onSave", async () => {
    const user = userEvent.setup();
    renderCard(<OrderCard editing />);
    await user.type(control("Ship to"), "!");
    await user.keyboard("{Escape}");
    expect(control("Ship to").value).toBe("Osaka DC!");
  });
});

// ============================================================================
// useDataCard — document-level save
// ============================================================================

describe("useDataCard", () => {
  it("lets the page drive edit mode and commit the changes", async () => {
    const user = userEvent.setup();
    const cardRef = React.createRef<UseDataCardReturn<Order>>();
    renderCard(<OrderCard cardRef={cardRef} />);

    act(() => cardRef.current!.setEditing(true));
    await user.clear(control("Ship to"));
    await user.type(control("Ship to"), "Kobe DC");
    expect(cardRef.current!.isDirty).toBe(true);
    expect(cardRef.current!.getChanges()).toEqual({ shipTo: "Kobe DC" });

    let changes: Partial<Order> | null = null;
    await act(async () => {
      changes = await cardRef.current!.commitChanges();
    });
    expect(changes).toEqual({ shipTo: "Kobe DC" });
    expect(cardRef.current!.isSaveLocked).toBe(true);
    expect(control("Ship to").disabled).toBe(true);
    expect(() => cardRef.current!.updateField("shipTo", "x")).toThrow();
    await expect(cardRef.current!.commitChanges()).rejects.toThrow();

    act(() => {
      cardRef.current!.replaceData({ ...ORDER, shipTo: "Kobe DC" });
      cardRef.current!.finishSave();
      cardRef.current!.setEditing(false);
    });
    expect(cardRef.current!.isSaveLocked).toBe(false);
    expect(cardRef.current!.isDirty).toBe(false);
    expect(screen.getByText("Kobe DC")).toBeDefined();
  });

  it("saves from a page's own button with save()", async () => {
    const cardRef = React.createRef<UseDataCardReturn<Order>>();
    const onSave = vi.fn();
    renderCard(<OrderCard cardRef={cardRef} onSave={onSave} actions={null} editing />);

    act(() => cardRef.current!.updateField("shipTo", ""));
    await act(async () => expect(await cardRef.current!.save()).toBe(false));
    expect(onSave).not.toHaveBeenCalled();
    expect(cardRef.current!.isEditing).toBe(true);

    act(() => cardRef.current!.updateField("shipTo", "Kobe DC"));
    await act(async () => expect(await cardRef.current!.save()).toBe(true));
    expect(onSave).toHaveBeenCalledWith({ shipTo: "Kobe DC" }, expect.anything());
    expect(cardRef.current!.isEditing).toBe(false);
    expect(cardRef.current!.savedData.shipTo).toBe("Kobe DC");
  });

  it("rejects save() without onSave", async () => {
    const cardRef = React.createRef<UseDataCardReturn<Order>>();
    renderCard(<OrderCard cardRef={cardRef} />);
    await expect(cardRef.current!.save()).rejects.toThrow(/needs the onSave option/);
  });

  it("returns null and releases the lock when a field is invalid", async () => {
    const cardRef = React.createRef<UseDataCardReturn<Order>>();
    renderCard(<OrderCard cardRef={cardRef} editing />);
    act(() => cardRef.current!.updateField("shipTo", ""));

    let changes: Partial<Order> | null = {};
    await act(async () => {
      changes = await cardRef.current!.commitChanges();
    });
    expect(changes).toBeNull();
    expect(cardRef.current!.isSaveLocked).toBe(false);
    expect(cardRef.current!.errors).toEqual({ shipTo: "This field is required." });
  });

  it("drops changes and errors on revert", () => {
    const cardRef = React.createRef<UseDataCardReturn<Order>>();
    renderCard(<OrderCard cardRef={cardRef} />);
    act(() => {
      cardRef.current!.updateField("shipTo", "Kobe DC");
      cardRef.current!.setErrors({ shipTo: "No" });
    });
    act(() => cardRef.current!.revert());
    expect(cardRef.current!.data.shipTo).toBe("Osaka DC");
    expect(cardRef.current!.errors).toEqual({});
  });
});

// ============================================================================
// Following the record passed in
// ============================================================================

describe("DataCard live data", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  // The same order after someone else changed its status and notes
  const THEIRS: Order = { ...ORDER, status: "Shipped", notes: "Dock 9" };

  const renderLive = (props: HarnessProps = {}) => {
    const { rerender } = renderCard(<OrderCard {...props} />);
    return (data: Order) => rerender(<OrderCard {...props} data={data} />);
  };

  it("shows a new record in view mode", () => {
    const pass = renderLive();
    pass(THEIRS);
    expect(screen.getByText("Shipped")).toBeDefined();
    expect(screen.queryByText("Confirmed")).toBeNull();
  });

  it("keeps the record while editing and shows the new one after Cancel", async () => {
    const user = userEvent.setup();
    const pass = renderLive({ onSave: () => {} });
    await user.click(button("Edit"));
    await user.type(control("Ship to"), "!");
    pass(THEIRS);

    expect(screen.getByText("Confirmed")).toBeDefined();
    expect(control("Notes").value).toBe("Dock 3");
    expect(control("Ship to").value).toBe("Osaka DC!");

    await user.click(button("Cancel"));
    expect(screen.getByText("Shipped")).toBeDefined();
    expect(screen.getByText("Dock 9")).toBeDefined();
    expect(screen.getByText("Osaka DC")).toBeDefined();
  });

  it("saves against the record editing started from, then shows both people's changes", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const pass = renderLive({ onSave });
    await user.click(button("Edit"));
    await user.type(control("Ship to"), "!");
    pass(THEIRS);
    await user.click(button("Save"));

    // A version on the record is the one the user saw, so a server can tell
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(
        { shipTo: "Osaka DC!" },
        { ...ORDER, shipTo: "Osaka DC!" },
      ),
    );
    await waitFor(() => expect(screen.getByText("Osaka DC!")).toBeDefined());
    expect(screen.getByText("Shipped")).toBeDefined();
    expect(screen.getByText("Dock 9")).toBeDefined();
  });

  it("shows what was saved until a new record is passed", async () => {
    const user = userEvent.setup();
    const pass = renderLive({ onSave: () => {} });
    await user.click(button("Edit"));
    await user.type(control("Ship to"), "!");
    await user.click(button("Save"));
    await waitFor(() => expect(screen.getByText("Osaka DC!")).toBeDefined());

    pass(ORDER);
    expect(screen.getByText("Osaka DC!")).toBeDefined();
    pass({ ...ORDER, shipTo: "Kobe DC" });
    expect(screen.getByText("Kobe DC")).toBeDefined();
  });

  it("shows a record that arrives while saving", async () => {
    const user = userEvent.setup();
    const save = deferred();
    const pass = renderLive({ onSave: () => save.promise });
    await user.click(button("Edit"));
    await user.type(control("Ship to"), "!");
    await user.click(button("Save"));
    // A page that refetches before `onSave` settles
    pass({ ...THEIRS, shipTo: "Osaka DC (normalised)" });
    await act(async () => save.resolve());
    expect(screen.getByText("Osaka DC (normalised)")).toBeDefined();
    expect(screen.getByText("Shipped")).toBeDefined();
  });

  it("keeps the changes and the starting record when a conflicting save is rejected", async () => {
    const user = userEvent.setup();
    const cardRef = React.createRef<UseDataCardReturn<Order>>();
    const pass = renderLive({ onSave: () => Promise.reject(new Error("conflict")), cardRef });
    await user.click(button("Edit"));
    await user.type(control("Ship to"), "!");
    await user.click(button("Save"));
    await waitFor(() => expect((button("Save") as HTMLButtonElement).disabled).toBe(false));
    pass(THEIRS);
    expect(control("Ship to").value).toBe("Osaka DC!");
    expect(cardRef.current!.savedData).toEqual(ORDER);
  });
});

// ============================================================================
// Editors and edit rules
// ============================================================================

const CARRIERS = [
  { value: "yamato", label: "Yamato" },
  { value: "sagawa", label: "Sagawa" },
];

const CARRIER_FIELDS: DataCardFieldDefinition<Order>[] = [
  {
    key: "carrier",
    label: "Carrier",
    edit: { editorType: "combobox", editorOptions: { options: CARRIERS } },
  },
  { key: "notes", label: "Notes", edit: { editorType: "text" } },
];

describe("DataCard editors", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("saves the value of the picked combobox option", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderCard(<OrderCard fields={CARRIER_FIELDS} onSave={onSave} />);
    await user.click(button("Edit"));

    await user.click(screen.getByRole("combobox"));
    await user.type(screen.getByRole("combobox"), "Saga");
    await user.click(await screen.findByRole("option", { name: "Sagawa" }));
    await user.click(button("Save"));

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({ carrier: "sagawa" }, expect.anything()),
    );
    await waitFor(() => expect(cell("Carrier").textContent).toContain("sagawa"));
  });

  it("closes an open combobox list on Escape without cancelling the card", async () => {
    const user = userEvent.setup();
    renderCard(<OrderCard fields={CARRIER_FIELDS} onSave={() => {}} />);
    await user.click(button("Edit"));
    await user.click(screen.getByRole("combobox"));
    await user.type(screen.getByRole("combobox"), "Ya");
    await screen.findByRole("option", { name: "Yamato" });

    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
    expect(button("Save")).toBeDefined();
  });

  it("shows the combobox's empty text in the card's locale", async () => {
    const user = userEvent.setup();
    renderCard(<OrderCard fields={CARRIER_FIELDS} onSave={() => {}} />, "ja");
    await user.click(button("編集"));
    await user.click(screen.getByRole("combobox"));
    await user.type(screen.getByRole("combobox"), "zzz");
    await waitFor(() => expect(screen.getByText("該当する項目がありません。")).toBeDefined());
  });

  it("shows a date value in the date editor", async () => {
    const user = userEvent.setup();
    type Dated = { due: string | null };
    function DatedCard() {
      const card = useDataCard<Dated>({
        data: { due: "2026-11-04" },
        fields: [{ key: "due", label: "Due", edit: { editorType: "date" } }],
      });
      return <DataCard value={card} title="Dates" actions={<DataCard.Actions />} />;
    }
    renderCard(<DatedCard />);
    await user.click(button("Edit"));
    const group = cell("Due");
    expect(group.textContent).toContain("2026");
    expect(group.textContent).toContain("11");
  });

  it("adopts the record that onSave returns", async () => {
    const user = userEvent.setup();
    renderCard(
      <OrderCard
        fields={CARRIER_FIELDS}
        onSave={(_changes, data) => ({ ...data, notes: data.notes.trim().toUpperCase() })}
      />,
    );
    await user.click(button("Edit"));
    await user.clear(control("Notes"));
    await user.type(control("Notes"), " dock 4 ");
    await user.click(button("Save"));
    await waitFor(() => expect(screen.getByText("DOCK 4")).toBeDefined());
  });
});

describe("useDataCard edit rules", () => {
  type Draftable = { status: string; shipTo: string };
  const FIELDS_WITH_RULE: DataCardFieldDefinition<Draftable>[] = [
    {
      key: "status",
      label: "Status",
      edit: {
        editorType: "combobox",
        editorOptions: {
          required: true,
          options: [
            { value: "draft", label: "Draft" },
            { value: "confirmed", label: "Confirmed" },
          ],
        },
      },
    },
    {
      key: "shipTo",
      label: "Ship to",
      edit: { editorType: "text", canEdit: (data) => data.status === "draft" },
    },
  ];

  const DRAFT: Draftable = { status: "draft", shipTo: "Osaka" };

  function RuleCard({
    cardRef,
  }: {
    cardRef: React.RefObject<UseDataCardReturn<Draftable> | null>;
  }) {
    const card = useDataCard({
      data: DRAFT,
      fields: FIELDS_WITH_RULE,
    });
    cardRef.current = card;
    return <DataCard value={card} title="Rules" />;
  }

  it("checks canEdit against the saved record, not unsaved edits", () => {
    const cardRef = React.createRef<UseDataCardReturn<Draftable>>();
    renderCard(<RuleCard cardRef={cardRef} />);
    act(() => cardRef.current!.setEditing(true));
    act(() => cardRef.current!.updateField("status", "confirmed"));
    // Ship to stays editable until the confirmed status is saved
    expect(control("Ship to")).toBeDefined();
  });

  it("leaves drafts on fields that are no longer editable out of the changes", () => {
    const cardRef = React.createRef<UseDataCardReturn<Draftable>>();
    renderCard(<RuleCard cardRef={cardRef} />);
    act(() => {
      cardRef.current!.updateField("shipTo", "Kobe");
      cardRef.current!.updateField("status", "confirmed");
    });
    act(() => cardRef.current!.replaceData({ status: "confirmed", shipTo: "Osaka" }));
    act(() => cardRef.current!.updateField("shipTo", "Kobe"));
    expect(cardRef.current!.getChanges()).toEqual({});
    expect(cardRef.current!.isDirty).toBe(false);
  });
});
