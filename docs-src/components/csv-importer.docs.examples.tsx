import { useState } from "react";
import {
  Button,
  CsvImporter,
  csv,
  type CsvCellIssue,
  useCsvImporter,
} from "@tailor-platform/app-shell";

export function ProductImport() {
  const [summary, setSummary] = useState("");
  const { open, props } = useCsvImporter({
    schema: {
      columns: [
        {
          key: "name",
          label: "Name",
          required: true,
          aliases: ["product_name"],
          schema: csv.string({ min: 1 }),
        },
        {
          key: "price",
          label: "Price",
          schema: csv.number({ min: 0 }),
        },
        {
          key: "active",
          label: "Active",
          schema: csv.boolean(),
        },
      ],
    },
    onImport: (event) => {
      setSummary(JSON.stringify(event.summary, null, 2));
    },
  });

  return (
    <div className="flex flex-col items-start gap-4">
      <Button onClick={open}>Import CSV</Button>
      <CsvImporter {...props} />
      <output className="whitespace-pre-wrap">{summary || "No CSV imported yet."}</output>
    </div>
  );
}

export function ValidateAndCorrectRows() {
  const sample = "sku,quantity\nCAP,12\nCAP,8\n";
  const [result, setResult] = useState("");
  const { open, props } = useCsvImporter({
    schema: {
      columns: [
        { key: "sku", label: "SKU", required: true, schema: csv.string({ min: 1 }) },
        { key: "quantity", label: "Quantity", required: true, schema: csv.number({ min: 0 }) },
      ],
    },
    onValidate: async (rows) => {
      // Simulate a round trip; the sample never leaves the browser.
      await new Promise<void>((resolve) => setTimeout(resolve, 300));
      const seen = new Set<string>();
      const issues: CsvCellIssue[] = [];
      for (const { rowIndex, data } of rows) {
        if (typeof data.sku !== "string" || !data.sku) continue;
        if (seen.has(data.sku)) {
          issues.push({ rowIndex, columnKey: "sku", level: "error", message: "Duplicate SKU" });
        }
        seen.add(data.sku);
      }
      return issues;
    },
    onImport: async (event) => {
      setResult(JSON.stringify(await event.buildRows(), null, 2));
    },
  });

  return (
    <div className="grid justify-items-start gap-3">
      <p>Download and import the sample, then change the second SKU to TOTE in the review step.</p>
      <a
        className="underline"
        href={`data:text/csv,${encodeURIComponent(sample)}`}
        download="products.csv"
      >
        Download sample CSV
      </a>
      <Button onClick={open}>Import CSV</Button>
      <CsvImporter {...props} />
      <output className="whitespace-pre-wrap">{result || "No rows imported yet."}</output>
    </div>
  );
}
