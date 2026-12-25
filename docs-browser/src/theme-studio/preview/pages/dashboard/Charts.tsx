import { Card } from "@tailor-platform/app-shell";
import { months, orderSeries, spendByCategory, trendSeries } from "./data.ts";

const tick = "fill-current text-muted-foreground";
const swatch = (key: string) => ({ background: `var(--${key})` });

const Legend = ({ items }: { items: { key: string; label: string }[] }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-foreground">
    {items.map((item) => (
      <li key={item.label} className="flex items-center gap-2">
        <span className="size-2.5 shrink-0 rounded-sm" style={swatch(item.key)} />
        {item.label}
      </li>
    ))}
  </ul>
);

export const OrdersBarChart = () => {
  const W = 360,
    H = 220,
    left = 30,
    bottom = 24,
    top = 18;
  const max = 400;
  const plotH = H - bottom - top;
  const step = (W - left - 8) / months.length;
  const barW = step * 0.58;
  const y = (v: number) => top + plotH - (v / max) * plotH;
  return (
    <Card.Root>
      <Card.Header title="Orders by category" description="Monthly purchase orders, stacked" />
      <Card.Content className="space-y-3">
        <Legend
          items={orderSeries.map((s) => ({
            key: s.key,
            label: `${s.name} · ${s.values.reduce((a, b) => a + b, 0)}`,
          }))}
        />
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          role="img"
          aria-label="Monthly orders by category, stacked bars"
        >
          {[0, 100, 200, 300, 400].map((g) => (
            <g key={g}>
              <line
                x1={left}
                x2={W - 8}
                y1={y(g)}
                y2={y(g)}
                className="stroke-border"
                strokeWidth={1}
              />
              <text x={left - 6} y={y(g) + 3} textAnchor="end" fontSize={12} className={tick}>
                {g}
              </text>
            </g>
          ))}
          {months.map((m, i) => {
            const x = left + step * i + (step - barW) / 2;
            let acc = 0;
            const total = orderSeries.reduce((a, s) => a + s.values[i], 0);
            return (
              <g key={m}>
                {orderSeries.map((s) => {
                  const v = s.values[i];
                  const rect = (
                    <rect
                      key={s.key}
                      x={x}
                      y={y(acc + v)}
                      width={barW}
                      height={y(acc) - y(acc + v) - 1}
                      rx={1.5}
                      style={{ fill: `var(--${s.key})` }}
                    />
                  );
                  acc += v;
                  return rect;
                })}
                <text
                  x={x + barW / 2}
                  y={y(total) - 5}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  className="fill-current text-foreground"
                >
                  {total}
                </text>
                <text x={x + barW / 2} y={H - 8} textAnchor="middle" fontSize={12} className={tick}>
                  {m}
                </text>
              </g>
            );
          })}
        </svg>
      </Card.Content>
    </Card.Root>
  );
};

export const TrendLineChart = () => {
  const W = 360,
    H = 220,
    left = 34,
    right = 54,
    bottom = 24,
    top = 14;
  const min = 250,
    max = 550;
  const plotH = H - bottom - top;
  const step = (W - left - right) / (months.length - 1);
  const x = (i: number) => left + step * i;
  const y = (v: number) => top + plotH - ((v - min) / (max - min)) * plotH;
  return (
    <Card.Root>
      <Card.Header
        title="Revenue vs purchase cost"
        description="Last 6 months, in thousands of USD"
      />
      <Card.Content className="space-y-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-foreground">
          {trendSeries.map((s) => (
            <li key={s.name} className="flex items-center gap-2">
              <svg width="22" height="8" aria-hidden>
                <line
                  x1="0"
                  x2="22"
                  y1="4"
                  y2="4"
                  strokeWidth={2.5}
                  strokeDasharray={s.dashed ? "5 3" : undefined}
                  style={{ stroke: `var(--${s.key})` }}
                />
              </svg>
              {s.name} · {s.values[s.values.length - 1]}k
            </li>
          ))}
        </ul>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          role="img"
          aria-label="Revenue and purchase cost line chart"
        >
          {[250, 350, 450, 550].map((g) => (
            <g key={g}>
              <line
                x1={left}
                x2={W - right + 6}
                y1={y(g)}
                y2={y(g)}
                className="stroke-border"
                strokeWidth={1}
              />
              <text x={left - 6} y={y(g) + 3} textAnchor="end" fontSize={12} className={tick}>
                {g}
              </text>
            </g>
          ))}
          {months.map((m, i) => (
            <text key={m} x={x(i)} y={H - 8} textAnchor="middle" fontSize={12} className={tick}>
              {m}
            </text>
          ))}
          {trendSeries.map((s) => {
            const last = s.values.length - 1;
            return (
              <g key={s.name} style={{ stroke: `var(--${s.key})`, fill: `var(--${s.key})` }}>
                <polyline
                  fill="none"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  strokeDasharray={s.dashed ? "5 3" : undefined}
                  points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
                />
                {s.values.map((v, i) =>
                  s.dashed ? (
                    <rect key={i} x={x(i) - 3} y={y(v) - 3} width={6} height={6} stroke="none" />
                  ) : (
                    <circle key={i} cx={x(i)} cy={y(v)} r={3.5} stroke="none" />
                  ),
                )}
                <text
                  x={x(last) + 8}
                  y={y(s.values[last]) + 3}
                  fontSize={12}
                  fontWeight={600}
                  stroke="none"
                  className="fill-current text-foreground"
                >
                  {s.values[last]}k
                </text>
              </g>
            );
          })}
        </svg>
      </Card.Content>
    </Card.Root>
  );
};

export const SpendDonut = () => {
  const R = 52,
    C = 2 * Math.PI * R;
  const total = spendByCategory.reduce((a, s) => a + s.value, 0);
  let offset = 0;
  return (
    <Card.Root>
      <Card.Header title="Spend by category" description="Share of purchase spend this month" />
      <Card.Content>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <svg
            viewBox="0 0 140 140"
            className="size-36 shrink-0"
            role="img"
            aria-label="Spend by category donut chart"
          >
            <g transform="rotate(-90 70 70)">
              {spendByCategory.map((s) => {
                const len = (s.value / total) * C;
                const circle = (
                  <circle
                    key={s.key}
                    cx={70}
                    cy={70}
                    r={R}
                    fill="none"
                    strokeWidth={22}
                    strokeDasharray={`${len} ${C - len}`}
                    strokeDashoffset={-offset}
                    style={{ stroke: `var(--${s.key})` }}
                  />
                );
                offset += len;
                return circle;
              })}
            </g>
            <text
              x={70}
              y={68}
              textAnchor="middle"
              fontSize={18}
              fontWeight={700}
              className="fill-current text-foreground"
            >
              $1.2M
            </text>
            <text x={70} y={83} textAnchor="middle" fontSize={9} className={tick}>
              total spend
            </text>
          </svg>
          <ul className="min-w-40 flex-1 space-y-1.5 text-sm">
            {spendByCategory.map((s) => (
              <li key={s.key} className="flex items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-sm" style={swatch(s.key)} />
                <span className="text-foreground">{s.name}</span>
                <span className="text-xs text-muted-foreground">{s.key}</span>
                <span className="ml-auto font-medium tabular-nums text-foreground">{s.value}%</span>
              </li>
            ))}
          </ul>
        </div>
      </Card.Content>
    </Card.Root>
  );
};
