import { Button, useToast } from "@tailor-platform/app-shell";
import { CopyIcon } from "lucide-react";

export function CopyButton({
  label,
  text,
  showLabel = false,
}: {
  label: string;
  text: string;
  showLabel?: boolean;
}) {
  const toast = useToast();

  return (
    <Button
      type="button"
      variant={showLabel ? "outline" : "ghost"}
      size={showLabel ? "sm" : "icon"}
      className={showLabel ? undefined : "size-8! shrink-0"}
      aria-label={showLabel ? undefined : label}
      title={showLabel ? undefined : label}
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
      {showLabel && label}
    </Button>
  );
}
