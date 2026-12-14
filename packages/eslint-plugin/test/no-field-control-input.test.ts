import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";
import { noFieldControlInput } from "../src/rules/no-field-control-input";

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: { parserOptions: { lang: "tsx" } },
});

const error = { messageId: "placeInputInField" as const };

ruleTester.run("no-field-control-input", noFieldControlInput, {
  valid: [
    // The replacement.
    'const view = <Field.Root name="email"><Input type="email" /></Field.Root>;',
    // Field.Control on its own, or rendering a native element.
    'const view = <Field.Control type="email" />;',
    "const view = <Field.Control render={<textarea />} />;",
    // Other components that take a render prop.
    "const view = <Combobox.Input render={<Input />} />;",
    "const view = <Control render={<Input />} />;",
    // A render function is not read.
    "const view = <Field.Control render={(props) => <Input {...props} />} />;",
  ],
  invalid: [
    { code: "const view = <Field.Control render={<Input />} />;", errors: [error] },
    {
      code: 'const view = <Field.Control {...field} render={<Input type="date" />} placeholder="Due" />;',
      errors: [error],
    },
  ],
});
