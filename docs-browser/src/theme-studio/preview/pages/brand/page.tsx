import {
  Button,
  Card,
  Layout,
  Text,
  hidden,
  pass,
  type AppShellPageProps,
  type Guard,
} from "@tailor-platform/app-shell";
import { SwatchBookIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { Offered } from "../../../studio/offered.ts";

// Everything on this page is drawn with plain elements and CSS variables, so
// it shows the generated scales and the PROPOSED brand roles directly. AppShell
// components do not read `--brand-*` today.

const NEUTRAL = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];
const STEPS = Array.from({ length: 12 }, (_, i) => i + 1);
const USE: Record<number, string> = {
  1: "page tint",
  2: "subtle bg",
  3: "surface",
  4: "surface hover",
  5: "surface active",
  6: "subtle border",
  7: "border",
  8: "strong border",
  9: "fill",
  10: "fill hover",
  11: "text",
  12: "strong text",
};

const Strip = ({ children }: { children: ReactNode }) => (
  <div className="flex overflow-hidden rounded-md border border-border">{children}</div>
);

const Cell = ({ label, sub, style }: { label: string; sub?: string; style: CSSProperties }) => (
  <div className="flex h-16 min-w-0 flex-1 flex-col justify-end p-1.5" style={style}>
    <span className="truncate text-xs font-medium">{label}</span>
    {sub && <span className="truncate text-xs opacity-80">{sub}</span>}
  </div>
);

const Sample = ({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col gap-3 rounded-md border border-border bg-card p-4">
    <div>
      <Text.p className="text-sm font-semibold">{title}</Text.p>
      <Text.p className="text-xs text-muted-foreground">{note}</Text.p>
    </div>
    {children}
  </div>
);

const row = "flex flex-wrap items-center gap-3 text-sm";
const tab = "rounded-md px-3 py-1.5 text-sm font-medium";

const BrandPage = () => (
  <Layout>
    <Layout.Header title="Brand roles" />
    <Layout.Column>
      <Card.Root>
        <Card.Header
          title="Scales"
          description="What the theme is made of. Tokens read a step; they do not hold a colour of their own."
        />
        <Card.Content>
          <div className="flex flex-col gap-4">
            <div>
              <Text.p className="mb-1 text-xs text-muted-foreground">
                Neutral, 11 steps. Same in light and dark.
              </Text.p>
              <Strip>
                {NEUTRAL.map((s, i) => (
                  <Cell
                    key={s}
                    label={s}
                    style={{
                      background: `var(--studio-neutral-${s})`,
                      color: i < 5 ? "var(--studio-neutral-950)" : "var(--studio-neutral-50)",
                    }}
                  />
                ))}
              </Strip>
            </div>
            <div>
              <Text.p className="mb-1 text-xs text-muted-foreground">
                Brand, 12 steps (--primitive-brand-*). Generated per mode from the brand colour.
              </Text.p>
              <Strip>
                {STEPS.map((n) => (
                  <Cell
                    key={n}
                    label={String(n)}
                    sub={USE[n]}
                    style={{
                      background: `var(--primitive-brand-${n})`,
                      color:
                        n >= 9 && n <= 10
                          ? "var(--primitive-brand-contrast)"
                          : n > 10
                            ? "var(--background)"
                            : "var(--primitive-brand-12)",
                    }}
                  />
                ))}
              </Strip>
            </div>
            <div>
              <Text.p className="mb-1 text-xs text-muted-foreground">
                Brand alpha steps a1 to a12, shown over the card.
              </Text.p>
              <Strip>
                {STEPS.map((n) => (
                  <Cell
                    key={n}
                    label={`a${n}`}
                    style={{
                      background: `var(--primitive-brand-a${n})`,
                      color: n >= 9 ? "var(--background)" : "var(--foreground)",
                    }}
                  />
                ))}
              </Strip>
            </div>
          </div>
        </Card.Content>
      </Card.Root>

      <Card.Root>
        <Card.Header
          title="Brand colour used as text"
          description="Today one token, --primary, is both the fill and the text. A colour that works as a fill is often too light or too dark as text. The proposed roles split the two."
        />
        <Card.Content>
          <div className="grid gap-4 lg:grid-cols-2">
            <Sample
              title="Today: text reads --primary"
              note="Links, the active tab and tinted chips all read the fill colour."
            >
              <div className={row}>
                <a
                  href="#today"
                  style={{ color: "var(--primary)" }}
                  className="underline underline-offset-4"
                >
                  View purchase order
                </a>
                <span style={{ color: "var(--primary)" }} className="font-medium">
                  12 open
                </span>
              </div>
              <div className={row}>
                <span
                  className={tab}
                  style={{
                    background: "color-mix(in oklab, var(--primary) 10%, transparent)",
                    color: "var(--primary)",
                  }}
                >
                  Active tab
                </span>
                <span className={`${tab} text-muted-foreground`}>Other tab</span>
              </div>
              <div className={row}>
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                  style={{
                    background: "color-mix(in oklab, var(--primary) 10%, transparent)",
                    color: "var(--primary)",
                  }}
                >
                  Brand chip
                </span>
                <Button size="sm">Primary</Button>
              </div>
            </Sample>
            <Sample
              title="Proposed: text reads --brand-text"
              note="Step 11 for text, alpha step 3 for the tinted surface, step 9 for the fill."
            >
              <div className={row}>
                <a
                  href="#proposed"
                  style={{ color: "var(--brand-text)" }}
                  className="underline underline-offset-4"
                >
                  View purchase order
                </a>
                <span style={{ color: "var(--brand-text)" }} className="font-medium">
                  12 open
                </span>
              </div>
              <div className={row}>
                <span
                  className={tab}
                  style={{ background: "var(--brand-surface)", color: "var(--brand-text)" }}
                >
                  Active tab
                </span>
                <span className={`${tab} text-muted-foreground`}>Other tab</span>
              </div>
              <div className={row}>
                <span
                  className="rounded-full border px-2.5 py-0.5 text-xs font-medium"
                  style={{
                    background: "var(--brand-surface)",
                    color: "var(--brand-text)",
                    borderColor: "var(--brand-border)",
                  }}
                >
                  Brand chip
                </span>
                <span
                  className="inline-flex h-8 items-center rounded-md px-3 text-sm font-medium"
                  style={{ background: "var(--brand-solid)", color: "var(--brand-contrast)" }}
                >
                  Primary
                </span>
              </div>
            </Sample>
          </div>
        </Card.Content>
      </Card.Root>

      <Card.Root>
        <Card.Header
          title="The eight brand roles"
          description="The same eight roles the status intents already have (info, success, warning, danger, neutral), read from the brand scale."
        />
        <Card.Content>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {[
              ["surface", "var(--brand-surface)", "var(--brand-text)"],
              ["surface-hover", "var(--brand-surface-hover)", "var(--brand-text)"],
              ["border", "var(--card)", "var(--brand-text)"],
              ["text", "var(--card)", "var(--brand-text)"],
              ["solid", "var(--brand-solid)", "var(--brand-contrast)"],
              ["solid-hover", "var(--brand-solid-hover)", "var(--brand-contrast)"],
              ["contrast", "var(--brand-solid)", "var(--brand-contrast)"],
              ["indicator", "var(--card)", "var(--foreground)"],
            ].map(([name, bg, fg]) => (
              <div
                key={name}
                className="flex h-16 items-center gap-2 rounded-md border px-3 text-sm font-medium"
                style={{
                  background: bg,
                  color: fg,
                  borderColor: name === "border" ? "var(--brand-border)" : "var(--border)",
                  borderWidth: name === "border" ? 2 : 1,
                }}
              >
                {name === "indicator" && (
                  <span
                    className="size-2.5 rounded-full"
                    style={{ background: "var(--brand-indicator)" }}
                  />
                )}
                --brand-{name}
              </div>
            ))}
          </div>
        </Card.Content>
      </Card.Root>
    </Layout.Column>
  </Layout>
);

// The roles on this page are proposed: AppShell does not have them. The page is in the sidebar and at its
// address only when the preview's address offers the proposed output, the same switch the studio reads.
const whenProposedOutputIsOffered: Guard = ({ context }) =>
  (context.offered as Offered | undefined)?.has("proposed-output") ? pass() : hidden();

BrandPage.appShellPageProps = {
  meta: { title: "Brand roles", icon: <SwatchBookIcon /> },
  guards: [whenProposedOutputIsOffered],
} satisfies AppShellPageProps;

export default BrandPage;
