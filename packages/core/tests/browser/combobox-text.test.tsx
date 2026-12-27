import { render, screen } from "@testing-library/react";
import { Autocomplete, Combobox } from "@tailor-platform/app-shell";
import { describe, expect, it } from "vitest";

const LONG = "Osaka Distribution Center, Building 4";

/** Right edge of the input's text area, and the left edge of its first icon button. */
function edges() {
  const input = screen.getByRole("combobox");
  const group = input.parentElement!;
  const box = input.getBoundingClientRect();
  const style = getComputedStyle(input);
  const textEnd = box.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
  const icons = Array.from(group.querySelectorAll("button"), (b) => b.getBoundingClientRect().left);
  return { input, textEnd, icons, style };
}

describe.each([
  [
    "Combobox",
    (value: string | null) => <Combobox items={[LONG]} defaultValue={value} placeholder={LONG} />,
  ],
  [
    "Autocomplete",
    (value: string | null) => (
      <Autocomplete items={[LONG]} defaultValue={value ?? ""} placeholder={LONG} />
    ),
  ],
])("%s input text", (_name, control) => {
  it("stops before the clear and trigger icons", () => {
    render(<div style={{ width: 168 }}>{control(LONG)}</div>);
    const { input, textEnd, icons, style } = edges();
    expect((input as HTMLInputElement).value).toBe(LONG);
    expect(icons).toHaveLength(2);
    expect(textEnd).toBeLessThanOrEqual(Math.min(...icons));
    expect(style.textOverflow).toBe("ellipsis");
  });

  it("stops the placeholder before the trigger icon when empty", () => {
    render(<div style={{ width: 168 }}>{control(null)}</div>);
    const { textEnd, icons } = edges();
    expect(icons).toHaveLength(1);
    expect(textEnd).toBeLessThanOrEqual(icons[0]);
  });
});
