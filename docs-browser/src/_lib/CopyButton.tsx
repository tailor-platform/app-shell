import { Button, Tooltip, useToast } from "@tailor-platform/app-shell";
import { CopyIcon } from "lucide-react";

export function CopyButton({
  label,
  text,
  buttonLabel,
}: {
  label: string;
  text: string;
  buttonLabel?: string;
}) {
  const toast = useToast();

  const button = (
    <Button
      type="button"
      variant={buttonLabel ? "outline" : "ghost"}
      size={buttonLabel ? "sm" : "icon"}
      className={buttonLabel ? undefined : "size-8! shrink-0"}
      aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast.success("Copied to clipboard");
        } catch {
          toast.error("Could not copy to clipboard");
        }
      }}
    >
      <CopyIcon aria-hidden="true" />
      {buttonLabel}
    </Button>
  );

  return buttonLabel ? (
    button
  ) : (
    <Tooltip.Root>
      <Tooltip.Trigger render={button} />
      <Tooltip.Content>Copy this code</Tooltip.Content>
    </Tooltip.Root>
  );
}
