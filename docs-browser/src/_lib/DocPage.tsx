import {
  createContext,
  memo,
  type ComponentProps,
  startTransition,
  useCallback,
  useContext,
  useId,
  useOptimistic,
  useRef,
} from "react";
import { MaximizeIcon, MinimizeIcon } from "lucide-react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";

import {
  Button,
  Combobox,
  Layout,
  Link,
  Table,
  Tabs,
  useLocation,
  useNavigate,
} from "@tailor-platform/app-shell";

import { type DocUnit, units } from "../docs";
import { ALL_EXAMPLES, type Example, selectedExample } from "../document-examples";

/** Rewrite a relative `*.md` doc link to its docs-browser route. Links are
 * authored against the generated tree (`docs/…`), which is not the route shape
 * — `docs/api/guards/hidden.md` is served at `/api/guards/hidden`, and the root
 * guides are served under `/guides/`. So resolve in doc-space against the
 * current unit's output path, then look the target up. Returns null for
 * external links, in-page anchors, non-`.md` targets, and docs that aren't
 * units — left untouched, so the raw `.md` stays browsable on GitHub. */
const routeByOutput = new Map(units.map((u) => [u.output, u.route]));

function mdHrefToRoute(href: string, output: string): string | null {
  if (/^(https?:|mailto:|#)/.test(href)) return null;
  const [path, hash] = href.split("#");
  if (!/\.md$/.test(path)) return null;
  const target = new URL(path, `http://x/${output}`).pathname.replace(/^\//, "");
  const route = routeByOutput.get(target);
  if (!route) return null;
  return hash ? `${route}#${hash}` : route;
}

const codeBlockClass = "bg-muted text-foreground overflow-x-auto rounded-lg p-4 font-mono text-sm";

const OpenExampleContext = createContext<((example: Example) => void) | null>(null);

function OpenExampleButton({ example, paneId }: { example: Example; paneId: string }) {
  const openExample = useContext(OpenExampleContext);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-controls={paneId}
      onClick={() => openExample?.(example)}
    >
      Open example: {example.label}
    </Button>
  );
}

const DocArticle = memo(function DocArticle({ unit, paneId }: { unit: DocUnit; paneId: string }) {
  const byId = new Map(unit.examples.map((example) => [example.id, example]));

  const components = {
    "example-preview": ({
      name,
      node,
    }: {
      name?: string;
      node?: { properties?: { name?: string } };
    }) => {
      const example = byId.get(name ?? node?.properties?.name ?? "");
      return example ? <OpenExampleButton example={example} paneId={paneId} /> : null;
    },

    // Headings — no app-shell typography primitive yet, so give the docs a
    // simple scale with semantic tokens (theme-aware in light/dark).
    h1: ({ node, ...props }: ComponentProps<"h1"> & { node?: unknown }) => (
      <h1 className="text-foreground text-3xl font-semibold tracking-tight" {...props} />
    ),
    h2: ({ node, ...props }: ComponentProps<"h2"> & { node?: unknown }) => (
      <h2
        className="text-foreground border-border mt-6 border-b pb-1.5 text-xl font-semibold tracking-tight"
        {...props}
      />
    ),
    h3: ({ node, ...props }: ComponentProps<"h3"> & { node?: unknown }) => (
      <h3 className="text-foreground mt-4 text-lg font-semibold" {...props} />
    ),
    h4: ({ node, ...props }: ComponentProps<"h4"> & { node?: unknown }) => (
      <h4 className="text-foreground mt-2 font-semibold" {...props} />
    ),

    // Code — a tidy, distinct surface + monospace (no real syntax highlighting
    // yet). The same styles apply to standalone fences AND the Code tab; a
    // fenced block is `pre > code`, so `pre` resets the inline `code` chip for
    // its child. Inline `code` (in prose, tables, headings) keeps the chip.
    pre: ({ node, ...props }: ComponentProps<"pre"> & { node?: unknown }) => (
      <pre
        className={`${codeBlockClass} my-4 [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-sm`}
        {...props}
      />
    ),
    code: ({ node, className, ...props }: ComponentProps<"code"> & { node?: unknown }) => (
      <code
        className={`bg-muted text-foreground rounded px-1.5 py-0.5 font-mono text-[0.85em] ${className ?? ""}`}
        {...props}
      />
    ),

    // Dogfood the AppShell Table for every markdown table — remark-gfm emits
    // basic 2-D tables, so each element maps 1:1 onto a Table sub-component
    // (`node` is react-markdown's hast node, not a DOM prop; drop it).
    table: ({ node, ...props }: ComponentProps<"table"> & { node?: unknown }) => (
      <Table.Root {...props} />
    ),
    thead: ({ node, ...props }: ComponentProps<"thead"> & { node?: unknown }) => (
      <Table.Header {...props} />
    ),
    tbody: ({ node, ...props }: ComponentProps<"tbody"> & { node?: unknown }) => (
      <Table.Body {...props} />
    ),
    tfoot: ({ node, ...props }: ComponentProps<"tfoot"> & { node?: unknown }) => (
      <Table.Footer {...props} />
    ),
    tr: ({ node, ...props }: ComponentProps<"tr"> & { node?: unknown }) => <Table.Row {...props} />,
    // `align` is remark-gfm's deprecated string attr; drop it (alignment also
    // arrives as inline `style`, which Table.Head/Cell honor) so it doesn't
    // clash with Table's typed `align`.
    th: ({ node, align, ...props }: ComponentProps<"th"> & { node?: unknown }) => (
      <Table.Head className="whitespace-normal! align-top" {...props} />
    ),
    td: ({ node, align, ...props }: ComponentProps<"td"> & { node?: unknown }) => (
      <Table.Cell className="whitespace-normal! align-top break-words" {...props} />
    ),
    caption: ({ node, ...props }: ComponentProps<"caption"> & { node?: unknown }) => (
      <Table.Caption {...props} />
    ),

    // Blockquotes as light callout panels — the docs use `> **Note:** …` /
    // `> ⚠️ **Warning** …` as pseudo-admonitions, which Preflight leaves flat.
    blockquote: ({ node, ...props }: ComponentProps<"blockquote"> & { node?: unknown }) => (
      <blockquote
        className="border-primary/60 bg-muted/40 text-foreground my-4 rounded-r-md border-l-2 py-2 pr-3 pl-4 [&>p]:my-1.5 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0"
        {...props}
      />
    ),

    // Lists — Preflight strips markers + indent and there is no prose wrapper,
    // so restore discs / decimals and indentation explicitly.
    ul: ({ node, ...props }: ComponentProps<"ul"> & { node?: unknown }) => (
      <ul className="my-3 list-disc space-y-1 pl-6 [&_ul]:my-1 [&_ol]:my-1" {...props} />
    ),
    ol: ({ node, ...props }: ComponentProps<"ol"> & { node?: unknown }) => (
      <ol className="my-3 list-decimal space-y-1 pl-6 [&_ul]:my-1 [&_ol]:my-1" {...props} />
    ),
    li: ({ node, ...props }: ComponentProps<"li"> & { node?: unknown }) => (
      <li className="leading-relaxed" {...props} />
    ),

    // Cross-doc links target the source `.md` files; rewrite to browser routes
    // at render time (external links + in-page anchors pass through unchanged).
    a: ({ node, href, ...props }: ComponentProps<"a"> & { node?: unknown }) => {
      const to = href ? mdHrefToRoute(href, unit.output) : null;
      return to ? <Link to={to} {...props} /> : <a href={href} {...props} />;
    },
  } as Components;

  return (
    <article className="flex min-w-0 max-w-3xl flex-col gap-4 leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={components}
      >
        {unit.markdown}
      </ReactMarkdown>
    </article>
  );
});

function searchWithParam(search: string, name: string, value: string | null): string {
  const params = new URLSearchParams(search);
  if (params.get(name) === value) return search;
  if (value === null) params.delete(name);
  else params.set(name, value);
  return params.size ? `?${params}` : "";
}

function DocContent({ unit }: { unit: DocUnit }) {
  const { examples } = unit;
  const { search, hash, state } = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(search);
  const selection = selectedExample(examples, params.get("example"));
  const [comboboxSelection, setComboboxSelection] = useOptimistic(selection);
  const selected = selection && "Component" in selection ? selection : null;
  const expanded = params.get("full") === "1";
  const paneId = useId();
  const documentId = `${paneId}-document`;
  const grid = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLElement>(null);

  const setQueryParam = useCallback(
    (name: string, value: string | null) => {
      const next = searchWithParam(search, name, value);
      if (next === search) return;
      return navigate({ search: next, hash }, { replace: true, preventScrollReset: true, state });
    },
    [search, hash, state, navigate],
  );

  const selectExample = useCallback(
    (example: Pick<Example, "id"> | null) => setQueryParam("example", example?.id ?? ""),
    [setQueryParam],
  );

  const openExample = useCallback(
    (example: Example) => {
      void selectExample(example);
      if (grid.current && !getComputedStyle(grid.current).getPropertyValue("--docs-split")) {
        pane.current?.focus({ preventScroll: true });
        pane.current?.scrollIntoView({ block: "start" });
      }
    },
    [selectExample],
  );

  const header = <Layout.Header title={unit.title ?? unit.slug} />;
  const article = (
    <OpenExampleContext value={openExample}>
      <DocArticle unit={unit} paneId={paneId} />
    </OpenExampleContext>
  );
  if (examples.length === 0) {
    return (
      <Layout className="px-4 md:px-8">
        {header}
        <Layout.Column>{article}</Layout.Column>
      </Layout>
    );
  }

  return (
    <div className="@container flex grow shrink-0 flex-col">
      <div
        ref={grid}
        className={`grid grid-cols-1 items-start gap-y-6 @min-[52rem]:grow ${expanded ? "" : "@min-[52rem]:h-[calc(100svh-var(--appshell-topbar-h))] @min-[52rem]:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] @min-[52rem]:grid-rows-[minmax(0,1fr)] @min-[52rem]:[--docs-split:1]"}`}
      >
        <div
          id={documentId}
          hidden={expanded}
          role="region"
          aria-label="Document"
          tabIndex={0}
          className="min-w-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring @min-[52rem]:min-h-0 @min-[52rem]:self-stretch @min-[52rem]:overflow-y-auto"
        >
          <div className="flex flex-col gap-4 px-4 pb-4 md:px-8">
            {header}
            {article}
          </div>
        </div>
        <div
          hidden={expanded}
          aria-hidden="true"
          className="h-px self-stretch bg-border @min-[52rem]:h-auto"
        />
        <aside
          id={paneId}
          ref={pane}
          aria-label="Example"
          tabIndex={-1}
          data-doc-example-pane=""
          className="min-w-0 @min-[52rem]:min-h-0 @min-[52rem]:self-stretch"
        >
          <Tabs.Root
            defaultValue="preview"
            variant="line"
            className={`flex min-w-0 flex-col ${expanded ? "max-h-[calc(100svh-var(--appshell-topbar-h))]" : "@min-[52rem]:max-h-full"}`}
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border p-2">
              <Combobox
                aria-label="Choose an example"
                placeholder="Choose an example"
                className="min-w-0 flex-1 basis-44"
                items={[ALL_EXAMPLES, ...examples]}
                mapItem={({ id, label }) => ({ key: id, label })}
                value={comboboxSelection}
                onValueChange={(option) => {
                  // Keep the new label visible while the URL update is pending.
                  startTransition(async () => {
                    setComboboxSelection(option);
                    await selectExample(option);
                  });
                }}
              />
              <div className="ml-auto flex items-center gap-2">
                {selected && (
                  <div className="border-b border-border">
                    <Tabs.List aria-label="Example view">
                      <Tabs.Tab value="preview">Preview</Tabs.Tab>
                      <Tabs.Tab value="code">Code</Tabs.Tab>
                    </Tabs.List>
                  </div>
                )}
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  title={expanded ? "Show document" : "Expand example"}
                  aria-label={expanded ? "Show document" : "Expand example"}
                  aria-controls={documentId}
                  aria-expanded={!expanded}
                  onClick={() => void setQueryParam("full", expanded ? null : "1")}
                >
                  {expanded ? (
                    <MinimizeIcon aria-hidden="true" />
                  ) : (
                    <MaximizeIcon aria-hidden="true" />
                  )}
                </Button>
              </div>
            </div>
            {/* Position hidden form controls inside the preview's scroll area. */}
            {selection === ALL_EXAMPLES ? (
              <div
                role="region"
                aria-label="All examples"
                tabIndex={0}
                className="relative min-h-0 divide-y divide-border overflow-auto p-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                {examples.map((example) => (
                  <section key={example.id} className="space-y-3 py-6 first:pt-0">
                    <h2 className="text-foreground text-lg font-semibold">
                      <Link
                        to={{ search: searchWithParam(search, "example", example.id), hash }}
                        replace
                        preventScrollReset
                        state={state}
                        className="no-underline underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                        onClick={(event) => {
                          if (
                            event.button === 0 &&
                            !event.metaKey &&
                            !event.ctrlKey &&
                            !event.shiftKey &&
                            !event.altKey
                          ) {
                            pane.current?.focus({ preventScroll: true });
                          }
                        }}
                      >
                        {example.label}
                      </Link>
                    </h2>
                    <example.Component />
                  </section>
                ))}
              </div>
            ) : selected ? (
              <>
                <Tabs.Panel value="preview" className="relative mt-0! min-h-0 overflow-auto p-3">
                  <selected.Component key={selected.id} />
                </Tabs.Panel>
                <Tabs.Panel value="code" className="mt-0! min-h-0 overflow-auto p-2">
                  <pre className={codeBlockClass}>
                    <code>{selected.code}</code>
                  </pre>
                </Tabs.Panel>
              </>
            ) : (
              <p className="text-muted-foreground p-2 text-sm">Select an example to get started.</p>
            )}
          </Tabs.Root>
        </aside>
      </div>
    </div>
  );
}

export function DocPage({ slug }: { slug: string }) {
  const unit = units.find((u) => u.slug === slug);
  if (unit) return <DocContent key={unit.route} unit={unit} />;

  return (
    <Layout className="px-4 md:px-8">
      <Layout.Header title="Not found" />
      <Layout.Column>Unknown doc unit: {slug}</Layout.Column>
    </Layout>
  );
}
