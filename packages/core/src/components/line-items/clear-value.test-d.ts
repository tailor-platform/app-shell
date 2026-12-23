import { expectTypeOf, test } from "vitest";
import type { LineItemsColumn, LineItemsEditor } from "./types";

type Row = {
  id?: string;
  name: string;
  quantity: number;
  optional?: number;
  nullable: number | null;
  mixed: string | number | null;
  status: "draft" | "confirmed";
};

test("Clear policy is explicit when null does not fit the property", () => {
  const columns: LineItemsColumn<Row>[] = [
    {
      accessorKey: "name",
      edit: {
        editorType: "text",
        clearValue: false,
        validate: (value, row) => {
          expectTypeOf(row).toEqualTypeOf<Readonly<Row>>();
          expectTypeOf(value).toEqualTypeOf<string>();
          return null;
        },
      },
    },
    { accessorKey: "name", edit: { editorType: "text", clearValue: () => "" } },
    { accessorKey: "quantity", edit: { editorType: "number", clearValue: () => 0 } },
    {
      accessorKey: "optional",
      edit: {
        editorType: "number",
        clearValue: () => undefined,
        validate: (value) => {
          expectTypeOf(value).toEqualTypeOf<number | undefined>();
          return null;
        },
      },
    },
    {
      accessorKey: "nullable",
      edit: {
        editorType: "number",
        validate: (value) => {
          expectTypeOf(value).toEqualTypeOf<number | null>();
          return null;
        },
      },
    },
    {
      accessorKey: "status",
      edit: {
        editorType: "combobox",
        editorOptions: { options: [{ value: "draft", label: "Draft" }] },
        clearValue: () => "confirmed",
        validate: (value) => {
          expectTypeOf(value).toEqualTypeOf<"draft" | "confirmed">();
          return null;
        },
      },
    },
    {
      accessorKey: "mixed",
      edit: {
        editorType: "number",
        clearValue: () => "not set",
        validate: (value) => {
          // Clear can return any synchronous property value, not just a number.
          expectTypeOf(value).toEqualTypeOf<Row["mixed"]>();
          return null;
        },
      },
    },
  ];
  void columns;

  // @ts-expect-error Required numbers cannot inherit the null Clear default.
  const required: LineItemsEditor<Row, number> = { editorType: "number" };
  // @ts-expect-error Optional numbers also cannot inherit the null Clear default.
  const optional: LineItemsEditor<Row, number | undefined> = { editorType: "number" };
  // @ts-expect-error A number property cannot accept a string Clear result.
  const wrong: LineItemsEditor<Row, number> = { editorType: "number", clearValue: () => "" };
  const wrongEmpty: LineItemsEditor<Row, number> = {
    editorType: "number",
    // @ts-expect-error undefined is not part of this required property.
    clearValue: () => undefined,
  };
  // @ts-expect-error Clear resolution is synchronous, unlike the confirmation check.
  const async: LineItemsEditor<Row, number> = { editorType: "number", clearValue: async () => 0 };
  const asyncUnknown: LineItemsEditor<Row, unknown> = {
    editorType: "number",
    // @ts-expect-error An unconstrained property does not permit asynchronous Clear resolution either.
    clearValue: async () => 0,
  };
  const outOfEnum: LineItemsEditor<Row, Row["status"]> = {
    editorType: "combobox",
    editorOptions: { options: [{ value: "draft", label: "Draft" }] },
    // @ts-expect-error Clear must fit the enum just like the normal choices.
    clearValue: () => "invalid",
  };
  void required;
  void optional;
  void wrong;
  void wrongEmpty;
  void async;
  void asyncUnknown;
  void outOfEnum;
});

test("validators cover the property domain after Clear and only return validation results", () => {
  type Editor = Extract<LineItemsEditor<Row, unknown>, { editorType: "text" }>;
  expectTypeOf<Parameters<NonNullable<Editor["validate"]>>[0]>().toEqualTypeOf<unknown>();
  const editor: LineItemsEditor<Row, number | null> = {
    editorType: "number",
    // @ts-expect-error Return a validation message or null, not a response object.
    validate: () => Promise.resolve(new Response()),
  };
  void editor;
});
