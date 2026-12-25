import { InfoIcon } from "lucide-react";
import { cn } from "../../lib/utils";
import { Tooltip } from "../tooltip";

/**
 * The info button beside a field label that shows `meta.tooltip`. Shared by
 * DescriptionCard and DataCard, so one `fields` array looks the same in both.
 */
export function LabelTooltip({
  label,
  tooltip,
  className,
}: {
  label: string;
  tooltip: string;
  className?: string;
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <button
            type="button"
            data-slot="label-tooltip"
            aria-label={`${label}: ${tooltip}`}
            className={cn(
              "astw:inline-flex astw:size-4 astw:shrink-0 astw:items-center astw:justify-center astw:rounded-sm astw:text-muted-foreground astw:hover:text-foreground",
              className,
            )}
          />
        }
      >
        <InfoIcon className="astw:size-3.5" aria-hidden="true" />
      </Tooltip.Trigger>
      <Tooltip.Content position={{ side: "top" }}>{tooltip}</Tooltip.Content>
    </Tooltip.Root>
  );
}
