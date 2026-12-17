import { useState } from "react";
import { Alert, Button, Text, alertVariants } from "@tailor-platform/app-shell";

export function BasicUsage() {
  return (
    <Alert.Root variant="success">
      <Alert.Title>Saved</Alert.Title>
      <Alert.Description>3 line items updated on ORD-1024.</Alert.Description>
    </Alert.Root>
  );
}

export function Variants() {
  return (
    <div className="flex flex-col gap-3">
      <Alert.Root variant="neutral">
        <Alert.Title>Closed</Alert.Title>
        <Alert.Description>Closed on 2 Dec by Aiko Tanaka.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="success">
        <Alert.Title>Posted</Alert.Title>
        <Alert.Description>Journal entry JE-0042 created.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="warning">
        <Alert.Title>Low stock</Alert.Title>
        <Alert.Description>12 units left at Tokyo DC.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="error">
        <Alert.Title>Sync failed</Alert.Title>
        <Alert.Description>3 of 20 orders were not sent.</Alert.Description>
      </Alert.Root>
      <Alert.Root variant="info">
        <Alert.Title>Scheduled</Alert.Title>
        <Alert.Description>Next run 18 Dec, 02:00 UTC.</Alert.Description>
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

export function StylingUtility() {
  return (
    <div role="alert" className={`${alertVariants({ variant: "info" })} my-4`}>
      Custom alert container
    </div>
  );
}
