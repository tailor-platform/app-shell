import { Field, Textarea } from "@tailor-platform/app-shell";

export function BasicUsage() {
  return <Textarea aria-label="Note" />;
}

export function Height() {
  return <Textarea aria-label="Incident log" rows={8} />;
}

export function Disabled() {
  return <Textarea aria-label="Unavailable note" value="Read-only value" disabled />;
}

export function WithField() {
  return (
    <Field.Root name="description">
      <Field.Label>Description</Field.Label>
      <Textarea />
      <Field.Description>Optional — visible to the whole team.</Field.Description>
    </Field.Root>
  );
}
