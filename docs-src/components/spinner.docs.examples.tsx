import { Button, Spinner, Text } from "@tailor-platform/app-shell";

export function BasicUsage() {
  return <Spinner aria-label="Loading" />;
}

export function AccessibleLoading() {
  return <Spinner size="sm" aria-label="Loading orders" />;
}

export function DecorativeLoading() {
  return (
    <Button disabled>
      <Spinner size="sm" aria-hidden />
      Saving
    </Button>
  );
}

export function SizingAndStyling() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4">
        {(["xs", "sm", "default", "lg"] as const).map((size) => (
          <span key={size} className="flex items-center gap-2">
            <Spinner size={size} />
            <Text.span variant="body-sm">{size}</Text.span>
          </span>
        ))}
        <span className="flex items-center gap-2">
          <Spinner width={24} height={24} />
          <Text.span variant="body-sm">24 px</Text.span>
        </span>
      </div>
      <div className="flex flex-wrap gap-4">
        <span className="flex items-center gap-2 text-muted-foreground">
          <Spinner /> Muted
        </span>
        <span className="flex items-center gap-2 text-primary">
          <Spinner /> Primary
        </span>
        <span className="flex items-center gap-2 rounded-md bg-primary px-2 py-1 text-primary-foreground">
          <Spinner /> On primary
        </span>
      </div>
    </div>
  );
}
