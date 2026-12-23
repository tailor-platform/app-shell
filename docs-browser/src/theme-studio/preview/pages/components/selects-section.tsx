import { Autocomplete, Checkbox, Combobox, Field, Select } from "@tailor-platform/app-shell";
import { buyers, incoterms, products, supplierGroups, suppliers, warehouses } from "./data.ts";
import { Group, Section } from "./group.tsx";

export const SelectsSection = () => (
  <Section title="Selection" description="Select, Combobox and Autocomplete">
    <Group
      name="Select"
      note="value / multiple / invalid / disabled"
      className="flex flex-col gap-4"
    >
      <Field.Root name="warehouse">
        <Field.Label>Warehouse</Field.Label>
        <Select items={warehouses} defaultValue="Tokyo main warehouse" />
      </Field.Root>
      <Field.Root name="buyers">
        <Field.Label>Approvers</Field.Label>
        <Select items={buyers} multiple defaultValue={["Aiko Tanaka", "Ben Carter"]} />
      </Field.Root>
      <Field.Root name="terms" invalid>
        <Field.Label>Trade terms</Field.Label>
        <Select items={incoterms} placeholder="Select trade terms" />
        <Field.Error match>Trade terms are required.</Field.Error>
      </Field.Root>
      <Field.Root name="locked" disabled>
        <Field.Label>Payment terms</Field.Label>
        <Select items={["Net 30", "Net 60"]} defaultValue="Net 30" />
      </Field.Root>
    </Group>
    <Group
      name="Combobox"
      note="single / multiple (chips) / invalid / disabled"
      className="flex flex-col gap-4"
    >
      <Field.Root name="supplier">
        <Field.Label>Supplier</Field.Label>
        <Combobox
          items={supplierGroups}
          defaultValue="Hoshino Steel Works"
          placeholder="Search suppliers"
        />
      </Field.Root>
      <Field.Root name="products">
        <Field.Label>Products</Field.Label>
        <Combobox
          items={products}
          multiple
          defaultValue={["Steel bracket 40 mm", "Hex bolt M8 x 30"]}
          placeholder="Add products"
        />
      </Field.Root>
      <Field.Root name="backup" invalid>
        <Field.Label>Backup supplier</Field.Label>
        <Combobox items={suppliers} placeholder="Search suppliers" />
        <Field.Error match>Choose a backup supplier.</Field.Error>
      </Field.Root>
      <Field.Root name="frozen" disabled>
        <Field.Label>Carrier</Field.Label>
        <Combobox items={["Tamura Logistics"]} defaultValue="Tamura Logistics" />
      </Field.Root>
    </Group>
    <Group name="Autocomplete" note="free text with suggestions" className="flex flex-col gap-4">
      <Field.Root name="sku">
        <Field.Label>Product name</Field.Label>
        <Autocomplete items={products} defaultValue="Rubber gasket" placeholder="Type a product" />
        <Field.Description>Suggestions come from the product catalogue.</Field.Description>
      </Field.Root>
      <Field.Root name="skuInvalid" invalid>
        <Field.Label>Catalogue code</Field.Label>
        <Autocomplete items={products} defaultValue="ZZ-000" />
        <Field.Error match>This code is not in the catalogue.</Field.Error>
      </Field.Root>
    </Group>
    <Group
      name="Checkbox"
      note="unchecked / checked / indeterminate / disabled / invalid"
      className="flex flex-col gap-3"
    >
      <Checkbox label="Send confirmation to supplier" />
      <Checkbox label="Require quality inspection" defaultChecked />
      <Checkbox label="Select all line items" indeterminate />
      <Checkbox label="Unavailable option" disabled />
      <Checkbox label="Locked by approval" disabled defaultChecked />
      <Field.Root name="terms" invalid>
        <Checkbox label="I accept the supplier terms" />
        <Field.Error match>You must accept the terms.</Field.Error>
      </Field.Root>
    </Group>
  </Section>
);
