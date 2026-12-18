import { useRef, useState } from "react";
import {
  Button,
  Combobox,
  Dialog,
  Text,
  type ComboboxAsyncFetcher,
} from "@tailor-platform/app-shell";

export function BasicUsage() {
  return (
    <Combobox
      items={["Apple", "Banana", "Cherry"]}
      placeholder="Search fruits..."
      onValueChange={(value) => console.log(value)}
    />
  );
}

export function GroupedItems() {
  const fruits = [
    { label: "Citrus", items: ["Orange", "Lemon", "Lime"] },
    { label: "Berries", items: ["Strawberry", "Blueberry"] },
  ];

  return (
    <Combobox items={fruits} aria-label="Grouped fruit search" placeholder="Search fruits..." />
  );
}

export function MultiSelect() {
  return (
    <Combobox
      items={["Red", "Green", "Blue"]}
      multiple
      aria-label="Colors"
      placeholder="Pick colors"
      onValueChange={(colors) => console.log(colors)}
    />
  );
}

export function CreatableItems() {
  type Tag = { id: string; name: string };
  const [tags, setTags] = useState<Tag[]>([
    { id: "1", name: "Bug" },
    { id: "2", name: "Feature" },
  ]);
  const [selected, setSelected] = useState<Tag | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <Combobox
        items={tags}
        mapItem={(tag) => ({ label: tag.name, key: tag.id })}
        value={selected}
        onValueChange={setSelected}
        onCreateItem={(name) => {
          const tag: Tag = { id: crypto.randomUUID(), name };
          setTags((previous) => [...previous, tag]);
          return tag;
        }}
        aria-label="Tag"
        placeholder="Search or create a tag..."
      />
      <Text.p>Selected tag: {selected?.name ?? "None"}</Text.p>
    </div>
  );
}

export function ConfirmCreation() {
  type Tag = { name: string };
  const [tags, setTags] = useState<Tag[]>([{ name: "Bug" }, { name: "Feature" }]);
  const [request, setRequest] = useState<{
    tag: Tag;
    resolve: (value: Tag | false) => void;
  } | null>(null);

  const complete = (confirmed: boolean) => {
    if (!request) return;
    if (confirmed) setTags((previous) => [...previous, request.tag]);
    request.resolve(confirmed ? request.tag : false);
    setRequest(null);
  };

  return (
    <>
      <Combobox
        items={tags}
        mapItem={(tag) => ({ key: tag.name, label: tag.name })}
        aria-label="Tag with confirmation"
        placeholder="Search or create a tag"
        onCreateItem={(name) => new Promise((resolve) => setRequest({ tag: { name }, resolve }))}
      />
      <Dialog.Root
        open={request !== null}
        onOpenChange={(open) => {
          if (!open) complete(false);
        }}
      >
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Create tag</Dialog.Title>
            <Dialog.Description>
              Add “{request?.tag.name}” to the available tags?
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Footer>
            <Dialog.Close render={<Button variant="outline" />}>Cancel</Dialog.Close>
            <Button onClick={() => complete(true)}>Create tag</Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}

export function AsyncMultipleCreation() {
  type Tag = { name: string };
  const [tags, setTags] = useState<Tag[]>([{ name: "Bug" }, { name: "Feature" }]);
  const [selected, setSelected] = useState<Tag[]>([]);

  return (
    <div className="space-y-3">
      <Combobox
        items={tags}
        mapItem={(tag) => ({ key: tag.name, label: tag.name })}
        multiple
        value={selected}
        onValueChange={setSelected}
        aria-label="Create multiple tags"
        placeholder="Search or create tags"
        onCreateItem={async (name: string) => {
          await new Promise((resolve) => setTimeout(resolve, 600));
          const tag = { name };
          setTags((previous) => [...previous, tag]);
          return tag;
        }}
      />
      <Text.p role="status">
        Selected: {selected.map((tag) => tag.name).join(", ") || "None"}
      </Text.p>
    </div>
  );
}

export function AsyncLoading() {
  type User = { id: string; name: string };
  const [users] = useState<User[]>([
    { id: "1", name: "Alex Rivera" },
    { id: "2", name: "Morgan Lee" },
    { id: "3", name: "Sam Taylor" },
  ]);
  const [selected, setSelected] = useState<User | null>(null);
  const fetcher: ComboboxAsyncFetcher<User> = async (query, { signal }) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    signal.throwIfAborted();
    return users.filter((user) => user.name.toLowerCase().includes((query ?? "").toLowerCase()));
  };

  return (
    <div className="flex flex-col gap-3">
      <Combobox.Async
        fetcher={fetcher}
        mapItem={(user) => ({ label: user.name, key: user.id })}
        value={selected}
        onValueChange={setSelected}
        aria-label="User search"
        placeholder="Search users..."
        loadingText="Loading users..."
        emptyText="No users found."
      />
      <Text.p>Selected user: {selected?.name ?? "None"}</Text.p>
    </div>
  );
}

export function AsyncMultipleWithRetry() {
  const failFirst = useRef(true);
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <div className="space-y-3">
      <Combobox.Async<string>
        multiple
        fetcher={async (query, { signal }) => {
          await new Promise((resolve) => setTimeout(resolve, 350));
          signal.throwIfAborted();
          if (failFirst.current) {
            failFirst.current = false;
            throw new Error("Simulated connection failure");
          }
          return ["Alex Rivera", "Morgan Lee", "Sam Taylor"].filter((name) =>
            name.toLowerCase().includes((query ?? "").toLowerCase()),
          );
        }}
        value={selected}
        onValueChange={setSelected}
        aria-label="Reviewers"
        placeholder="Search for reviewers"
        errorText="Couldn't load reviewers."
        retryText="Retry search"
      />
      <Text.p role="status">Selected: {selected.join(", ") || "None"}</Text.p>
    </div>
  );
}

export function AccessibleName() {
  return <Combobox items={["Apple", "Banana", "Cherry"]} aria-label="Fruit filter" />;
}
