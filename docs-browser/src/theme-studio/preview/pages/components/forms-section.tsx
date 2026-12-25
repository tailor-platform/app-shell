import { Button, Field, Fieldset, Form, Input, Textarea } from "@tailor-platform/app-shell";
import { Group, Section } from "./group.tsx";

export const TextFieldsSection = () => (
  <Section title="Text fields" description="Input, Textarea, Field, Fieldset and Form">
    <Group name="Input" note="standalone, default and with value" className="flex flex-col gap-2">
      <Input aria-label="Search" placeholder="Search purchase orders" />
      <Input aria-label="Supplier" defaultValue="Hoshino Steel Works" />
    </Group>
    <Form noValidate className="flex flex-col gap-6" onFormSubmit={() => undefined}>
      <Group
        name="Field · Input"
        note="default / description / invalid / disabled / read-only"
        className="flex flex-col gap-4"
      >
        <Field.Root name="poNumber">
          <Field.Label>PO number</Field.Label>
          <Field.Control placeholder="PO-2044" />
        </Field.Root>
        <Field.Root name="contact">
          <Field.Label>Supplier contact</Field.Label>
          <Field.Control type="email" defaultValue="sales@hoshino-steel.example" />
          <Field.Description>Order confirmations are sent to this address.</Field.Description>
        </Field.Root>
        <Field.Root name="amount" invalid>
          <Field.Label>Order amount (JPY)</Field.Label>
          <Field.Control defaultValue="-1,200" />
          <Field.Error match>Amount must be greater than zero.</Field.Error>
        </Field.Root>
        <Field.Root name="currency" disabled>
          <Field.Label>Currency</Field.Label>
          <Field.Control defaultValue="JPY" />
          <Field.Description>Fixed by the supplier contract.</Field.Description>
        </Field.Root>
        <Field.Root name="createdBy">
          <Field.Label>Created by</Field.Label>
          <Field.Control defaultValue="Aiko Tanaka" readOnly />
        </Field.Root>
      </Group>
      <Group
        name="Field · Textarea"
        note="default / invalid / disabled / read-only"
        className="flex flex-col gap-4"
      >
        <Field.Root name="note">
          <Field.Label>Internal note</Field.Label>
          <Textarea
            rows={3}
            defaultValue="Ask the supplier to split the shipment into two pallets."
          />
          <Field.Description>Visible to the purchasing team only.</Field.Description>
        </Field.Root>
        <Field.Root name="reason" invalid>
          <Field.Label>Rejection reason</Field.Label>
          <Textarea rows={2} placeholder="Explain why the order is rejected" />
          <Field.Error match>A reason is required to reject an order.</Field.Error>
        </Field.Root>
        <Field.Root name="locked" disabled>
          <Field.Label>Archived note</Field.Label>
          <Textarea rows={2} defaultValue="Closed on 2 Nov." />
        </Field.Root>
        <Field.Root name="memo">
          <Field.Label>Audit memo</Field.Label>
          <Textarea rows={2} readOnly defaultValue="Approved by Ben Carter on 18 Nov." />
        </Field.Root>
      </Group>
      <Group
        name="Fieldset"
        note="Fieldset.Root + Legend, with form buttons"
        className="flex flex-col gap-4"
      >
        <Fieldset.Root className="flex flex-col gap-3">
          <Fieldset.Legend>Billing details</Fieldset.Legend>
          <Field.Root name="company">
            <Field.Label>Company</Field.Label>
            <Field.Control defaultValue="Acme Trading Co." />
          </Field.Root>
          <Field.Root name="taxId">
            <Field.Label>Tax ID</Field.Label>
            <Field.Control placeholder="T1234567890123" />
          </Field.Root>
        </Fieldset.Root>
        <div className="flex gap-2">
          <Button type="submit">Save changes</Button>
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </div>
      </Group>
    </Form>
  </Section>
);
