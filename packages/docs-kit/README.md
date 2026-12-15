# @tailor-platform/app-shell-docs-kit

Internal, unpublished tooling for the app-shell documentation pipeline. It turns
authored **source** under `docs-src/` into the generated docs under `docs/`, the
`docs-manifest.json` integrity baseline, and the consumer `app-shell-patterns`
skill — deterministically, with no LLM.

## What it does

- **Extract** the public type surface from `index.ts` (ts-morph) and hash it, so a
  doc can be tied to the exports it documents and drift is detectable.
- **Reconcile coverage** against `index.ts` both ways: an exported symbol no unit
  covers (advisory while `policy.coverage.enforce` is off), and a unit that owns no export
  or documents a non-exported symbol (always blocks).
- **Assemble** each unit's Markdown from its outline (prose verbatim), extracted
  example fences, and opt-in auto prop tables (`<!-- api -->`).
- **Emit** the consumer skills (`outputs.skills`) from the generated docs + the templates in `docs-src/skill/<name>/`. Every docs output dir must reach a skill or be listed under `policy.skills.unclaimed` with a reason, so a new docs category can't silently ship to no consumer.
- **Emit** the docs shipped in the published package (`outputs.agents`): the docs themselves, and a guide at the docs root's `AGENTS.md` that indexes them, from `docs-src/agents/AGENTS.guide.template.md`. Consumers import the guide from their own `AGENTS.md`, so its path is a public contract. Skills list paths under that docs root and leave pointer stubs under `references/` where copies used to be, so `outputs.agents` is required.

Skill IDs are the keys in `outputs.skills`, independent of their output directories. The
manifest records each skill's repo-relative `SKILL.md` path as `output`. The `template` records
the authored source path and hash before table expansion or version stamping.
All other outputs, including the rewritten migrations guide, are recorded under their source
unit's `skillReferences` by skill ID and path under `references/`.
The check compares reference paths and source units, not shipped content hashes; committed
Markdown is still checked against each unit's `outputMd` hash. The package guide follows the
same rule as the skills: the manifest records its path and authored template hash, not the hash
of the expanded index. Check still validates the expanded guide's sections, placeholders, and
size budget.

## CLI

```bash
docs-kit sync   # regenerate docs/, the manifest, and the skill (idempotent)
docs-kit check  # fail on blocking drift or broken local Markdown links
```

Run them from the repo root with `pnpm docs:sync` or `pnpm docs:check`.
`--root <dir>` overrides the working directory (defaults to cwd). If the generated
output is in sync, `check` validates Markdown link paths against the repository.
It skips external URLs and does not validate heading fragments.

## Authoring

Edit only `docs-src/**/*.docs.outline.md` (intent) and their sibling
`*.docs.examples.tsx` (runnable examples), then run `docs:sync`. Everything under
`docs/` is generated and must never be hand-edited. See
[`decisions/documentation-management-overhaul.md`](../../decisions/documentation-management-overhaul.md)
and the `resync-docs` skill.

## Layout

| File                                       | Role                                                     |
| ------------------------------------------ | -------------------------------------------------------- |
| `project.ts`                               | type-surface extractor + hasher, prop/default extraction |
| `coverage.ts`                              | two-way `index.ts` reconciliation                        |
| `assemble.ts`                              | outline + examples + API tables → Markdown               |
| `skill.ts`                                 | consumer-skill emitter                                   |
| `agents.ts`                                | package docs + `AGENTS.md` guide emitter                 |
| `outline.ts` / `config.ts` / `manifest.ts` | discovery, config, manifest I/O                          |
| `sync.ts` / `check.ts` / `cli.ts`          | commands                                                 |
