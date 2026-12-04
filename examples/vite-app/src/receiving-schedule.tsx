import {
  Alert,
  Button,
  Card,
  Link,
  Select,
  Text,
  Timeline,
  useLocation,
  useResolvedLocale,
  useSearchParams,
} from "@tailor-platform/app-shell";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Fragment, useEffect, useRef } from "react";
import { useT } from "./i18n-labels";
import { useOrders } from "./mocks/order-store";
import { dayMs, deliveryStatus, suppliers, warehouses } from "./mocks/purchasing";
import { paths } from "./routes.generated";

const slotStyles = {
  received: "border-success-indicator bg-success-surface text-success-text",
  overdue: "border-danger-indicator bg-danger-surface text-danger-text",
  scheduled: "border-info-indicator bg-info-surface text-info-text",
};

export function ReceivingSchedule() {
  const t = useT();
  const { locale } = useResolvedLocale();
  const { orders, demoDate } = useOrders();
  const { hash } = useLocation();
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (hash !== "#receiving-schedule") return;
    sectionRef.current?.scrollIntoView();
    sectionRef.current?.focus({ preventScroll: true });
  }, [hash]);

  const [params, setParams] = useSearchParams();
  const offset = Number(params.get("week"));
  const week = Number.isSafeInteger(offset) && Math.abs(offset) <= 52 ? offset : 0;
  const warehouseFilter = warehouses.find((warehouse) => warehouse === params.get("warehouse"));
  const supplierFilter = suppliers.find((supplier) => supplier === params.get("supplier"));
  const setFilter = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const today = Date.parse(demoDate);
  const daysSinceMonday = (new Date(today).getUTCDay() + 6) % 7;
  const start = today + (week * 7 - daysSinceMonday) * dayMs;
  const end = start + 7 * dayMs;
  const days = Array.from({ length: 7 }, (_, index) => start + index * dayMs);
  const dateFormat = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    weekday: "short",
    timeZone: "UTC",
  });
  const weekFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const visible = orders.flatMap((order) => {
    if (
      !order.approvedOn ||
      (warehouseFilter && order.warehouse !== warehouseFilter) ||
      (supplierFilter && order.supplier !== supplierFilter)
    )
      return [];
    const deliveries = order.deliveries.filter(
      ({ date }) => Date.parse(date) >= start && Date.parse(date) < end,
    );
    return deliveries.length > 0 ? [{ ...order, deliveries }] : [];
  });

  return (
    <section
      ref={sectionRef}
      id="receiving-schedule"
      aria-labelledby="receiving-schedule-title"
      tabIndex={-1}
      className="min-w-0"
    >
      <Card.Root>
        <Card.Header>
          <Text.h2 id="receiving-schedule-title">{t("scheduleTitle")}</Text.h2>
          <Text.p className="text-muted-foreground">{t("scheduleSummary")}</Text.p>
        </Card.Header>
        <Card.Content className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label={t("previousWeek")}
                disabled={week <= -52}
                onClick={() => setFilter("week", String(week - 1))}
              >
                <ChevronLeft />
              </Button>
              <Text.span className="font-medium" aria-live="polite">
                {weekFormat.format(start)} – {weekFormat.format(end - dayMs)}
              </Text.span>
              <Button
                variant="outline"
                size="icon"
                aria-label={t("nextWeek")}
                disabled={week >= 52}
                onClick={() => setFilter("week", String(week + 1))}
              >
                <ChevronRight />
              </Button>
              <Button variant="ghost" onClick={() => setFilter("week", null)} disabled={week === 0}>
                {t("demoWeek")}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Select
                items={["", ...warehouses]}
                value={warehouseFilter ?? ""}
                onValueChange={(value) => setFilter("warehouse", value)}
                mapItem={(value) => ({ label: value || t("allWarehouses") })}
                aria-label={t("warehouse")}
                className="w-44"
              />
              <Select
                items={["", ...suppliers]}
                value={supplierFilter ?? ""}
                onValueChange={(value) => setFilter("supplier", value)}
                mapItem={(value) => ({ label: value || t("allSuppliers") })}
                aria-label={t("supplier")}
                className="w-44"
              />
            </div>
          </div>
          <Timeline.Root
            start={start}
            end={end}
            className="rounded-lg border border-border bg-card"
          >
            <Timeline.Viewport
              className="rounded-lg"
              canvasWidth={896}
              axis={{
                className: "border-b border-border bg-muted",
                levels: [
                  {
                    kind: "spans",
                    height: 48,
                    items: days.map((day) => ({
                      start: day,
                      end: day + dayMs,
                      label: (
                        <div className="text-center">
                          <Text.span variant="label-sm" className="block">
                            {dateFormat.format(day)}
                          </Text.span>
                          {day === today && (
                            <Text.span variant="label-sm" className="block text-primary">
                              {t("demoToday")}
                            </Text.span>
                          )}
                        </div>
                      ),
                    })),
                  },
                ],
                guides: days
                  .slice(1)
                  .map((at) => ({ at, axisClassName: "bg-border", bodyClassName: "bg-border" })),
              }}
              decorations={{
                bands: [{ start: start + 5 * dayMs, end, className: "bg-muted/50" }],
                markers:
                  today >= start && today < end ? [{ at: today, lineClassName: "bg-primary" }] : [],
              }}
            >
              {warehouses.map((warehouse) => {
                const group = visible.filter((order) => order.warehouse === warehouse);
                if (group.length === 0) return null;
                return (
                  <Fragment key={warehouse}>
                    <Timeline.Row height={32} className="border-y border-border bg-muted/75">
                      <Text.h3
                        variant="label-md"
                        className="sticky left-0 inline-block px-3 py-1.5"
                      >
                        {warehouse}
                      </Text.h3>
                    </Timeline.Row>
                    {group.map(({ id, deliveries }) => (
                      <Timeline.Row
                        key={id}
                        height={64}
                        className="border-b border-border/50 last:border-b-0"
                      >
                        {deliveries.map((delivery) => {
                          const at = Date.parse(delivery.date);
                          const state = deliveryStatus(delivery, demoDate);
                          const details = `${t("units", { quantity: delivery.quantity })} · ${t(state)}`;
                          return (
                            <Timeline.Interval
                              key={delivery.date}
                              start={at}
                              end={at + dayMs}
                              insetY={5}
                              className="px-1"
                            >
                              <Link
                                to={paths.for("/dashboard/orders/:id", { id })}
                                aria-label={t("slotLabel", {
                                  id,
                                  date: dateFormat.format(at),
                                  details,
                                })}
                                className={`flex h-full flex-col justify-center rounded-md border px-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring ${slotStyles[state]}`}
                              >
                                <Text.span variant="label-sm">{id}</Text.span>
                                <Text.span variant="label-sm">{details}</Text.span>
                              </Link>
                            </Timeline.Interval>
                          );
                        })}
                      </Timeline.Row>
                    ))}
                  </Fragment>
                );
              })}
            </Timeline.Viewport>
          </Timeline.Root>
          {visible.length === 0 && (
            <Alert.Root variant="info">
              <Alert.Title>{t("noDeliveries")}</Alert.Title>
            </Alert.Root>
          )}
        </Card.Content>
      </Card.Root>
    </section>
  );
}
