import { useState } from "react";
import { Button, Field, Form, Input, Text } from "@tailor-platform/app-shell";

export function BasicUsage() {
  return <Input placeholder="Enter your name" />;
}

export function TextInput() {
  return <Input type="text" aria-label="Name" placeholder="Enter your name" />;
}

export function EmailInput() {
  return <Input type="email" aria-label="Email" placeholder="you@example.com" />;
}

export function NumberInput() {
  return <Input type="number" aria-label="Quantity" placeholder="0" min={0} max={100} />;
}

export function DisabledInput() {
  return <Input aria-label="Unavailable value" value="Read-only value" disabled />;
}

export function InAField() {
  const [submitted, setSubmitted] = useState<{ email: string } | null>(null);

  return (
    <Form<{ email: string }>
      className="max-w-sm space-y-4"
      onFormSubmit={(values) => setSubmitted(values)}
    >
      <Field.Root name="email">
        <Field.Label>Email</Field.Label>
        <Input type="email" required placeholder="you@example.com" />
        <Field.Description>We send the receipt here.</Field.Description>
        <Field.Error match="valueMissing">Email is required.</Field.Error>
        <Field.Error match="typeMismatch">Enter a valid email address.</Field.Error>
      </Field.Root>
      <Button type="submit">Save</Button>
      <Text.p role="status">
        {submitted ? `Submitted email: ${submitted.email}` : "No email submitted yet."}
      </Text.p>
    </Form>
  );
}
