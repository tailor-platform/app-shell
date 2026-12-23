/**
 * Vitest type tests for `DataCard` field config and `useDataCard`.
 *
 * To run: `pnpm test`
 */

import { describe, expectTypeOf, it } from "vitest";
import type { Column } from "../data-table";
import { DataCard, useDataCard, type DataCardFieldDefinition } from "./index";

type Order = {
  status: string;
  shipTo: string;
  quantity: number | null;
  approved: boolean;
  lines: number;
  stage: "draft" | "confirmed";
  dueDate: string | null;
  address: { city: string };
};

declare const order: Order;

describe("DataCard types", () => {
  it("accepts display options for the field type and an independent edit config", () => {
    const fields: DataCardFieldDefinition<Order>[] = [
      {
        key: "status",
        label: "Status",
        type: "badge",
        typeOptions: { badgeLabelMap: { draft: "Draft" } },
      },
      { key: "address.city", label: "City", tooltip: "From the address book." },
      { type: "divider" },
      {
        key: "shipTo",
        label: "Ship to",
        colSpan: 2,
        edit: {
          editorType: "combobox",
          editorOptions: { options: [{ value: "osaka", label: "Osaka DC" }], required: true },
          canEdit: (data) => data.status === "draft",
          validate: (value, data) => {
            expectTypeOf(value).toEqualTypeOf<string>();
            expectTypeOf(data).toEqualTypeOf<Readonly<Order>>();
            return null;
          },
        },
      },
      { key: "quantity", label: "Quantity", edit: { editorType: "number" } },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("rejects options from another display type, even when stored in a variable", () => {
    const mixedOptions = { dateFormat: "medium", currency: "USD" } as const;
    const fields: DataCardFieldDefinition<Order>[] = [
      { key: "status", label: "Status", typeOptions: { copyable: true } },
      { key: "dueDate", label: "Due", type: "date", typeOptions: { dateFormat: "medium" } },
      // @ts-expect-error — omitting type selects text, not money
      { key: "quantity", label: "Quantity", typeOptions: { currency: "USD" } },
      // @ts-expect-error — date options do not accept money options
      { key: "dueDate", label: "Due", type: "date", typeOptions: mixedOptions },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("accepts DataTable money and link options", () => {
    const money = {
      type: "money",
      typeOptions: {
        currency: (data) => {
          expectTypeOf(data).toEqualTypeOf<Order>();
          return "USD";
        },
        maxDecimals: 3,
        locale: "en-US",
      },
    } satisfies Column<Order>;

    const fields = [
      { key: "quantity", label: "Total", ...money },
      {
        key: "shipTo",
        label: "Warehouse",
        type: "link",
        typeOptions: {
          href: (data) => {
            expectTypeOf(data).toEqualTypeOf<Order>();
            return `/warehouses/${data.shipTo}`;
          },
        },
      },
    ] satisfies DataCardFieldDefinition<Order>[];
    expectTypeOf(fields).toBeArray();
  });

  it("requires href for a link and rejects the old key options", () => {
    const linkOptions = { href: () => "/orders", hrefKey: "url" };
    const fields: DataCardFieldDefinition<Order>[] = [
      // @ts-expect-error — a link needs typeOptions.href
      { key: "shipTo", label: "Warehouse", type: "link" },
      // @ts-expect-error — hrefKey is no longer supported
      { key: "shipTo", label: "Warehouse", type: "link", typeOptions: linkOptions },
      // @ts-expect-error — use currency instead of currencyKey
      { key: "quantity", label: "Total", type: "money", typeOptions: { currencyKey: "currency" } },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("does not accept DescriptionCard-only settings", () => {
    const withMeta = { key: "status", label: "Status", meta: { tooltip: "Current stage" } };
    const hiddenIfEmpty = { key: "dueDate", label: "Due", emptyBehavior: "hide" } as const;
    const fields: DataCardFieldDefinition<Order>[] = [
      // @ts-expect-error — the tooltip belongs on the field
      withMeta,
      // @ts-expect-error — empty fields stay in the grid
      hiddenIfEmpty,
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("allows custom display with an editor, but not with built-in display settings", () => {
    const fields: DataCardFieldDefinition<Order>[] = [
      {
        key: "shipTo",
        label: "Ship to",
        tooltip: "Destination",
        render: (data) => {
          expectTypeOf(data).toEqualTypeOf<Order>();
          return data.shipTo;
        },
        edit: { editorType: "text" },
      },
      // @ts-expect-error — render and a built-in type are separate ways to display the value
      { key: "status", label: "Status", type: "badge", render: () => "New" },
      // @ts-expect-error — render does not use typeOptions
      { key: "status", label: "Status", typeOptions: { copyable: true }, render: () => "New" },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("only offers editors that fit the value type", () => {
    const fields: DataCardFieldDefinition<Order>[] = [
      // @ts-expect-error — a number value can't take a text editor
      { key: "quantity", label: "Quantity", edit: { editorType: "text" } },
      // @ts-expect-error — a string value can't take a number editor
      { key: "shipTo", label: "Ship to", edit: { editorType: "number" } },
      // @ts-expect-error — booleans have no editor yet
      { key: "approved", label: "Approved", edit: { editorType: "text" } },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("takes the tooltip from the field, not the editor", () => {
    const fields: DataCardFieldDefinition<Order>[] = [
      {
        key: "shipTo",
        label: "Ship to",
        tooltip: "Where the goods go.",
        // @ts-expect-error — the field's tooltip applies in both modes
        edit: { editorType: "text", tooltip: "Use the warehouse code." },
      },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("makes emptiable editors required on properties that can't hold null", () => {
    const fields: DataCardFieldDefinition<Order>[] = [
      // @ts-expect-error — `lines` is a number, so an emptied editor needs required: true
      { key: "lines", label: "Lines", edit: { editorType: "number" } },
      {
        key: "lines",
        label: "Lines",
        edit: { editorType: "number", editorOptions: { required: true } },
      },
      // @ts-expect-error — `shipTo` can't be null, so the combobox needs required: true
      {
        key: "shipTo",
        label: "Ship to",
        edit: { editorType: "combobox", editorOptions: { options: [] } },
      },
      // @ts-expect-error — `shipTo` can't be null, so the date editor needs required: true
      { key: "shipTo", label: "Ship to", edit: { editorType: "date" } },
      // Nullable properties may be emptied
      { key: "dueDate", label: "Due", edit: { editorType: "date" } },
      { key: "quantity", label: "Quantity", edit: { editorType: "number" } },
      {
        key: "dueDate",
        label: "Due",
        edit: {
          editorType: "date",
          validate: async (value) => {
            expectTypeOf(value).toEqualTypeOf<string | null>();
            return value === null ? "Pick a date" : null;
          },
        },
      },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("offers only a combobox with matching options for a literal union", () => {
    const fields: DataCardFieldDefinition<Order>[] = [
      {
        key: "stage",
        label: "Stage",
        edit: {
          editorType: "combobox",
          editorOptions: { required: true, options: [{ value: "draft", label: "Draft" }] },
        },
      },
      // @ts-expect-error — free text could produce any string
      { key: "stage", label: "Stage", edit: { editorType: "text" } },
      // @ts-expect-error — "archived" isn't a stage
      {
        key: "stage",
        label: "Stage",
        edit: {
          editorType: "combobox",
          editorOptions: { required: true, options: [{ value: "archived", label: "Archived" }] },
        },
      },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("requires options for a combobox", () => {
    const fields: DataCardFieldDefinition<Order>[] = [
      // @ts-expect-error — combobox needs editorOptions.options
      { key: "shipTo", label: "Ship to", edit: { editorType: "combobox" } },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("rejects an edit config on a dot path", () => {
    const fields: DataCardFieldDefinition<Order>[] = [
      // @ts-expect-error — only top-level properties can be edited
      { key: "address.city", label: "City", edit: { editorType: "text" } },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("types the hook's changes and onSave", () => {
    const card = useDataCard({
      data: order,
      fields: [],
      onSave: (changes, data) => {
        expectTypeOf(changes).toEqualTypeOf<Partial<Order>>();
        expectTypeOf(data).toEqualTypeOf<Order>();
      },
    });
    expectTypeOf(card.getChanges()).toEqualTypeOf<Partial<Order>>();
    expectTypeOf(card.commitChanges()).resolves.toEqualTypeOf<Partial<Order> | null>();
    <DataCard value={card} title="Order" actions={<DataCard.Actions editable savable />} />;
  });
});
