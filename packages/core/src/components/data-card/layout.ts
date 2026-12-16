import type { DataCardField, DataCardProps } from "./types";

// The card lays out its own grid rather than using `Grid`, so it adds columns
// at the same card widths as DescriptionCard (400 / 600 / 800px) and the two
// line up when stacked on a page. Card.Root is the `@container`, as it is
// there: keep the widths in step with description-card.tsx.
// Class strings MUST stay literal so Tailwind's compiler emits them.

type MaxColumns = NonNullable<DataCardProps<Record<string, unknown>>["maxColumns"]>;
type ColSpan = DataCardField<Record<string, unknown>>["colSpan"];

export const GRID_CLASS: Record<MaxColumns, string> = {
  1: "astw:grid-cols-1",
  2: "astw:grid-cols-1 astw:@[400px]:grid-cols-2",
  3: "astw:grid-cols-1 astw:@[400px]:grid-cols-2 astw:@[600px]:grid-cols-3",
  4: "astw:grid-cols-1 astw:@[400px]:grid-cols-2 astw:@[600px]:grid-cols-3 astw:@[800px]:grid-cols-4",
};

const SPAN_CLASS: Record<MaxColumns, string | undefined> = {
  1: undefined,
  2: "astw:@[400px]:col-span-2",
  3: "astw:@[400px]:col-span-2 astw:@[600px]:col-span-3",
  4: "astw:@[400px]:col-span-2 astw:@[600px]:col-span-3 astw:@[800px]:col-span-4",
};

/**
 * Classes for a field's `colSpan`. A span never exceeds the columns currently
 * shown, or the browser would add an implicit column for it.
 */
export function spanClass(colSpan: ColSpan, maxColumns: MaxColumns): string | undefined {
  if (colSpan === undefined) return undefined;
  if (colSpan === "full") return "astw:col-span-full";
  return SPAN_CLASS[Math.max(1, Math.min(Math.floor(colSpan), maxColumns)) as MaxColumns];
}
