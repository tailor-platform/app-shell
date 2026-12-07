/**
 * Vitest type tests for `DataCard` field config and `useDataCard`.
 *
 * To run: `pnpm test`
 */

import { describe, expectTypeOf, it } from "vitest";
import { DataCard, useDataCard, type DataCardFieldConfig } from "./index";

type Order = {
  status: string;
  shipTo: string;
  quantity: number | null;
  approved: boolean;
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
      { key: "address.city", label: { value: "City", hint: "From the address book." } },
      { type: "divider" },
      {
        key: "shipTo",
        label: "Ship to",
        colSpan: 2,
        edit: {
          editorType: "combobox",
          editorOptions: { options: [{ value: "osaka", label: "Osaka DC" }], required: true },
          canEdit: (data) => data.status === "draft",
          onValueCommitted: (_data, value) => {
            expectTypeOf(value).toEqualTypeOf<string>();
          },
        },
      },
      { key: "quantity", label: "Quantity", edit: { editorType: "number" } },
    ];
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

  it("types the hook's changes and the card's onSave", () => {
    const card = useDataCard({ defaultData: order, fields: [] });
    expectTypeOf(card.getChanges()).toEqualTypeOf<Partial<Order>>();
    expectTypeOf(card.commitChanges()).resolves.toEqualTypeOf<Partial<Order> | null>();
    <DataCard
      value={card}
      title="Order"
      onSave={(changes, data) => {
        expectTypeOf(changes).toEqualTypeOf<Partial<Order>>();
        expectTypeOf(data).toEqualTypeOf<Order>();
      }}
    />;
  });
});
