import { useState } from "react";
import {
  Card,
  Field,
  Grid,
  Select,
  Text,
  Textarea,
  type GridProps,
} from "@tailor-platform/app-shell";

export function BasicUsage() {
  return (
    <Grid columns={3} gap={4}>
      <Card.Root>One</Card.Root>
      <Card.Root>Two</Card.Root>
      <Card.Root>Three</Card.Root>
    </Grid>
  );
}

export function ResponsiveValues() {
  return (
    <Grid columns={{ initial: 1, md: 2, xl: 4 }} gap={4}>
      {["Revenue", "Orders", "Customers", "Returns"].map((title) => (
        <Card.Root key={title}>
          <Card.Content>{title}</Card.Content>
        </Card.Root>
      ))}
    </Grid>
  );
}

export function ColumnSizing() {
  return (
    <div className="space-y-4">
      <Text.p>Equal columns</Text.p>
      <Grid columns={4} gap={4}>
        {["One", "Two", "Three", "Four"].map((label) => (
          <Card.Root key={label}>
            <Card.Content>{label}</Card.Content>
          </Card.Root>
        ))}
      </Grid>
      <Text.p>Custom track widths</Text.p>
      <Grid columns="280px 1fr" gap={6}>
        <Card.Root>
          <Card.Content>280px</Card.Content>
        </Card.Root>
        <Card.Root>
          <Card.Content>Remaining width</Card.Content>
        </Card.Root>
      </Grid>
      <Text.p>Auto-fit columns, at least 240px wide</Text.p>
      <Grid columns={{ minWidth: 240 }} gap={4}>
        {["One", "Two", "Three"].map((label) => (
          <Card.Root key={label}>
            <Card.Content>{label}</Card.Content>
          </Card.Root>
        ))}
      </Grid>
    </div>
  );
}

export function Spanning() {
  return (
    <Grid columns={4} gap={4}>
      <Grid.Item colSpan={2} className="rounded-lg border p-4">
        Wide card
      </Grid.Item>
      <Card.Root>
        <Card.Content>Normal</Card.Content>
      </Card.Root>
      <Grid.Item colSpan={{ initial: "full", md: 1 }} rowSpan={2} className="rounded-lg border p-4">
        Tall
      </Grid.Item>
      <Grid.Item colSpan="full" className="rounded-lg border p-4">
        Full-width footer row
      </Grid.Item>
    </Grid>
  );
}

export function Alignment() {
  return (
    <Grid columns="repeat(3, 96px)" rows="120px" gap={4} justify="between" align="center">
      <Card.Root>
        <Card.Content>One</Card.Content>
      </Card.Root>
      <Card.Root>
        <Card.Content>Two</Card.Content>
      </Card.Root>
      <Card.Root>
        <Card.Content>Three</Card.Content>
      </Card.Root>
    </Grid>
  );
}

export function AutoPlacement() {
  const flows = ["row", "column", "row-dense"] as const;

  return (
    <div className="space-y-4">
      {flows.map((flow) => (
        <div key={flow}>
          <p className="mb-1 font-mono text-sm">{`flow="${flow}"`}</p>
          <Grid columns={3} rows={2} gap={2} flow={flow}>
            {[1, 2, 3, 4].map((n) => (
              <Grid.Item
                key={n}
                colSpan={n <= 2 ? 2 : 1}
                className={
                  n <= 2
                    ? "rounded bg-primary p-2 text-center text-primary-foreground"
                    : "rounded bg-muted p-2 text-center"
                }
              >
                {n}
              </Grid.Item>
            ))}
          </Grid>
        </div>
      ))}
    </div>
  );
}

export function GridPlayground() {
  const modes = ["Equal columns", "Auto-fit", "Fixed width"] as const;
  const [mode, setMode] = useState<(typeof modes)[number]>("Equal columns");
  const [columns, setColumns] = useState(3);
  const [minWidth, setMinWidth] = useState(120);
  const [gap, setGap] = useState(3);
  const [align, setAlign] = useState<NonNullable<GridProps["align"]>>("stretch");
  const [justify, setJustify] = useState<NonNullable<GridProps["justify"]>>("start");
  const tracks = mode === "Fixed width" ? `repeat(${columns}, 3rem)` : columns;
  const sizing = mode === "Auto-fit" ? { columns: { minWidth } } : { columns: tracks };
  const sizingJsx =
    mode === "Auto-fit"
      ? `columns={{ minWidth: ${minWidth} }}`
      : typeof tracks === "number"
        ? `columns={${tracks}}`
        : `columns="${tracks}"`;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Select
          aria-label="Track sizing"
          items={[...modes]}
          value={mode}
          onValueChange={(value) => value && setMode(value)}
        />
        <label className="grid text-sm">
          Columns: {columns}
          <input
            type="range"
            min={1}
            max={4}
            value={columns}
            onChange={(event) => setColumns(event.currentTarget.valueAsNumber)}
            disabled={mode === "Auto-fit"}
          />
        </label>
        <label className="grid text-sm">
          Min child width: {minWidth}px
          <input
            type="range"
            min={60}
            max={200}
            step={10}
            value={minWidth}
            onChange={(event) => setMinWidth(event.currentTarget.valueAsNumber)}
            disabled={mode !== "Auto-fit"}
          />
        </label>
        <label className="grid text-sm">
          Gap: {gap}
          <input
            type="range"
            min={0}
            max={8}
            value={gap}
            onChange={(event) => setGap(event.currentTarget.valueAsNumber)}
          />
        </label>
        <Select<NonNullable<GridProps["align"]>>
          aria-label="Align items"
          items={["stretch", "start", "center", "end", "baseline"]}
          value={align}
          onValueChange={(value) => value && setAlign(value)}
        />
        <Select<NonNullable<GridProps["justify"]>>
          aria-label="Justify columns"
          items={["start", "center", "end", "between", "around", "evenly"]}
          value={justify}
          onValueChange={(value) => value && setJustify(value)}
          disabled={mode !== "Fixed width"}
        />
      </div>
      <Grid
        {...sizing}
        gap={gap}
        align={align}
        justify={justify}
        style={{ gridAutoRows: "3.5rem" }}
        className="overflow-x-auto"
      >
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="grid min-h-8 place-items-center rounded bg-muted text-sm">
            {n}
          </div>
        ))}
      </Grid>
      <pre className="overflow-x-auto rounded bg-muted p-3 text-xs">
        <code>{`<Grid ${sizingJsx} gap={${gap}} align="${align}" justify="${justify}">\n  {/* Grid items */}\n</Grid>`}</code>
      </pre>
    </div>
  );
}

export function SidebarContent() {
  return (
    <Grid columns="280px 1fr" gap={6}>
      <Card.Root>
        <Card.Header title="Filters" />
        <Card.Content>
          <Text.p>Status: Confirmed</Text.p>
        </Card.Content>
      </Card.Root>
      <Card.Root>
        <Card.Header title="Results" />
        <Card.Content>
          <Text.p>12 matching orders</Text.p>
        </Card.Content>
      </Card.Root>
    </Grid>
  );
}

export function FeaturedPanel() {
  return (
    <Grid columns={{ initial: 1, md: 4 }} gap={4}>
      <Grid.Item colSpan={{ initial: "full", md: 2 }}>
        <Card.Root>
          <Card.Content>Featured</Card.Content>
        </Card.Root>
      </Grid.Item>
      <Card.Root>
        <Card.Content>Revenue: $2,400</Card.Content>
      </Card.Root>
      <Card.Root>
        <Card.Content>Orders: 142</Card.Content>
      </Card.Root>
    </Grid>
  );
}

export function MaxColumns() {
  return (
    <Grid columns={{ max: 2 }} gapX={6} gapY={4}>
      <Field.Root name="supplier">
        <Field.Label>Supplier</Field.Label>
        <Field.Control defaultValue="Kansai Textile Co." />
      </Field.Root>
      <Field.Root name="code">
        <Field.Label>Code</Field.Label>
        <Field.Control defaultValue="SUP-0042" />
      </Field.Root>
      <Grid.Item colSpan="full">
        <Field.Root name="notes">
          <Field.Label>Notes</Field.Label>
          <Textarea />
        </Field.Root>
      </Grid.Item>
    </Grid>
  );
}
