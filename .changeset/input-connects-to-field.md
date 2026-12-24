---
"@tailor-platform/app-shell": minor
---

`Input` now connects to `Field.Root` like every other AppShell control. Inside a field it links the label, description and error, takes the field's `disabled` state, and registers its value with `Form` under the field's `name`. An `Input` with its own `name`, such as one from React Hook Form's `register()`, keeps it on the element:

```tsx
<Field.Root name="email">
  <Field.Label>Email</Field.Label>
  <Input type="email" required />
  <Field.Error match="valueMissing">Email is required.</Field.Error>
</Field.Root>
```

Before, an `Input` inside a field silently got none of this. Outside a `Field.Root` nothing changes.

`<Field.Control render={<Input />} />` is deprecated. It keeps working with a single control and the same values, and logs a console warning once per mounted `Input`; place `<Input />` directly under `Field.Root` instead. `Input` also gains `onValueChange`.

Check apps that render `Input` inside a `Field.Root`: inside a `Form`, constraint attributes such as `required`, `type="email"`, `min` or `max` now block `onFormSubmit` while the value is invalid, even with `noValidate`. Several `Input`s in one `Field.Root` now share one id. See the migrations guide.
