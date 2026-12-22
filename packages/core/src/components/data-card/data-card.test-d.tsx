/**
 * Vitest type tests for `DataCard` field config and `useDataCard`.
 *
 * To run: `pnpm test`
 */

import { describe, expectTypeOf, it } from "vitest";
import { DescriptionCard } from "../description-card";
import { DataCard, useDataCard, type DataCardFieldConfig } from "./index";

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
  it("accepts DescriptionCard display settings and an edit config", () => {
    const fields: DataCardFieldConfig<Order>[] = [
      {
        key: "status",
        label: "Status",
        type: "badge",
        meta: { badgeLabelMap: { draft: "Draft" } },
      },
      { key: "address.city", label: "City", meta: { tooltip: "From the address book." } },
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

  it("shares one fields array with DescriptionCard", () => {
    const fields: DataCardFieldConfig<Order>[] = [
      { key: "status", label: "Status", meta: { tooltip: "Set by the approval flow." } },
      { key: "shipTo", label: "Ship to", colSpan: "full", edit: { editorType: "text" } },
    ];
    <DescriptionCard data={order} title="Order" fields={fields} />;
    expectTypeOf(fields).toBeArray();
  });

  it("only offers editors that fit the value type", () => {
    const fields: DataCardFieldConfig<Order>[] = [
      // @ts-expect-error — a number value can't take a text editor
      { key: "quantity", label: "Quantity", edit: { editorType: "text" } },
      // @ts-expect-error — a string value can't take a number editor
      { key: "shipTo", label: "Ship to", edit: { editorType: "number" } },
      // @ts-expect-error — booleans have no editor yet
      { key: "approved", label: "Approved", edit: { editorType: "text" } },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("takes the hint from meta.tooltip only", () => {
    const fields: DataCardFieldConfig<Order>[] = [
      {
        key: "shipTo",
        label: "Ship to",
        meta: { tooltip: "Where the goods go." },
        // @ts-expect-error — the hint lives on meta.tooltip, for both modes
        edit: { editorType: "text", tooltip: "Use the warehouse code." },
      },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("makes emptiable editors required on properties that can't hold null", () => {
    const fields: DataCardFieldConfig<Order>[] = [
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
    const fields: DataCardFieldConfig<Order>[] = [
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
    const fields: DataCardFieldConfig<Order>[] = [
      // @ts-expect-error — combobox needs editorOptions.options
      { key: "shipTo", label: "Ship to", edit: { editorType: "combobox" } },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("rejects an edit config on a dot path", () => {
    const fields: DataCardFieldConfig<Order>[] = [
      // @ts-expect-error — only top-level properties can be edited
      { key: "address.city", label: "City", edit: { editorType: "text" } },
    ];
    expectTypeOf(fields).toBeArray();
  });

  it("types the hook's changes and onSave", () => {
    const card = useDataCard({
      defaultData: order,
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
