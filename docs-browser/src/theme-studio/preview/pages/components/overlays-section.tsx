import { Badge, Button, Dialog, Field, Menu, Sheet, Tooltip } from "@tailor-platform/app-shell";
import { EllipsisVerticalIcon, PencilIcon } from "lucide-react";
import { useState } from "react";
import { Group, Section } from "./group.tsx";

const SheetDemo = () => (
  <Sheet.Root side="right">
    <Sheet.Trigger render={<Button variant="outline" />}>Open sheet</Sheet.Trigger>
    <Sheet.Content>
      <Sheet.Header>
        <Sheet.Title>PO-2043</Sheet.Title>
        <Sheet.Description>Hoshino Steel Works · JPY 1,240,000</Sheet.Description>
      </Sheet.Header>
      <div className="flex flex-col gap-4 p-4">
        <Badge variant="success">Approved</Badge>
        <Field.Root name="sheetNote">
          <Field.Label>Delivery note</Field.Label>
          <Field.Control defaultValue="Deliver to dock 3" />
        </Field.Root>
      </div>
      <Sheet.Footer>
        <Sheet.Close render={<Button variant="outline" />}>Close</Sheet.Close>
        <Button>Save</Button>
      </Sheet.Footer>
    </Sheet.Content>
  </Sheet.Root>
);

const DeleteDialog = () => (
  <Dialog.Root>
    <Dialog.Trigger render={<Button variant="destructive" />}>Delete order</Dialog.Trigger>
    <Dialog.Content>
      <Dialog.Header>
        <Dialog.Title>Delete PO-2043?</Dialog.Title>
        <Dialog.Description>
          This removes the order and its 4 line items. It cannot be undone.
        </Dialog.Description>
      </Dialog.Header>
      <Dialog.Footer>
        <Dialog.Close render={<Button variant="outline" />}>Cancel</Dialog.Close>
        <Button variant="destructive">Delete</Button>
      </Dialog.Footer>
    </Dialog.Content>
  </Dialog.Root>
);

const ApproveDialog = () => (
  <Dialog.Root>
    <Dialog.Trigger render={<Button />}>Approve order</Dialog.Trigger>
    <Dialog.Content>
      <Dialog.Header>
        <Dialog.Title>Approve PO-2044</Dialog.Title>
        <Dialog.Description>The order will be sent to Meridian Fasteners.</Dialog.Description>
      </Dialog.Header>
      <Dialog.Footer>
        <Dialog.Close render={<Button variant="outline" />}>Cancel</Dialog.Close>
        <Button>Approve</Button>
      </Dialog.Footer>
    </Dialog.Content>
  </Dialog.Root>
);

const RowMenu = () => {
  const [flagged, setFlagged] = useState(true);
  const [view, setView] = useState("list");
  return (
    <Menu.Root>
      <Menu.Trigger render={<Button variant="outline" />}>
        <EllipsisVerticalIcon aria-hidden /> Open menu
      </Menu.Trigger>
      <Menu.Content>
        <Menu.Group>
          <Menu.GroupLabel>PO-2043</Menu.GroupLabel>
          <Menu.Item>Edit</Menu.Item>
          <Menu.Item>Duplicate</Menu.Item>
          <Menu.Item disabled>Archive</Menu.Item>
        </Menu.Group>
        <Menu.Separator />
        <Menu.CheckboxItem checked={flagged} onCheckedChange={setFlagged}>
          <Menu.CheckboxItemIndicator>✓</Menu.CheckboxItemIndicator>
          Flag for review
        </Menu.CheckboxItem>
        <Menu.RadioGroup value={view} onValueChange={setView}>
          {["list", "board"].map((v) => (
            <Menu.RadioItem key={v} value={v}>
              <Menu.RadioItemIndicator>●</Menu.RadioItemIndicator>
              {v === "list" ? "List view" : "Board view"}
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Content>
    </Menu.Root>
  );
};

export const OverlaysSection = () => (
  <Section title="Overlays" description="Open each trigger to see the popup colours">
    <Group name="Tooltip" note="hover or focus the buttons">
      <Tooltip.Provider>
        <Tooltip.Root>
          <Tooltip.Trigger render={<Button variant="outline" />}>Hover for tooltip</Tooltip.Trigger>
          <Tooltip.Content>Expected delivery: 28 Nov</Tooltip.Content>
        </Tooltip.Root>
        <Tooltip.Root>
          <Tooltip.Trigger render={<Button size="icon" variant="ghost" />}>
            <PencilIcon aria-hidden />
            <span className="sr-only">Edit</span>
          </Tooltip.Trigger>
          <Tooltip.Content>Edit order</Tooltip.Content>
        </Tooltip.Root>
      </Tooltip.Provider>
    </Group>
    <Group name="Menu" note="group, checkbox, radio, disabled item">
      <RowMenu />
    </Group>
    <Group name="Dialog" note="primary and destructive">
      <ApproveDialog />
      <DeleteDialog />
    </Group>
    <Group name="Sheet" note="side panel from the right">
      <SheetDemo />
    </Group>
  </Section>
);
