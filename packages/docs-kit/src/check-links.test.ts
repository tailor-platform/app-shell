import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

import { checkLinks } from "./check-links";

it("validates Markdown link paths without validating fragments or fenced examples", () => {
  const root = mkdtempSync(join(tmpdir(), "app-shell-doc-links-"));
  const output = "docs/concepts/styling-theming.md";
  const units = [
    { slug: "theming", output },
    { slug: "quickstart", output: "docs/quickstart.md" },
    { slug: "auth", output: "docs/api/auth.md" },
  ];
  try {
    mkdirSync(join(root, "docs/concepts"), { recursive: true });
    mkdirSync(join(root, "docs/api"));
    writeFileSync(join(root, "docs/quickstart.md"), "# Quickstart");
    writeFileSync(join(root, "docs/api/auth.md"), "# Auth");
    writeFileSync(join(root, "README.md"), "# Repo");
    const valid = [
      "# Theming",
      "[Local](#unchecked), [Setup][setup], [Repo](../../README.md), [API](../api/).",
      "[External](https://example.com/untested)",
      "[setup]: ../quickstart.md?from=theming#unchecked\n[unused]: ignored.md",
      "```md\n[Not a link](ignored.md)\n```",
    ].join("\n\n");
    writeFileSync(join(root, output), valid);
    expect(checkLinks(root, units)).toEqual([]);

    writeFileSync(
      join(root, output),
      `${valid}\n\n[Bad file](missing.md#fragment), [Bad folder](../unknown/).`,
    );
    expect(checkLinks(root, units).map(({ message }) => message)).toEqual([
      `${output}: missing.md#fragment (no such document or repository file)`,
      `${output}: ../unknown/ (no such document or repository file)`,
    ]);
  } finally {
    rmSync(root, { recursive: true });
  }
});
