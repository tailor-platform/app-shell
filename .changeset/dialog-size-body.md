---
"@tailor-platform/app-shell": minor
---

Add `size` to `Dialog.Content` and a new `Dialog.Body` that scrolls long content while the header and footer stay in view.

```tsx
<Dialog.Content size="lg">
  <Dialog.Header>
    <Dialog.Title>New purchase order</Dialog.Title>
  </Dialog.Header>
  <Dialog.Body>
    <Form id="po-form" onFormSubmit={save}>
      …
    </Form>
  </Dialog.Body>
  <Dialog.Footer>
    <Button type="submit" form="po-form">
      Save
    </Button>
  </Dialog.Footer>
</Dialog.Content>
```

`size` is `"sm" | "md" | "lg" | "xl"` (24, 32, 45 or 60rem, default `"md"`, the same steps as `Sheet.Content`), always leaving a 1rem margin on each side. The cap applies at every screen width, so on screens narrower than 640px a default dialog is now at most 32rem wide instead of spanning the screen.

`Dialog.Content` is now a flex column instead of a grid. Direct children other than `Dialog.Body` don't shrink, so a tall dialog without a `Body` still scrolls as a whole; its height limit is unchanged and snapshots of open dialogs will show the new classes. If you made `Dialog.Content` a flex column yourself and gave a child `min-h-0 flex-1 overflow-y-auto`, wrap that content in `Dialog.Body` instead (see the migrations guide). `ActivityCard`'s "All activities" dialog now does this, so its list keeps scrolling under a fixed title. `Dialog.Footer` is unchanged.
