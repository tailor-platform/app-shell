import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./button";
import { Link, MemoryRouter } from "react-router";

afterEach(() => {
  cleanup();
});

describe("Button", () => {
  // ==========================================================================
  // Snapshots — verify full DOM structure for each variant/size combination
  // ==========================================================================

  describe("snapshots", () => {
    it("default variant and size", () => {
      const { container } = render(<Button>Click me</Button>);
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("destructive variant", () => {
      const { container } = render(<Button variant="destructive">Delete</Button>);
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("outline variant", () => {
      const { container } = render(<Button variant="outline">Outline</Button>);
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("secondary variant", () => {
      const { container } = render(<Button variant="secondary">Secondary</Button>);
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("ghost variant", () => {
      const { container } = render(<Button variant="ghost">Ghost</Button>);
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("link variant", () => {
      const { container } = render(<Button variant="link">Link</Button>);
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("small size", () => {
      const { container } = render(<Button size="sm">Small</Button>);
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("extra-small size", () => {
      const { container } = render(<Button size="xs">Extra Small</Button>);
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("large size", () => {
      const { container } = render(<Button size="lg">Large</Button>);
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("icon size", () => {
      const { container } = render(<Button size="icon">★</Button>);
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("disabled state", () => {
      const { container } = render(<Button disabled>Disabled</Button>);
      expect(container.innerHTML).toMatchSnapshot();
    });

    it("with render prop (as link)", () => {
      const { container } = render(
        <MemoryRouter>
          <Button render={<Link to="/test" />}>Link Button</Button>
        </MemoryRouter>,
      );
      expect(container.innerHTML).toMatchSnapshot();
    });
  });

  it("renders as button by default", () => {
    render(<Button>Click me</Button>);

    const button = screen.getByRole("button");
    expect(button).toBeDefined();
    expect(button.tagName).toBe("BUTTON");
    expect(button.textContent).toBe("Click me");
  });

  it("calls onClick when clicked", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Click me</Button>);

    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalled();
  });

  it("secondary variant reads the bridged brand surface roles", () => {
    const bridge = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "../../assets/theme.bridge.css"),
      "utf8",
    );
    render(<Button variant="secondary">Secondary</Button>);
    const classes = screen.getByRole("button").className.split(/\s+/);

    expect(classes).toContain("astw:bg-brand-surface");
    expect(classes).toContain("astw:text-brand-text");
    expect(classes).toContain("astw:hover:bg-brand-surface-hover");
    for (const token of ["brand-surface", "brand-text", "brand-surface-hover"]) {
      expect(bridge).toContain(`--color-${token}:`);
    }
  });

  it("destructive variant uses only bridged danger utilities", () => {
    // Precompiled `astw:` utilities emit no CSS when their token is missing
    // from the Tailwind bridge, so check every danger class the variant uses.
    const bridge = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "../../assets/theme.bridge.css"),
      "utf8",
    );
    render(<Button variant="destructive">Delete</Button>);
    const classes = screen.getByRole("button").className.split(/\s+/);

    expect(classes.some((c) => c.includes("destructive"))).toBe(false);
    expect(classes).toContain("astw:bg-danger-solid");
    expect(classes).toContain("astw:text-danger-contrast");
    expect(classes).toContain("astw:hover:bg-danger-solid-hover");

    const tokens = classes
      .map(
        (c) =>
          /^astw:(?:dark:)?(?:hover:|focus-visible:)?(?:bg|text|ring)-(danger-[a-z-]+)/.exec(
            c,
          )?.[1],
      )
      .filter((t): t is string => t !== undefined);
    expect(tokens.length).toBeGreaterThanOrEqual(3);
    for (const token of tokens) {
      expect(bridge).toContain(`--color-${token}:`);
    }
  });

  it("renders different variants", () => {
    const { rerender } = render(<Button variant="default">Default</Button>);
    expect(screen.getByRole("button").className).toContain("bg-primary");

    rerender(<Button variant="destructive">Destructive</Button>);
    expect(screen.getByRole("button").className).toContain("bg-danger-solid");

    rerender(<Button variant="outline">Outline</Button>);
    expect(screen.getByRole("button").className).toContain("border");

    rerender(<Button variant="secondary">Secondary</Button>);
    expect(screen.getByRole("button").className).toContain("bg-brand-surface");

    rerender(<Button variant="ghost">Ghost</Button>);
    expect(screen.getByRole("button").className).toContain("hover:bg-accent");

    rerender(<Button variant="link">Link</Button>);
    expect(screen.getByRole("button").className).toContain("underline-offset");
  });

  it("renders different sizes", () => {
    const { rerender } = render(<Button size="default">Default</Button>);
    expect(screen.getByRole("button").className).toContain("h-9");

    rerender(<Button size="sm">Small</Button>);
    expect(screen.getByRole("button").className).toContain("h-8");

    rerender(<Button size="lg">Large</Button>);
    expect(screen.getByRole("button").className).toContain("h-10");

    rerender(<Button size="icon">Icon</Button>);
    expect(screen.getByRole("button").className).toContain("size-9");
  });

  it("accepts custom className", () => {
    render(<Button className="custom-class">Click me</Button>);

    expect(screen.getByRole("button").className).toContain("custom-class");
  });

  it("can be disabled", () => {
    render(<Button disabled>Click me</Button>);

    const button = screen.getByRole("button");
    expect(button).toHaveProperty("disabled", true);
  });

  it("renders as custom element with render prop", () => {
    render(
      <MemoryRouter>
        <Button render={<Link to="/test" />}>Link Button</Button>
      </MemoryRouter>,
    );

    const link = screen.getByRole("link");
    expect(link).toBeDefined();
    expect(link.getAttribute("href")).toBe("/test");
    // Should have button styles applied to the link
    expect(link.className).toContain("inline-flex");
  });
});
