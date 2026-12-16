# Decision: brand and gray scales, and neutral roles that read gray

> Status: **Proposed. Not decided.** This record is open for discussion in its pull request.
> Scope: `packages/core/src/assets/themes/` (default, bloom, cream and the template), the neutral and brand roles, and the Button, Badge and Alert variants that read them. It follows [semantic-color-roles.md](./semantic-color-roles.md), which plans "an accent scale per theme" for the brand axis.

## Context

The secondary Button reads `--secondary`. The neutral Badge and Alert also read `--secondary` through `--neutral-solid`, and `--neutral-surface` reads `--muted`. Because of this, the neutral Badge and Alert become lavender in the bloom theme and beige in the cream theme. They are called "neutral", but they take the theme color.

When #773 was merged, the naming of the color roles and variants (primary, secondary, accent and destructive versus neutral) was left for a later step, after a survey of other libraries.

The survey covered shadcn/ui, Radix Themes, Chakra UI, Mantine, MUI, Ant Design, Material 3, Primer, Polaris, Carbon, Atlassian, Fluent 2, SLDS, GitLab Pajamas, SAP UI5, Twilio Paste, Workday, ServiceNow and the OpenAI Apps SDK UI. Atlassian, Fluent 2 and Radix Themes keep brand colors and neutral colors in separate scales. None of the surveyed libraries has a neutral that reads the brand color.

## Proposal

A theme sets only two color scales: a brand scale and a gray scale. Semantic tokens read steps of these scales, and components read only semantic tokens.

```mermaid
flowchart TB
  subgraph Now
    A1[Theme sets values directly] --> A2["--secondary"]
    A2 --> A3[Button secondary]
    A2 --> A4[Badge / Alert neutral]
  end
  subgraph Proposal
    B1[Brand scale] --> B2["--brand-surface"]
    B2 --> B3[Button secondary]
    C1[Gray scale] --> C2["--neutral-*"]
    C2 --> C3[Badge / Alert neutral]
  end
```

- A theme chooses a brand color and a gray family. The Theme Generator creates a 12-step scale from each.
- The 8 `--brand-*` roles (surface, surface-hover, border, solid, solid-hover, text, contrast, indicator) read the brand scale.
- The 8 `--neutral-*` roles read the gray scale. They do not read `--secondary`, `--muted` or `--accent` anymore. In the default theme, each role reads the step that has the same value as today.
- The secondary Button reads `--brand-surface`.
- `--primary` stays as an alias of `--brand-solid`. `--secondary` stays as an alias of `--brand-surface` and becomes deprecated.

This replaces one sentence in [semantic-color-roles.md](./semantic-color-roles.md): "The neutral roles still follow the palette, because they read the system tokens." Under this proposal, the neutral roles follow the theme's gray family, not its brand color.

The Theme Generator that is in progress already uses this model: color scales, plus a table that says which step each token reads. It also proposes the same 8 brand roles. So the generator does not need changes for this structure.

## Visual impact

| Theme   | What changes                                                                                                                                    |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| default | Almost nothing. It is not checked yet how much the secondary Button and the focus ring change.                                                  |
| bloom   | The neutral Badge and Alert become gray.                                                                                                        |
| cream   | The neutral Badge and Alert become gray. The secondary Button changes from beige to light indigo, because beige is not part of the brand scale. |

## Open questions

1. Can we go ahead with this structure?
2. If we want the brand tone in Badge and Alert, is it OK to add a `brand` variant and keep `neutral` gray?
