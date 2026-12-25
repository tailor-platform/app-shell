import { Badge, Card, Table, Timeline } from "@tailor-platform/app-shell";
import { SHIPMENTS, type Shipment } from "../data";
import { SHIPMENT_VARIANT, formatDay } from "../status";

const day = (iso: string) => new Date(`${iso}T00:00:00`).getTime();
const START = day("2026-11-02");
const END = day("2026-12-07");
const TODAY = day("2026-11-24");
const WEEKS = [0, 1, 2, 3, 4, 5].map((i) => day("2026-11-02") + i * 7 * 86_400_000);

// Bars read theme tokens, never raw colours.
const BAR: Record<Shipment["status"], string> = {
  Delivered: "bg-success-solid text-success-contrast",
  "In transit": "bg-info-solid text-info-contrast",
  Scheduled: "bg-secondary text-secondary-foreground",
  Delayed: "bg-danger-solid text-danger-contrast",
};

export const ShipmentsTab = () => (
  <>
    <Card.Root>
      <Card.Header title="Shipment schedule" description="Departure to arrival, per shipment." />
      <Card.Content>
        <Timeline.Root start={START} end={END}>
          <Timeline.Viewport
            axis={{
              guides: WEEKS.map((at) => ({
                at,
                axisClassName: "bg-border",
                bodyClassName: "bg-border",
              })),
              levels: [
                {
                  kind: "spans",
                  height: 28,
                  className: "bg-muted text-muted-foreground",
                  items: WEEKS.slice(0, -1).map((start, i) => ({
                    key: i,
                    start,
                    end: WEEKS[i + 1],
                    label: (
                      <span className="px-2 text-body-sm">
                        {new Date(start).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    ),
                  })),
                },
              ],
            }}
            decorations={{
              markers: [
                {
                  at: TODAY,
                  label: "Today",
                  placement: "both",
                  lineClassName: "bg-primary",
                  labelClassName: "text-primary text-label-sm",
                },
              ],
            }}
          >
            {SHIPMENTS.map((s) => (
              <Timeline.Row key={s.id} height={40}>
                <Timeline.Interval id={s.id} start={day(s.start)} end={day(s.end)} insetY={7}>
                  <div
                    className={`flex h-full items-center truncate rounded-md px-2 text-label-sm ${BAR[s.status]}`}
                  >
                    {s.id}
                  </div>
                </Timeline.Interval>
              </Timeline.Row>
            ))}
          </Timeline.Viewport>
        </Timeline.Root>
      </Card.Content>
    </Card.Root>
    <Card.Root>
      <Card.Header title="Shipments" />
      <Card.Content padding="none">
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.Head>Shipment</Table.Head>
              <Table.Head>Carrier</Table.Head>
              <Table.Head>Status</Table.Head>
              <Table.Head>Arrival</Table.Head>
              <Table.Head>Contents</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {SHIPMENTS.map((s) => (
              <Table.Row key={s.id}>
                <Table.Cell className="font-mono text-code-sm">{s.id}</Table.Cell>
                <Table.Cell>{s.carrier}</Table.Cell>
                <Table.Cell>
                  <Badge variant={SHIPMENT_VARIANT[s.status]}>{s.status}</Badge>
                </Table.Cell>
                <Table.Cell>{formatDay(s.end)}</Table.Cell>
                <Table.Cell className="text-muted-foreground">{s.lines}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Card.Content>
    </Card.Root>
  </>
);
