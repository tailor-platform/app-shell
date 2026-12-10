import { describe, expectTypeOf, it } from "vitest";
import type { GridProps } from "./types";

type Columns = NonNullable<GridProps["columns"]>;

describe("Grid columns", () => {
  it("accepts one sizing strategy at a time", () => {
    expectTypeOf<3>().toExtend<Columns>();
    expectTypeOf<"280px 1fr">().toExtend<Columns>();
    expectTypeOf<{ initial: 1; md: 3 }>().toExtend<Columns>();
    expectTypeOf<{ max: 3 }>().toExtend<Columns>();
    expectTypeOf<{ minWidth: 240 }>().toExtend<Columns>();
    expectTypeOf<{ minWidth: "16rem" }>().toExtend<Columns>();
  });

  it("rejects mixed strategies", () => {
    expectTypeOf<{ max: 3; minWidth: 240 }>().not.toExtend<Columns>();
    expectTypeOf<{ max: 3; md: 2 }>().not.toExtend<Columns>();
    expectTypeOf<{ minWidth: 240; initial: 1 }>().not.toExtend<Columns>();
  });

  it("only allows up to four max columns", () => {
    expectTypeOf<{ max: 5 }>().not.toExtend<Columns>();
  });
});
