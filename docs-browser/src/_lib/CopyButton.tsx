import { Button, useToast } from "@tailor-platform/app-shell";
import { CopyIcon } from "lucide-react";

export function CopyButton({ label, text }: { label: string; text: string }) {
  const toast = useToast();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-8! shrink-0"
      aria-label={label}
      title={label}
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
    </Button>
  );
}
