import { Card } from "@tailor-platform/app-shell";
import type { ReactNode } from "react";

/** A card section of the gallery. */
export const Section = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) => (
  <Card.Root className="min-w-0">
    <Card.Header title={title} description={description} />
    <Card.Content className="flex flex-col gap-6">{children}</Card.Content>
  </Card.Root>
);

/** One group of samples with the component name as a caption underneath. */
export const Group = ({
  name,
  note,
  children,
  className = "flex flex-wrap items-center gap-2",
}: {
  name: string;
  note?: string;
  children: ReactNode;
  className?: string;
}) => (
  <div className="flex min-w-0 flex-col gap-2">
    <div className={className}>{children}</div>
    <p className="text-xs text-muted-foreground">
      <span className="font-mono font-medium">{name}</span>
      {note ? <span> · {note}</span> : null}
    </p>
  </div>
);

/** Small label above a row inside a group. */
export const RowLabel = ({ children }: { children: ReactNode }) => (
  <p className="w-full text-xs text-muted-foreground">{children}</p>
);
