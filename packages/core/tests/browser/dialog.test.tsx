import { render, screen, waitFor } from "@testing-library/react";
import { Button, Dialog } from "@tailor-platform/app-shell";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

// Real layout for `Dialog.Body`: jsdom has no layout, so whether the body
// shrinks and scrolls, and whether a control it clips counts as in view,
// can only be checked in a browser.

// 60 lines are always taller than the dialog's viewport-height limit.
const LINES = Array.from({ length: 60 }, (_, i) => `Line ${i + 1} of the terms`);

function LongText() {
  return (
    <div>
      {LINES.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}

const panel = () => document.querySelector<HTMLElement>('[data-slot="dialog-content"]')!;
const top = (el: Element) => el.getBoundingClientRect().top;
/** The panel zooms in on open; measure positions only once that has finished. */
const openAnimationDone = () =>
  Promise.all(
    panel()
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished),
  );

describe("Dialog.Body layout", () => {
  it("scrolls the body while the header and footer stay in view", async () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Header data-testid="header">
            <Dialog.Title>Terms</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body data-testid="body">
            <LongText />
          </Dialog.Body>
          <Dialog.Footer data-testid="footer">
            <Button>Accept</Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>,
    );
    const body = await screen.findByTestId("body");
    const header = screen.getByTestId("header");
    const footer = screen.getByTestId("footer");
    await openAnimationDone();

    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    // The panel itself fits: only the body scrolls.
    expect(panel().scrollHeight).toBeLessThanOrEqual(panel().clientHeight);

    const headerTop = top(header);
    const footerTop = top(footer);
    body.scrollTop = 300;
    await waitFor(() => expect(body.scrollTop).toBeGreaterThan(0));
    // Within a pixel: the centred panel can land on a half pixel.
    expect(Math.abs(top(header) - headerTop)).toBeLessThanOrEqual(1);
    expect(Math.abs(top(footer) - footerTop)).toBeLessThanOrEqual(1);
    expect(footer.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
  });

  it("scrolls the whole panel when there is no Dialog.Body", async () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Terms</Dialog.Title>
          <LongText />
        </Dialog.Content>
      </Dialog.Root>,
    );
    await screen.findByText("Line 1 of the terms");
    expect(panel().scrollHeight).toBeGreaterThan(panel().clientHeight);
  });
});

describe("Dialog initial focus with Dialog.Body", () => {
  it("focuses the dialog when the first control is clipped by the body", async () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Terms</Dialog.Title>
          <Dialog.Body data-testid="body">
            <LongText />
            <input aria-label="Signature" />
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>,
    );
    const body = await screen.findByTestId("body");
    await waitFor(() => expect(document.activeElement).toBe(panel()));
    expect(body.scrollTop).toBe(0);
  });

  it("keeps focus on a control at the top of the body", async () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>New item</Dialog.Title>
          <Dialog.Body>
            <input aria-label="Name" />
            <LongText />
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>,
    );
    const input = await screen.findByRole("textbox", { name: "Name" });
    await waitFor(() => expect(document.activeElement).toBe(input));
  });
});

describe("Dialog size", () => {
  it("caps the width below the sm breakpoint too", async () => {
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    await page.viewport(600, 800);
    try {
      render(
        <Dialog.Root defaultOpen>
          <Dialog.Content size="sm">
            <Dialog.Title>Rename</Dialog.Title>
          </Dialog.Content>
        </Dialog.Root>,
      );
      await screen.findByText("Rename");
      await openAnimationDone();
      // 24rem, not the 568px a full-width-minus-margin panel would be at 600px.
      expect(Math.round(panel().getBoundingClientRect().width)).toBe(384);
    } finally {
      await page.viewport(viewport.width, viewport.height);
    }
  });

  it("keeps the 1rem side margin when the screen is narrower than the size", async () => {
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    await page.viewport(360, 800);
    try {
      render(
        <Dialog.Root defaultOpen>
          <Dialog.Content size="lg">
            <Dialog.Title>Edit</Dialog.Title>
          </Dialog.Content>
        </Dialog.Root>,
      );
      await screen.findByText("Edit");
      await openAnimationDone();
      expect(Math.round(panel().getBoundingClientRect().width)).toBe(360 - 32);
    } finally {
      await page.viewport(viewport.width, viewport.height);
    }
  });
});
