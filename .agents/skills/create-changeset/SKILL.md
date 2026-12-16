---
name: create-changeset
description: "Creates a changeset for version management. Use when: finishing a feature, preparing a release, after making changes that affect end-users, running npx changeset, creating a changelog entry."
---

# Create Changeset

Create a changeset file for the current branch's changes using the changesets versioning system. This project publishes `@tailor-platform/app-shell` to NPM via changesets.

## When to Create Changesets

**DO create changesets for changes that affect end-users:**

- New features (new components, hooks, utilities)
- Bug fixes that change behavior
- API changes (new props, changed function signatures)
- Breaking changes
- Performance improvements
- Documentation that affects API usage

**DO NOT create changesets for:**

- Internal refactoring that doesn't change behavior
- Removing unused dependencies
- Build/dev tooling changes
- Test-only changes
- Code style/formatting changes
- Internal type changes that don't affect public API

**Note:** Internal refactoring that changes user-facing dependencies (e.g., migrating from Radix UI to Base UI) should still get a **patch** changeset, even if the public API is unchanged. Users may be affected by transitive dependency changes.

## Procedure

### Step 1: Review Changes

Review all changes in the current branch to understand what was modified:

```
git diff main --stat
```

If you need more detail on specific files, inspect them individually.

### Step 2: Determine Bump Type

Choose the bump type using AppShell's SemVer policy:

- **patch**: Backward-compatible bug fixes and small improvements.
- **minor**: New features and, as a project-specific exception to strict SemVer, the default for changes that may break backward compatibility. Pair the bump with a migration guide entry.
- **major**: Use only when a human maintainer explicitly decides to make a major release. Never infer a major bump from a breaking change alone.

For changes that may break backward compatibility, add an entry to the [migration guide source](../../../docs-src/guides/migrations.docs.outline.md) that explains who is affected, what can break, and how to migrate. Follow [Resync Docs](../resync-docs/SKILL.md) to regenerate [`docs/migrations.md`](../../../docs/migrations.md); don't edit the generated guide directly. If there is no practical migration path, ask a human maintainer how to proceed rather than choosing `major` yourself.

### Step 3: Write the Changeset File

Create a new markdown file under `.changeset/` with a random kebab-case name (e.g., `.changeset/cool-dogs-fly.md`).

The file format is:

```markdown
---
"@tailor-platform/app-shell": <bump-type>
---

<summary>
```

#### Summary Guidelines

- Write 2-3 lines describing the change from an end-user perspective
- For API-level changes, include minimal code examples showing how to use the new API
- For potentially breaking changes, call out the compatibility impact and provide before/after migration examples where useful
- For a UI-foundation dependency bump (`@base-ui/react` and similar), state the from→to versions and list each behaviour or test-visible change. Find them by reviewing the snapshot diffs in the PR: an updated snapshot is a render change that consumer tests can hit too. "Picks up upstream fixes" is not enough on its own.
- Include usage examples for new components, hooks, or utilities

#### Example — Minor (new feature):

````markdown
---
"@tailor-platform/app-shell": minor
---

Add `DescriptionCard` component for displaying structured field data in a responsive grid layout.

```tsx
import { DescriptionCard } from "@tailor-platform/app-shell";

<DescriptionCard
  fields={[
    { label: "Name", value: "Alice" },
    { label: "Email", value: "alice@example.com" },
  ]}
/>;
```
````

#### Example — Patch (bug fix):

```markdown
---
"@tailor-platform/app-shell": patch
---

Fix sidebar not collapsing properly on mobile viewports when navigating between pages.
```

#### Example — Minor (breaking change, paired with a migration guide entry):

````markdown
---
"@tailor-platform/app-shell": minor
---

Replace `accessControl` with a `guards` array on `defineModule` and `defineResource`. Guards run in order, and the first non-`pass` result stops the chain.

Before:

```tsx
defineResource({
  path: "admin",
  component: AdminPage,
  accessControl: async () => ({ state: (await isAdmin()) ? "visible" : "hidden" }),
});
```

After:

```tsx
import { defineResource, hidden, pass } from "@tailor-platform/app-shell";

defineResource({
  path: "admin",
  component: AdminPage,
  guards: [async () => ((await isAdmin()) ? pass() : hidden())],
});
```
````
