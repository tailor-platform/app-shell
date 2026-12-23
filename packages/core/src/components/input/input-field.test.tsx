import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { Field } from "../field";
import { Form } from "../form";
import { TreePicker } from "../tree-picker";
import { useForm, type UseFormReturn } from "react-hook-form";
import { Input } from "./input";
import { UnwiredInput } from "./unwired-input";

afterEach(cleanup);

function SubmitForm({
  children,
  onFormSubmit,
  noValidate,
}: {
  children: React.ReactNode;
  onFormSubmit: (values: Record<string, unknown>) => void;
  noValidate?: boolean;
}) {
  return (
    <Form noValidate={noValidate} onFormSubmit={onFormSubmit}>
      {children}
      <button type="submit">Submit</button>
    </Form>
  );
}

function LoadingCity({ value }: { value?: string }) {
  return (
    <Field.Root name="city">
      <Field.Label>City</Field.Label>
      <Input value={value} readOnly />
    </Field.Root>
  );
}

type CityForm = { address: { city: string } };

// React Hook Form writes register()'d inputs through the DOM (defaults, setValue,
// reset), outside Base UI's field state. The counter forces a rerender.
function RegisterCityHarness({ form }: { form: { current?: UseFormReturn<CityForm> } }) {
  const methods = useForm<CityForm>({ defaultValues: { address: { city: "Kyoto" } } });
  const [, setRenders] = React.useState(0);
  form.current = methods;
  return (
    <>
      <Field.Root name="city">
        <Field.Label>City</Field.Label>
        <Input {...methods.register("address.city")} />
      </Field.Root>
      <button type="button" onClick={() => setRenders((count) => count + 1)}>
        Rerender
      </button>
    </>
  );
}

describe("Input inside Field.Root", () => {
  it("links the label, description and error", () => {
    render(
      <Field.Root name="email" invalid>
        <Field.Label>Email</Field.Label>
        <Input />
        <Field.Description>Work address</Field.Description>
        <Field.Error match={true}>Required</Field.Error>
      </Field.Root>,
    );
    const input = screen.getByLabelText("Email");
    const describedBy = input.getAttribute("aria-describedby") ?? "";
    expect(describedBy).toContain(screen.getByText("Work address").id);
    expect(describedBy).toContain(screen.getByText("Required").id);
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  it("takes the field's name and disabled state", () => {
    render(
      <Field.Root name="field-name" disabled>
        <Input data-testid="input" />
      </Field.Root>,
    );
    const input = screen.getByTestId("input") as HTMLInputElement;
    expect(input.name).toBe("field-name");
    expect(input.disabled).toBe(true);
  });

  it("keeps its own name on the element, and submits under the field's name", async () => {
    const onFormSubmit = vi.fn();
    render(
      <SubmitForm onFormSubmit={onFormSubmit}>
        <Field.Root name="field-name">
          <Input name="own-name" data-testid="input" defaultValue="x" />
        </Field.Root>
      </SubmitForm>,
    );
    expect(screen.getByTestId("input").getAttribute("name")).toBe("own-name");
    await userEvent.click(screen.getByText("Submit"));
    expect(onFormSubmit.mock.calls[0][0]).toEqual({ "field-name": "x" });
  });

  it("shows a controlled value that arrives after a first render with undefined", () => {
    const { rerender } = render(<LoadingCity />);
    rerender(<LoadingCity value="Tokyo" />);
    expect((screen.getByLabelText("City") as HTMLInputElement).value).toBe("Tokyo");
  });

  it("keeps its own name when the field has none", () => {
    render(
      <Field.Root>
        <Input name="own-name" data-testid="input" />
      </Field.Root>,
    );
    expect(screen.getByTestId("input").getAttribute("name")).toBe("own-name");
  });

  it("keeps an explicit id and the label that points at it", () => {
    render(
      <Field.Root name="query">
        <Field.Label htmlFor="combo">Find</Field.Label>
        <Input id="combo" />
      </Field.Root>,
    );
    expect(screen.getByLabelText("Find").id).toBe("combo");
    expect(screen.getByText("Find").getAttribute("for")).toBe("combo");
  });

  it("submits its value through Form, controlled or not", async () => {
    const onFormSubmit = vi.fn();
    const onChange = vi.fn();
    function Controlled() {
      const [value, setValue] = React.useState("");
      return (
        <Input
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            setValue(event.target.value);
          }}
        />
      );
    }
    render(
      <SubmitForm onFormSubmit={onFormSubmit}>
        <Field.Root name="title">
          <Field.Label>Title</Field.Label>
          <Input defaultValue="hello" />
        </Field.Root>
        <Field.Root name="note">
          <Field.Label>Note</Field.Label>
          <Controlled />
        </Field.Root>
      </SubmitForm>,
    );
    await userEvent.type(screen.getByLabelText("Note"), "ab");
    await userEvent.click(screen.getByText("Submit"));
    expect(onChange).toHaveBeenLastCalledWith("ab");
    expect(onFormSubmit.mock.calls[0][0]).toEqual({ title: "hello", note: "ab" });
  });

  it("blocks submit on a type mismatch, even with noValidate", async () => {
    const onFormSubmit = vi.fn();
    render(
      <SubmitForm noValidate onFormSubmit={onFormSubmit}>
        <Field.Root name="email">
          <Field.Label>Email</Field.Label>
          <Input type="email" />
        </Field.Root>
      </SubmitForm>,
    );
    await userEvent.type(screen.getByLabelText("Email"), "not-an-email");
    await userEvent.click(screen.getByText("Submit"));
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Email").getAttribute("aria-invalid")).toBe("true");
  });

  it("gives a file to onChange and a placeholder path to onFormSubmit", async () => {
    const onFormSubmit = vi.fn();
    const onFile = vi.fn();
    render(
      <SubmitForm onFormSubmit={onFormSubmit}>
        <Field.Root name="upload">
          <Field.Label>Upload</Field.Label>
          <Input type="file" onChange={(event) => onFile(event.target.files?.[0])} />
        </Field.Root>
      </SubmitForm>,
    );
    const input = screen.getByLabelText("Upload") as HTMLInputElement;
    await userEvent.upload(input, new File(["x"], "photo.png", { type: "image/png" }));
    expect(onFile.mock.calls[0][0]).toBeInstanceOf(File);
    await userEvent.click(screen.getByText("Submit"));
    expect(onFormSubmit.mock.calls[0][0]).toEqual({ upload: "C:\\fakepath\\photo.png" });
    act(() => {
      input.value = "";
    });
    expect(input.value).toBe("");
  });

  it("gives every Input in one field the same id, so only the last value submits", async () => {
    // Documents the break for list controls that render several Inputs in one field.
    const onFormSubmit = vi.fn();
    render(
      <SubmitForm onFormSubmit={onFormSubmit}>
        <Field.Root name="tags">
          <Input data-testid="first" defaultValue="one" />
          <Input data-testid="second" defaultValue="two" />
        </Field.Root>
      </SubmitForm>,
    );
    expect(screen.getByTestId("first").id).toBe(screen.getByTestId("second").id);
    await userEvent.click(screen.getByText("Submit"));
    expect(onFormSubmit.mock.calls[0][0]).toEqual({ tags: "two" });
  });
});

describe("Input with React Hook Form register", () => {
  it("keeps register's name, ref and onChange inside a Field.Root", async () => {
    const form: { current?: UseFormReturn<{ endpoint: string }> } = {};
    function Harness() {
      const methods = useForm<{ endpoint: string }>({ defaultValues: { endpoint: "" } });
      form.current = methods;
      return (
        <Field.Root name="endpoint">
          <Field.Label>Endpoint</Field.Label>
          <Input {...methods.register("endpoint")} />
        </Field.Root>
      );
    }
    render(<Harness />);
    await userEvent.type(screen.getByLabelText("Endpoint"), "https://x.test");
    expect(form.current?.getValues("endpoint")).toBe("https://x.test");
    expect(screen.getByLabelText("Endpoint").getAttribute("name")).toBe("endpoint");
  });
});

describe("Input with React Hook Form register and a different field name", () => {
  it("still updates the registered path", async () => {
    const form: { current?: UseFormReturn<{ address: { city: string } }> } = {};
    function Harness() {
      const methods = useForm<{ address: { city: string } }>({
        defaultValues: { address: { city: "" } },
      });
      form.current = methods;
      return (
        <Field.Root name="city">
          <Field.Label>City</Field.Label>
          <Input {...methods.register("address.city")} />
        </Field.Root>
      );
    }
    render(<Harness />);
    await userEvent.type(screen.getByLabelText("City"), "Osaka");
    expect(form.current?.getValues("address.city")).toBe("Osaka");
  });
});

describe("Input with React Hook Form defaults, setValue and reset", () => {
  it("keeps the DOM and the form in step across blur and rerender", async () => {
    const form: { current?: UseFormReturn<CityForm> } = {};
    render(<RegisterCityHarness form={form} />);
    const input = () => screen.getByLabelText("City") as HTMLInputElement;
    const blurAndRerender = async () => {
      await userEvent.click(input());
      await userEvent.tab();
      await userEvent.click(screen.getByText("Rerender"));
    };

    expect(input().value).toBe("Kyoto");

    act(() => form.current!.setValue("address.city", "Nagoya"));
    await blurAndRerender();
    expect(input().value).toBe("Nagoya");
    expect(form.current!.getValues("address.city")).toBe("Nagoya");

    await userEvent.type(input(), "!");
    await blurAndRerender();
    expect(input().value).toBe("Nagoya!");
    expect(form.current!.getValues("address.city")).toBe("Nagoya!");

    act(() => form.current!.reset());
    await blurAndRerender();
    expect(input().value).toBe("Kyoto");
    expect(form.current!.getValues("address.city")).toBe("Kyoto");

    act(() => form.current!.reset({ address: { city: "Sendai" } }));
    await blurAndRerender();
    expect(input().value).toBe("Sendai");
    expect(form.current!.getValues("address.city")).toBe("Sendai");
  });
});

describe("Input rendered by Field.Control", () => {
  it("stays a single control and warns once per mounted Input", async () => {
    const onFormSubmit = vi.fn();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const form = () => (
      <SubmitForm onFormSubmit={onFormSubmit}>
        <Field.Root name="title">
          <Field.Label>Title</Field.Label>
          <Field.Control render={<Input />} defaultValue="hello" />
          <Field.Description>Shown on the card</Field.Description>
        </Field.Root>
        <Field.Root name="subtitle">
          <Field.Control render={<Input />} defaultValue="world" />
        </Field.Root>
      </SubmitForm>
    );
    const { container, rerender } = render(form());
    rerender(form());
    expect(container.querySelectorAll("input")).toHaveLength(2);
    const input = screen.getByLabelText("Title");
    expect(input.getAttribute("data-slot")).toBe("field-control");
    expect(input.getAttribute("aria-describedby")).toBe(screen.getByText("Shown on the card").id);
    await userEvent.click(screen.getByText("Submit"));
    expect(onFormSubmit.mock.calls[0][0]).toEqual({ title: "hello", subtitle: "world" });
    const deprecations = warn.mock.calls.filter(([message]) =>
      String(message).includes("render={<Input />}"),
    );
    expect(deprecations).toHaveLength(2);
    warn.mockRestore();
  });
});

describe("Input onValueChange", () => {
  it("reports the value inside a field, standalone, and rendered by Field.Control", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const inField = vi.fn();
    const standalone = vi.fn();
    const rendered = vi.fn();
    render(
      <>
        <Field.Root name="a">
          <Field.Label>In field</Field.Label>
          <Input onValueChange={inField} />
        </Field.Root>
        <Input aria-label="Standalone" onValueChange={standalone} />
        <Field.Root name="b">
          <Field.Label>Rendered</Field.Label>
          <Field.Control render={<Input onValueChange={rendered} />} />
        </Field.Root>
      </>,
    );
    await userEvent.type(screen.getByLabelText("In field"), "x");
    await userEvent.type(screen.getByLabelText("Standalone"), "y");
    await userEvent.type(screen.getByLabelText("Rendered"), "z");
    expect(inField.mock.calls[0][0]).toBe("x");
    expect(standalone.mock.calls[0][0]).toBe("y");
    expect(rendered.mock.calls[0][0]).toBe("z");
    warn.mockRestore();
  });
});

describe("Input outside Field.Root", () => {
  it("renders the same plain input as before", () => {
    const { container } = render(<Input name="search" />);
    const input = container.querySelector("input")!;
    expect(input.id).toBe("");
    expect(input.getAttribute("data-slot")).toBe("input");
  });

  it("shows a controlled value that arrives after a first render with undefined", () => {
    const { rerender } = render(<Input aria-label="City" value={undefined} readOnly />);
    rerender(<Input aria-label="City" value="Tokyo" readOnly />);
    expect((screen.getByLabelText("City") as HTMLInputElement).value).toBe("Tokyo");
  });

  it("keeps its own name and disabled state", () => {
    render(<Input name="search" data-testid="input" />);
    const input = screen.getByTestId("input") as HTMLInputElement;
    expect(input.name).toBe("search");
    expect(input.disabled).toBe(false);
  });
});

describe("AppShell components that use Input internally", () => {
  it("keeps UnwiredInput editable and unregistered inside a disabled field", async () => {
    const onFormSubmit = vi.fn();
    const onValueChange = vi.fn();
    const ref = React.createRef<HTMLInputElement>();
    render(
      <SubmitForm onFormSubmit={onFormSubmit}>
        <Field.Root name="products" disabled>
          <UnwiredInput aria-label="Search" ref={ref} onValueChange={onValueChange} />
        </Field.Root>
      </SubmitForm>,
    );
    const search = screen.getByRole("textbox", { name: "Search" });
    expect(ref.current).toBe(search);
    await userEvent.type(search, "a");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("a");
    await userEvent.click(screen.getByText("Submit"));
    expect(onFormSubmit.mock.calls[0][0]).toEqual({});
  });

  it("keep their own input out of a surrounding Field.Root", () => {
    const { baseElement } = render(
      <Field.Root name="products">
        <Field.Label>Products</Field.Label>
        <TreePicker
          open
          onOpenChange={() => {}}
          title="Pick"
          items={[{ key: "a", name: "A" }]}
          mapItem={(item: { key: string; name: string }) => ({ key: item.key, label: item.name })}
          renderItem={({ item }) => <span>{item.name}</span>}
          onCommit={() => {}}
        />
      </Field.Root>,
    );
    const search = baseElement.querySelector(
      "[data-slot=tree-picker-search] input",
    ) as HTMLInputElement;
    expect(search.name).toBe("");
    expect(screen.getByText("Products").getAttribute("for")).not.toBe(search.id || null);
  });
});
