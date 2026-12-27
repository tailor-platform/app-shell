import { Badge, Card, Table, Text } from "@tailor-platform/app-shell";
import { FREIGHT, LINES, linesSubtotal, type Line } from "../data";
import { formatMoney } from "../status";

const lineState = (line: Line) =>
  line.received === 0
    ? ({ label: "Open", variant: "outline-neutral" } as const)
    : line.received >= line.qty
      ? ({ label: "Received", variant: "outline-success" } as const)
      : ({ label: "Partial", variant: "outline-warning" } as const);

const qty = (n: number) => n.toLocaleString("en-US");

export const LinesTab = () => (
  <Card.Root>
    <Card.Header title="Line items" description="Six products from Pacific Rim Textiles." />
    <Card.Content padding="none">
      <Table.Root>
        <Table.Header>
          <Table.Row>
            <Table.Head>Item</Table.Head>
            <Table.Head align="right">Qty</Table.Head>
            <Table.Head align="right">Unit price</Table.Head>
            <Table.Head align="right">Received</Table.Head>
            <Table.Head>State</Table.Head>
            <Table.Head align="right">Subtotal</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {LINES.map((line) => {
            const state = lineState(line);
            return (
              <Table.Row key={line.id}>
                <Table.Cell>
                  <span className="block">{line.name}</span>
                  <Text variant="code-sm" className="block text-muted-foreground">
                    {line.sku}
                  </Text>
                </Table.Cell>
                <Table.Cell align="right" className="tabular-nums">
                  {qty(line.qty)}
                  <Text.span variant="body-sm" className="ml-1 text-muted-foreground">
                    {line.unit}
                  </Text.span>
                </Table.Cell>
                <Table.Cell align="right" className="tabular-nums">
                  {formatMoney(line.unitPrice)}
                </Table.Cell>
                <Table.Cell align="right" className="tabular-nums">
                  {qty(line.received)}
                </Table.Cell>
                <Table.Cell>
                  <Badge variant={state.variant}>{state.label}</Badge>
                </Table.Cell>
                <Table.Cell align="right" className="tabular-nums">
                  {formatMoney(line.qty * line.unitPrice)}
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table.Body>
        <Table.Footer>
          <Table.Row>
            <Table.Cell colSpan={5}>Subtotal</Table.Cell>
            <Table.Cell align="right" className="tabular-nums">
              {formatMoney(linesSubtotal)}
            </Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell colSpan={5}>Freight</Table.Cell>
            <Table.Cell align="right" className="tabular-nums">
              {formatMoney(FREIGHT)}
            </Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell colSpan={5} className="font-semibold">
              Total
            </Table.Cell>
            <Table.Cell align="right" className="font-semibold tabular-nums">
              {formatMoney(linesSubtotal + FREIGHT)}
            </Table.Cell>
          </Table.Row>
        </Table.Footer>
      </Table.Root>
    </Card.Content>
  </Card.Root>
);
