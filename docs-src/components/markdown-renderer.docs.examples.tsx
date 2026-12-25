import {
  Badge,
  Card,
  MarkdownRenderer,
  Text,
  useMarkdownRenderer,
} from "@tailor-platform/app-shell";

export function BasicUsage() {
  const value = useMarkdownRenderer({
    source: `## Release notes

The **new export** includes all visible columns.

### What changed

Hidden columns are omitted from the exported file.

> [!NOTE]
> Existing exports are not changed.

### Available formats

| Format | Available |
| --- | ---: |
| CSV | Yes |
| JSON | No |

#### CSV encoding

CSV files use UTF-8.

## Getting started

### Run an export

Open the report and select **Export**.

### Verify the file

Check that the exported headers match the visible columns.`,
  });
  return <MarkdownRenderer value={value} />;
}

export function Customization() {
  const value = useMarkdownRenderer({
    source: `## Export changes

> [!SUMMARY]
> The export includes **all visible columns**.
>
> - Hidden columns are skipped.
> - The output stays in CSV format.

> [!STATUS]
> ready`,
    components: {
      h2: ({ children, id }) => (
        <Text.h2 id={id} className="border-s-primary border-s-4 ps-3">
          {children}
        </Text.h2>
      ),
    },
    directives: {
      summary: ({ children }) => (
        <Card.Root>
          <Card.Header title="At a glance" />
          <Card.Content>{children}</Card.Content>
        </Card.Root>
      ),
      status: {
        mode: "text",
        component: ({ text }) => (
          <Badge variant={text === "ready" ? "success" : "neutral"}>{text}</Badge>
        ),
      },
    },
  });
  return <MarkdownRenderer value={value} />;
}
