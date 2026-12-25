import { Card, Text } from "@tailor-platform/app-shell";

const roles = [
  { variant: "heading-lg", sample: "Purchase orders" },
  { variant: "heading-md", sample: "Line items" },
  { variant: "heading-sm", sample: "Shipping address" },
  { variant: "body-md", sample: "Orders sent to suppliers this month." },
  {
    variant: "body-md-relaxed",
    sample: "Relaxed body text for long descriptions such as supplier terms or delivery notes.",
  },
  { variant: "body-sm", sample: "Updated 2 hours ago by Avery Brooks" },
  {
    variant: "body-sm-relaxed",
    sample: "Relaxed small text for footnotes and audit remarks on a document.",
  },
  { variant: "label-md", sample: "Total amount" },
  { variant: "label-sm", sample: "Draft" },
  { variant: "code-sm", sample: "PO-2026-0412" },
] as const;

export function TypographySection() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card.Root>
        <Card.Header
          title="Typography roles"
          description="Every Text variant on the card surface"
        />
        <Card.Content>
          <div className="flex flex-col gap-3">
            {roles.map((role) => (
              <div
                key={role.variant}
                className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4"
              >
                <Text.span variant="code-sm" className="w-36 shrink-0 text-muted-foreground">
                  {role.variant}
                </Text.span>
                <Text.div variant={role.variant}>{role.sample}</Text.div>
              </div>
            ))}
          </div>
        </Card.Content>
      </Card.Root>

      <div className="flex flex-col gap-4">
        <Card.Root>
          <Card.Header
            title="Text on card"
            description="Foreground and muted text on the card surface"
          />
          <Card.Content>
            <Text.p>
              Foreground paragraph. Purchase orders are sent to suppliers once a manager approves
              them.
            </Text.p>
            <Text.p className="mt-2 text-muted-foreground">
              Muted paragraph. Receiving staff are notified when the supplier confirms the delivery
              date.
            </Text.p>
            <Text.p variant="body-sm" className="mt-2 text-muted-foreground">
              Small muted caption with an{" "}
              <Text.span variant="code-sm" className="rounded-sm bg-muted px-1 text-foreground">
                inline-code
              </Text.span>{" "}
              chip.
            </Text.p>
          </Card.Content>
        </Card.Root>

        <div className="rounded-lg border border-border bg-muted p-6 text-foreground">
          <Text.h3 variant="heading-sm">Text on muted background</Text.h3>
          <Text.p className="mt-2">
            Foreground paragraph on the muted surface, as used for notes and empty states.
          </Text.p>
          <Text.p className="mt-2 text-muted-foreground">
            Muted paragraph on the muted surface. This pair is the lowest-contrast text in most
            themes.
          </Text.p>
        </div>

        <div className="rounded-lg border border-border bg-primary p-6 text-primary-foreground">
          <Text.h3 variant="heading-sm">Text on primary</Text.h3>
          <Text.p className="mt-2">Primary foreground paragraph on the primary colour.</Text.p>
        </div>
      </div>
    </div>
  );
}
