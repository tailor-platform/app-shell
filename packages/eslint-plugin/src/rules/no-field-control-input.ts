export type JSXName = {
  type: string;
  name?: unknown;
  object?: JSXName;
  property?: JSXName;
};

export type JSXElementNode = { type: string; openingElement?: { name: JSXName } };

export type JSXAttribute = {
  type: string;
  name: JSXName;
  value: { type: string; expression?: JSXElementNode } | null;
};

export type JSXOpeningElement = { name: JSXName; attributes: JSXAttribute[] };

export type RuleContext = {
  report(problem: { node: JSXAttribute; messageId: "placeInputInField" }): void;
};

function isFieldControl(name: JSXName): boolean {
  return (
    name.type === "JSXMemberExpression" &&
    name.object?.type === "JSXIdentifier" &&
    name.object.name === "Field" &&
    name.property?.name === "Control"
  );
}

export const noFieldControlInput = {
  meta: {
    type: "suggestion" as const,
    docs: {
      description:
        "Report `<Field.Control render={<Input />} />`. `Input` connects to `Field.Root` by itself, so it goes directly under `Field.Root`.",
    },
    schema: [],
    messages: {
      placeInputInField:
        "`<Field.Control render={<Input />} />` is deprecated. `Input` connects to `Field.Root` by itself: place `<Input />` directly under `<Field.Root>` and move the `Field.Control` props onto it. `Input` connects to fields from AppShell 1.24.0.",
    },
  },
  create(context: RuleContext) {
    return {
      JSXOpeningElement(node: JSXOpeningElement) {
        if (!isFieldControl(node.name)) return;
        const render = node.attributes.find(
          (attribute) =>
            attribute.type === "JSXAttribute" &&
            attribute.name.type === "JSXIdentifier" &&
            attribute.name.name === "render",
        );
        const element = render?.value?.expression;
        const name = element?.type === "JSXElement" ? element.openingElement?.name : undefined;
        if (name?.type !== "JSXIdentifier" || name.name !== "Input") return;
        context.report({ node: render!, messageId: "placeInputInField" });
      },
    };
  },
};
