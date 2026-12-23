import { useId, useRef, useState } from "react";
import {
  Attachment,
  Autocomplete,
  Button,
  Combobox,
  Field,
  Fieldset,
  Form,
  Select,
  Text,
  useAttachment,
} from "@tailor-platform/app-shell";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

export function BasicUsage() {
  const [submitted, setSubmitted] = useState<{ email: string } | null>(null);

  return (
    <Form<{ email: string }>
      noValidate
      className="max-w-sm space-y-4"
      onFormSubmit={(values) => setSubmitted(values)}
    >
      <Field.Root name="email">
        <Field.Label>Email</Field.Label>
        <Field.Control type="email" required />
        <Field.Description>Must end in @example.com.</Field.Description>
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

export function ExternalErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedUrl, setSavedUrl] = useState<string | null>(null);

  function handleSubmit(values: { url: string }) {
    // Simulate an API validation response without sending a request.
    if (values.url === "https://taken.example.com") {
      setErrors({ url: "This homepage is already registered." });
      setSavedUrl(null);
      return;
    }

    setErrors({});
    setSavedUrl(values.url);
  }

  return (
    <Form<{ url: string }>
      noValidate
      errors={errors}
      onFormSubmit={handleSubmit}
      className="max-w-sm space-y-4"
    >
      <Field.Root name="url">
        <Field.Label>Homepage</Field.Label>
        <Field.Control type="url" required defaultValue="https://taken.example.com" />
        <Field.Description>Try another URL after the simulated server rejection.</Field.Description>
        <Field.Error />
      </Field.Root>
      <Button type="submit">Save homepage</Button>
      <Text.p role="status">
        {savedUrl ? `Saved homepage: ${savedUrl}` : "No homepage saved yet."}
      </Text.p>
    </Form>
  );
}

export function ProgrammaticValidation() {
  const actions = useRef<{ validate: () => void }>(null);

  return (
    <div className="max-w-sm space-y-4">
      <Form noValidate actionsRef={actions}>
        <Field.Root name="name">
          <Field.Label>Name</Field.Label>
          <Field.Control required />
          <Field.Error match="valueMissing">Name is required.</Field.Error>
        </Field.Root>
      </Form>
      <Button type="button" variant="outline" onClick={() => actions.current?.validate()}>
        Check
      </Button>
    </div>
  );
}

export function WithSelect() {
  const [submitted, setSubmitted] = useState<{ country: string } | null>(null);

  return (
    <Form<{ country: string }>
      noValidate
      className="max-w-sm space-y-4"
      onFormSubmit={(values) => setSubmitted(values)}
    >
      <Field.Root name="country">
        <Field.Label>Country</Field.Label>
        <Select items={["Japan", "United States"]} placeholder="Select a country" required />
        {/* Select takes its label and submitted name from the surrounding Field.Root. */}
        <Field.Error match="valueMissing">Please select a country.</Field.Error>
      </Field.Root>
      <Button type="submit">Submit country</Button>
      <pre role="status" className="overflow-x-auto text-sm">
        {submitted ? JSON.stringify(submitted, null, 2) : "No country submitted yet."}
      </pre>
    </Form>
  );
}

export function SubmittedValues() {
  const [warehouses] = useState([
    { id: 1, name: "Tokyo warehouse" },
    { id: 2, name: "Osaka warehouse" },
  ]);
  const [submitted, setSubmitted] = useState<{ warehouse: string } | null>(null);

  return (
    <Form<{ warehouse: string }>
      noValidate
      className="max-w-sm space-y-4"
      onFormSubmit={(values) => setSubmitted(values)}
    >
      <Field.Root name="warehouse">
        <Field.Label>Warehouse</Field.Label>
        <Combobox
          items={warehouses}
          mapItem={(warehouse) => ({ label: warehouse.name, key: String(warehouse.id) })}
          // The name is displayed; itemToStringValue submits the ID.
          itemToStringValue={(warehouse) => String(warehouse.id)}
          placeholder="Select a warehouse"
          required
        />
        <Field.Error match="valueMissing">Please select a warehouse.</Field.Error>
      </Field.Root>
      <Button type="submit">Submit warehouse</Button>
      <pre role="status" className="overflow-x-auto text-sm">
        {submitted ? JSON.stringify(submitted, null, 2) : "No warehouse submitted yet."}
      </pre>
    </Form>
  );
}

export function ExternalSubmit() {
  const formId = useId();
  const [submitted, setSubmitted] = useState<{ productName: string } | null>(null);

  return (
    <div className="max-w-sm space-y-4">
      <Button type="submit" form={formId}>
        Save product
      </Button>
      <Form<{ productName: string }>
        id={formId}
        noValidate
        onFormSubmit={(values) => setSubmitted(values)}
      >
        <Field.Root name="productName">
          <Field.Label>Product name</Field.Label>
          <Field.Control required />
          <Field.Error match="valueMissing">Product name is required.</Field.Error>
        </Field.Root>
      </Form>
      <pre role="status" className="overflow-x-auto text-sm">
        {submitted ? JSON.stringify(submitted, null, 2) : "No product submitted yet."}
      </pre>
    </div>
  );
}

export function CustomValidation() {
  return (
    <Field.Root name="password" validationMode="onChange">
      <Field.Label>Password</Field.Label>
      <Field.Control type="password" required minLength={8} />
      <Field.Validity>
        {(state) => (
          <ul>
            <li>{state.validity.valueMissing ? "❌" : "✅"} Required</li>
            <li>{state.validity.tooShort ? "❌" : "✅"} At least 8 characters</li>
          </ul>
        )}
      </Field.Validity>
    </Field.Root>
  );
}

export function DropdownValidation() {
  const fruits = ["Apple", "Cherry", "Mango"];
  const [submitted, setSubmitted] = useState(false);

  return (
    <Form className="max-w-sm space-y-3" onFormSubmit={() => setSubmitted(true)}>
      <Field.Root
        name="favorite"
        validationMode="onChange"
        validate={(value) => (value === "Mango" ? null : "Choose Mango.")}
      >
        <Field.Label>Favorite fruit</Field.Label>
        <Select items={fruits} placeholder="Choose a fruit" />
        <Field.Error />
      </Field.Root>
      <Field.Root
        name="fruits"
        validationMode="onChange"
        validate={(value) =>
          Array.isArray(value) && value.length ? null : "Select at least one fruit."
        }
      >
        <Field.Label>Fruit basket</Field.Label>
        <Combobox items={fruits} multiple placeholder="Select fruits" />
        <Field.Error />
      </Field.Root>
      <Field.Root
        name="keyword"
        validationMode="onChange"
        validate={(value) => (value === "Cherry" ? null : "Enter Cherry.")}
      >
        <Field.Label>Confirmation keyword</Field.Label>
        <Autocomplete items={fruits} placeholder="Type Cherry" />
        <Field.Error />
      </Field.Root>
      <Button type="submit">Save basket</Button>
      <Text.p role="status">
        {submitted ? "Basket saved (demo)." : "No basket submitted yet."}
      </Text.p>
    </Form>
  );
}

export function WithAttachment() {
  const { props } = useAttachment({ accept: "image/*,.pdf" });
  const [submission, setSubmission] = useState<{ note: string; files: string[] } | null>(null);

  return (
    <Form<{ note: string }>
      className="max-w-lg space-y-3"
      onFormSubmit={({ note }) =>
        setSubmission({ note, files: props.items.map((item) => item.fileName) })
      }
    >
      <Field.Root name="note">
        <Field.Label>Packing instructions</Field.Label>
        <Field.Control />
      </Field.Root>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Supporting documents</legend>
        <Attachment {...props} uploadLabel="Add files" uploadHint="Choose images or PDFs." />
      </fieldset>
      <Button type="submit">Review order payload</Button>
      {submission && (
        <pre role="status" className="overflow-x-auto text-sm">
          {JSON.stringify(submission, null, 2)}
        </pre>
      )}
    </Form>
  );
}

export function ZodForm() {
  const schema = z.object({
    email: z.email({ error: "Enter a valid email address." }),
    age: z
      .string()
      .transform((value) => (value === "" ? undefined : Number(value)))
      .pipe(z.number({ error: "Enter your age." }).int().min(18, "You must be at least 18.")),
  });
  const [submitted, setSubmitted] = useState<z.output<typeof schema> | null>(null);
  const { control, handleSubmit, reset } = useForm<
    z.input<typeof schema>,
    unknown,
    z.output<typeof schema>
  >({
    resolver: zodResolver(schema),
    defaultValues: { email: "", age: "" },
    mode: "onChange",
  });

  return (
    <Form noValidate className="max-w-sm space-y-3" onSubmit={handleSubmit(setSubmitted)}>
      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <Field.Root {...fieldState}>
            <Field.Label>Email</Field.Label>
            <Field.Control {...field} inputMode="email" autoComplete="email" />
            <Field.Error match={fieldState.invalid}>{fieldState.error?.message}</Field.Error>
          </Field.Root>
        )}
      />
      <Controller
        control={control}
        name="age"
        render={({ field, fieldState }) => (
          <Field.Root {...fieldState}>
            <Field.Label>Age</Field.Label>
            <Field.Control {...field} type="number" step="any" />
            <Field.Error match={fieldState.invalid}>{fieldState.error?.message}</Field.Error>
          </Field.Root>
        )}
      />
      <div className="flex gap-2">
        <Button type="submit">Submit</Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            reset();
            setSubmitted(null);
          }}
        >
          Reset
        </Button>
      </div>
      <pre role="status" className="overflow-x-auto text-sm">
        {submitted ? JSON.stringify(submitted, null, 2) : "No values submitted yet."}
      </pre>
    </Form>
  );
}

export function BillingFieldset() {
  return (
    <Fieldset.Root>
      <Fieldset.Legend>Billing details</Fieldset.Legend>
      <Field.Root name="company">
        <Field.Label>Company</Field.Label>
        <Field.Control />
      </Field.Root>
      <Field.Root name="taxId">
        <Field.Label>Tax ID</Field.Label>
        <Field.Control />
      </Field.Root>
    </Fieldset.Root>
  );
}

export function AddressFieldsets() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Fieldset.Root className="space-y-2">
        <Fieldset.Legend>Shipping address</Fieldset.Legend>
        <Field.Root name="shippingPostalCode">
          <Field.Label>Postal code</Field.Label>
          <Field.Control autoComplete="shipping postal-code" />
        </Field.Root>
      </Fieldset.Root>
      <Fieldset.Root className="space-y-2">
        <Fieldset.Legend>Billing address</Fieldset.Legend>
        <Field.Root name="billingPostalCode">
          <Field.Label>Postal code</Field.Label>
          <Field.Control autoComplete="billing postal-code" />
        </Field.Root>
      </Fieldset.Root>
    </div>
  );
}
