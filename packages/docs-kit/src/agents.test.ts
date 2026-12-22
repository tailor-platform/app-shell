import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { computeAgents } from "./agents";
import type { AgentsConfig, Outline } from "./types";

const outline = (dir: string, slug: string, description: string): Outline =>
  ({
    slug,
    outDir: dir,
    mdPath: `${dir}/${slug}.md`,
    frontmatter: { title: slug, description },
  }) as unknown as Outline;

const GUIDE = "# Docs {{APP_SHELL_VERSION}}\n\n{{COMPONENTS_SLUGS}}\n\n{{API_TEASERS}}\n";

const fixture = (templates: { guide?: string } = {}, overrides: Partial<AgentsConfig> = {}) => {
  const root = mkdtempSync(join(tmpdir(), "docs-kit-agents-"));
  const outlines = [
    outline("docs/components", "button", "Clickable"),
    outline("docs/components", "alert", "Inline message"),
    outline("docs/api", "guards/pass", "Allow the route"),
    outline("docs/references", "glossary", "Not shipped"),
    outline("docs", "introduction", "Start here"),
    outline("docs", "quickstart", "Build your first app"),
  ];
  for (const o of outlines) {
    mkdirSync(join(root, o.mdPath, ".."), { recursive: true });
    writeFileSync(join(root, o.mdPath), `# ${o.slug}\n`);
  }
  writeFileSync(join(root, "guide.md"), templates.guide ?? GUIDE);
  const config: AgentsConfig = {
    guideTemplatePath: "guide.md",
    packageDir: "packages/core",
    docsDir: "dist/docs",
    ...overrides,
  };
  return computeAgents(root, config, outlines);
};

describe("computeAgents", () => {
  it("ships root guides and section docs without changing their relative paths", () => {
    expect([...fixture().docs.keys()].toSorted()).toEqual([
      "packages/core/dist/docs/api/guards/pass.md",
      "packages/core/dist/docs/components/alert.md",
      "packages/core/dist/docs/components/button.md",
      "packages/core/dist/docs/introduction.md",
      "packages/core/dist/docs/quickstart.md",
    ]);
  });

  it("writes the index into the docs root's AGENTS.md and leaves the version to stamp", () => {
    const { guide } = fixture();
    expect(guide.output).toBe("packages/core/dist/docs/AGENTS.md");
    expect(guide.content).toContain("# Docs {{APP_SHELL_VERSION}}");
    expect(guide.content).toContain("\nalert, button\n");
    expect(guide.content).toContain("- `guards/pass`: Allow the route");
  });

  it("follows the docs dir", () => {
    expect(fixture({}, { docsDir: "docs" }).guide.output).toBe("packages/core/docs/AGENTS.md");
  });

  it("rejects a guide that drops a section with docs", () => {
    expect(() => fixture({ guide: "{{COMPONENTS_SLUGS}}" })).toThrow(/indexes no api docs/);
  });

  it("rejects unknown placeholders in the guide", () => {
    expect(() => fixture({ guide: `${GUIDE}{{COMPONENT_SLUGS}}` })).toThrow(/unknown placeholder/);
  });

  it("enforces the size budget", () => {
    expect(() => fixture({}, { maxBytes: 10 })).toThrow(/guide\.md: .* byte budget/);
  });
});
