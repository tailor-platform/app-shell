import { Button, Field, Form, Select, Sheet, Textarea } from "@tailor-platform/app-shell";

const TERMS = ["Net 15", "Net 30", "Net 45", "Due on receipt"];
const SHIP_VIA = ["Sea freight", "Air freight", "Courier"];

type Props = { open: boolean; onOpenChange: (open: boolean) => void; orderId: string };

export const EditSheet = ({ open, onOpenChange, orderId }: Props) => (
  <Sheet.Root side="right" open={open} onOpenChange={onOpenChange}>
    <Sheet.Content size="md">
      <Sheet.Header>
        <Sheet.Title>Edit {orderId}</Sheet.Title>
        <Sheet.Description>Changes are saved to the draft revision.</Sheet.Description>
      </Sheet.Header>
      <Form
        id="edit-order-form"
        noValidate
        className="flex flex-1 flex-col gap-5 overflow-y-auto p-4"
        onFormSubmit={() => onOpenChange(false)}
      >
        {/* The invalid state is forced so the error styling is always visible. */}
        <Field.Root name="supplierRef" invalid>
          <Field.Label>Supplier reference</Field.Label>
          <Field.Control placeholder="e.g. SO-88213" />
          <Field.Description>The number on the supplier's confirmation.</Field.Description>
          <Field.Error match>Supplier reference is required.</Field.Error>
        </Field.Root>
        <Field.Root name="expected">
          <Field.Label>Expected delivery</Field.Label>
          <Field.Control type="date" defaultValue="2026-11-27" />
        </Field.Root>
        <Field.Root name="terms">
          <Field.Label>Payment terms</Field.Label>
          <Select
            className="w-full"
            items={TERMS}
            defaultValue="Net 30"
            placeholder="Select terms"
          />
        </Field.Root>
        <Field.Root name="shipVia">
          <Field.Label>Ship via</Field.Label>
          <Select
            className="w-full"
            items={SHIP_VIA}
            defaultValue="Sea freight"
            placeholder="Select a method"
          />
        </Field.Root>
        <Field.Root name="note">
          <Field.Label>Internal note</Field.Label>
          <Textarea
            rows={4}
            defaultValue="Supplier asked to split the fabric delivery into two shipments."
          />
          <Field.Description>Only visible to your team.</Field.Description>
        </Field.Root>
        <Field.Root name="locked" disabled>
          <Field.Label>Currency</Field.Label>
          <Field.Control defaultValue="USD" />
          <Field.Description>Locked after approval.</Field.Description>
        </Field.Root>
      </Form>
      <Sheet.Footer>
        <Button type="submit" form="edit-order-form">
          Save changes
        </Button>
        <Button variant="ghost" onClick={() => onOpenChange(false)}>
          Discard
        </Button>
      </Sheet.Footer>
    </Sheet.Content>
  </Sheet.Root>
);
