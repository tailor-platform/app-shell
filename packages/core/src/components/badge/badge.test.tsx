import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge, badgeVariants } from "./badge";

/**
 * Badge is precompiled with `astw:` utilities. A `bg-{intent}-{role}` class whose
 * token is missing from the Tailwind bridge emits no CSS and fails silently,
 * so check every semantic utility a variant uses against `theme.bridge.css`.
 */
const bridge = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../../assets/theme.bridge.css"),
  "utf8",
);

const variants = [
  "success",
  "warning",
  "danger",
  "error",
  "info",
  "neutral",
  "subtle-success",
  "subtle-warning",
  "subtle-danger",
  "subtle-error",
  "subtle-info",
  "subtle-neutral",
] as const;

describe("badgeVariants semantic colour classes", () => {
  it.each(variants)("%s uses only bridged semantic tokens", (variant) => {
    const classes = badgeVariants({ variant }).split(/\s+/);
    const tokens = classes
      .map(
        (c) =>
          /^astw:(?:hover:)?(?:bg|text)-((?:info|success|warning|danger|neutral)-[a-z-]+)(?:\/\d+)?$/.exec(
            c,
          )?.[1],
      )
      .filter((t): t is string => t !== undefined);

    expect(tokens.length).toBeGreaterThanOrEqual(3);
    for (const token of tokens) {
      expect(bridge).toContain(`--color-${token}:`);
    }
  });
});

describe("badgeVariants danger names", () => {
  it.each([
    ["danger", "error"],
    ["subtle-danger", "subtle-error"],
    ["outline-danger", "outline-error"],
  ] as const)("%s renders the same classes as the deprecated %s", (current, deprecated) => {
    expect(badgeVariants({ variant: current })).toBe(badgeVariants({ variant: deprecated }));
  });

  it.each(["outline-danger", "outline-error"] as const)(
    "%s shows the danger status dot",
    (variant) => {
      const { container } = render(<Badge variant={variant}>Failed</Badge>);
      expect(container.querySelector(".astw\\:bg-danger-indicator")).not.toBeNull();
    },
  );
});

describe("Badge data attributes", () => {
  it("marks the slot and the variant so themes can select them", () => {
    const { getByText } = render(<Badge variant="neutral">Draft</Badge>);
    const badge = getByText("Draft");
    expect(badge.getAttribute("data-slot")).toBe("badge");
    expect(badge.getAttribute("data-variant")).toBe("neutral");
  });

  it("reports the default variant when none is given", () => {
    const { getByText } = render(<Badge>New</Badge>);
    expect(getByText("New").getAttribute("data-variant")).toBe("default");
  });
});
