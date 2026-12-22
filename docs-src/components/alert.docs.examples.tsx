import { useState } from "react";
import { Alert, Button, Text, alertVariants } from "@tailor-platform/app-shell";

export function BasicUsage() {
  return (
    <Alert.Root variant="success">
      <Alert.Title>Saved</Alert.Title>
      <Alert.Description>Your changes have been saved.</Alert.Description>
    </Alert.Root>
  );
}

export function Variants() {
  return (
    <div className="flex flex-col gap-3">
      <Alert.Root variant="neutral">
        <Alert.Title>Note</Alert.Title>
        <Alert.Description>General information.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="success">
        <Alert.Title>Success</Alert.Title>
        <Alert.Description>Operation completed successfully.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="warning">
        <Alert.Title>Warning</Alert.Title>
        <Alert.Description>Proceed with caution.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="danger">
        <Alert.Title>Error</Alert.Title>
        <Alert.Description>Something went wrong.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="info">
        <Alert.Title>Info</Alert.Title>
        <Alert.Description>Here is some useful information.</Alert.Description>
      </Alert.Root>
    </div>
  );
}

export function WithAction() {
  return (
    <Alert.Root
      variant="warning"
      action={
        <Button size="sm" variant="outline">
          Review
        </Button>
      }
    >
      <Alert.Title>Review Required</Alert.Title>
      <Alert.Description>This record has pending changes that need review.</Alert.Description>
    </Alert.Root>
  );
}

export function DismissibleAlert() {
  const [dismissed, setDismissed] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      {dismissed ? (
        <Button variant="outline" onClick={() => setDismissed(false)}>
          Show alert again
        </Button>
      ) : (
        <Alert.Root variant="info" dismissible onDismiss={() => setDismissed(true)}>
          <Alert.Title>New Feature Available</Alert.Title>
          <Alert.Description>Check out the new dashboard layout in Settings.</Alert.Description>
        </Alert.Root>
      )}
      <Text.p role="status">
        {dismissed ? "Alert dismissed." : "Use the close button to dismiss this alert."}
      </Text.p>
    </div>
  );
}

export function WarningWithAction() {
  const [requested, setRequested] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <Alert.Root
        variant="warning"
        action={
          <Button size="sm" variant="outline" onClick={() => setRequested(true)}>
            Update Billing
          </Button>
        }
      >
        <Alert.Title>Payment Method Expiring</Alert.Title>
        <Alert.Description>
          Your credit card on file expires at the end of this month.
        </Alert.Description>
      </Alert.Root>
      <Text.p role="status">
        {requested
          ? "Billing settings would open here."
          : "Click Update Billing to try the action."}
      </Text.p>
    </div>
  );
}

export function LegacyTokenComparison() {
  const legacyClasses = {
    neutral: [
      "bg-alert-neutral-background text-alert-neutral-foreground border-alert-neutral-border",
      "text-alert-neutral-foreground-muted",
    ],
    info: [
      "bg-alert-info-background text-alert-info-foreground border-alert-info-border",
      "text-alert-info-foreground-muted",
    ],
    success: [
      "bg-alert-success-background text-alert-success-foreground border-alert-success-border",
      "text-alert-success-foreground-muted",
    ],
    warning: [
      "bg-alert-warning-background text-alert-warning-foreground border-alert-warning-border",
      "text-alert-warning-foreground-muted",
    ],
    error: [
      "bg-alert-error-background text-alert-error-foreground border-alert-error-border",
      "text-alert-error-foreground-muted",
    ],
  } as const;

  return (
    <div className="space-y-3">
      {(["neutral", "info", "success", "warning", "error"] as const).map((legacy) => {
        const [surface, description] = legacyClasses[legacy];
        // The deprecated utilities keep the `error` name. The Alert variant is `danger`.
        const variant = legacy === "error" ? "danger" : legacy;
        return (
          <div key={legacy} className="grid gap-2 sm:grid-cols-2">
            <div className={`rounded-lg border p-3 ${surface}`}>
              <Text.p className="font-medium capitalize">{legacy}</Text.p>
              <Text.p className={`text-sm ${description}`}>Legacy utilities (deprecated)</Text.p>
            </div>
            <Alert.Root variant={variant}>
              <Alert.Title className="capitalize">{variant}</Alert.Title>
              <Alert.Description>Alert using semantic color roles</Alert.Description>
            </Alert.Root>
          </div>
        );
      })}
    </div>
  );
}

export function StylingUtility() {
  return (
    <div role="alert" className={`${alertVariants({ variant: "info" })} my-4`}>
      Custom alert container
    </div>
  );
}
