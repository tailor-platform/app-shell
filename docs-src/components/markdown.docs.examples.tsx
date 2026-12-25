import { Card, Markdown, Text } from "@tailor-platform/app-shell";

export function BasicUsage() {
  return (
    <Markdown>{`## Release notes

The **new export** includes all visible columns.

> [!NOTE]
> Existing exports are not changed.

| Format | Available |
| --- | ---: |
| CSV | Yes |
| JSON | No |`}</Markdown>
  );
}

export function Customization() {
  return (
    <Markdown
      components={{
        h2: ({ children }) => (
          <Text.h2 className="border-s-primary border-s-4 ps-3">{children}</Text.h2>
        ),
      }}
      directives={{
        summary: ({ children }) => (
          <Card.Root>
            <Card.Header title="At a glance" />
            <Card.Content>{children}</Card.Content>
          </Card.Root>
        ),
      }}
    >
      {`## Export changes

> [!SUMMARY]
> The export includes **all visible columns**.
>
> - Hidden columns are skipped.
> - The output stays in CSV format.`}
    </Markdown>
  );
}
