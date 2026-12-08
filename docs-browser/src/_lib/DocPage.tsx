import { memo, type ComponentProps, type ReactNode } from "react";
import ReactMarkdown, { type Components, type ExtraProps } from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";

import {
  ItemList,
  Layout,
  Link,
  Table,
  Tabs,
  Text,
  useLocation,
  useNavigate,
} from "@tailor-platform/app-shell";

import { type DocUnit, units } from "../docs";
import { type Example } from "../document-examples";
import { rehypeDocumentStructure, type TocEntry } from "../document-structure";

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
const previewClass = "relative overflow-x-auto p-4";

function InlineExample({ example }: { example: Example }) {
  return (
    <div className="min-w-0 rounded-lg border border-border">
      <Tabs.Root defaultValue="preview" variant="line">
        <Tabs.List aria-label={`${example.label} example`} className="border-b border-border px-4">
          <Tabs.Tab value="preview">Preview</Tabs.Tab>
          <Tabs.Tab value="code">Code</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="preview" className={`mt-0! ${previewClass}`}>
          <example.Component />
        </Tabs.Panel>
        <Tabs.Panel value="code" className="mt-0!">
          <pre className={`${codeBlockClass} rounded-t-none`}>
            <code>{example.code}</code>
          </pre>
        </Tabs.Panel>
      </Tabs.Root>
    </div>
  );
}

function DocumentBody({
  title,
  toc,
  examples,
  children,
}: {
  title: string;
  toc: TocEntry[];
  examples: Example[];
  children: ReactNode;
}) {
  const hasExamples = examples.length > 0;
  const { search, hash, state } = useLocation();
  const navigate = useNavigate();
  const selectedView = new URLSearchParams(search).get("view") === "examples" ? "examples" : "docs";
  const body = (
    <div className="@container">
      <div
        className={
          toc.length
            ? "grid min-w-0 items-start gap-6 @min-[48rem]:grid-cols-[minmax(0,1fr)_19rem] @min-[48rem]:gap-x-12"
            : undefined
        }
      >
        {toc.length > 0 && (
          <nav
            aria-label="On this page"
            className="min-w-0 @min-[48rem]:sticky @min-[48rem]:top-9 @min-[48rem]:order-last"
          >
            <div
              aria-hidden="true"
              className="text-muted-foreground mb-2 px-2 text-sm font-semibold"
            >
              On this page
            </div>
            <ItemList.Root className="max-h-48 overflow-y-auto p-1 @min-[48rem]:max-h-[calc(100svh-var(--appshell-topbar-h)-5rem)]">
              {toc.map(({ id, label, depth }) => (
                <ItemList.Item
                  key={id}
                  render={<a href={`#${encodeURIComponent(id)}`} />}
                  className="min-h-8 h-auto! [&_[data-slot=item-list-label]]:whitespace-normal! [&_[data-slot=item-list-label]]:wrap-anywhere"
                  style={{ paddingInlineStart: `${0.5 + depth * 0.75}rem` }}
                >
                  {label}
                </ItemList.Item>
              ))}
            </ItemList.Root>
          </nav>
        )}
        <article className="doc-article flex min-w-0 flex-col gap-4 leading-relaxed">
          {children}
        </article>
      </div>
    </div>
  );

  const layout = (
    <Layout
      className={`mx-auto px-4 md:px-8 [&>[data-layout-header]]:border-b [&>[data-layout-header]]:border-border [&>[data-layout-header]]:pb-3 ${toc.length ? "max-w-[88rem]" : "max-w-[66rem]"} ${hasExamples ? "[&>[data-layout-header]>div:first-child]:flex-wrap [&>[data-layout-header]>div:first-child]:gap-2" : ""}`}
    >
      <Layout.Header
        title={title}
        actions={
          hasExamples
            ? [
                <Tabs.List key="view" aria-label="Page view">
                  <Tabs.Tab value="docs">Docs</Tabs.Tab>
                  <Tabs.Tab value="examples">Examples</Tabs.Tab>
                </Tabs.List>,
              ]
            : undefined
        }
      />
      <Layout.Column>
        {hasExamples ? (
          <>
            <Tabs.Panel value="docs" className="mt-0!">
              {body}
            </Tabs.Panel>
            <Tabs.Panel value="examples" className="mt-0! space-y-6">
              {examples.map((example) => (
                <section key={example.id} className="space-y-4">
                  <Text.h2 variant="heading-sm">{example.label}</Text.h2>
                  <div className={`${previewClass} rounded-lg border border-border`}>
                    <example.Component />
                  </div>
                </section>
              ))}
            </Tabs.Panel>
          </>
        ) : (
          body
        )}
      </Layout.Column>
    </Layout>
  );

  return hasExamples ? (
    <Tabs.Root
      value={selectedView}
      onValueChange={(view) => {
        if (view === selectedView) return;
        const params = new URLSearchParams(search);
        if (view === "examples") params.set("view", "examples");
        else params.delete("view");
        const query = params.toString();
        void navigate(
          { search: query ? `?${query}` : "", hash },
          { preventScrollReset: true, state },
        );
      }}
      variant="capsule"
      size="sm"
    >
      {layout}
    </Tabs.Root>
  ) : (
    layout
  );
}

const DocArticle = memo(function DocArticle({ unit }: { unit: DocUnit }) {
  const byId = new Map(unit.examples.map((example) => [example.id, example]));

  const components = {
    "doc-body": ({ node, children }: ExtraProps & { children?: ReactNode }) => {
      const data = node?.data as { toc?: TocEntry[] } | undefined;
      return (
        <DocumentBody
          title={unit.title ?? unit.slug}
          toc={data?.toc ?? []}
          examples={unit.examples}
        >
          {children}
        </DocumentBody>
      );
    },
    "example-preview": ({ node }: ExtraProps) => {
      const example = byId.get(String(node?.properties.name ?? ""));
      return example ? <InlineExample example={example} /> : null;
    },

    h1: ({ node, ...props }: ComponentProps<"h1"> & ExtraProps) => (
      <h1 className="text-foreground text-3xl font-semibold tracking-tight" {...props} />
    ),
    h2: ({ node, ...props }: ComponentProps<"h2"> & ExtraProps) => (
      <h2
        className="text-foreground border-border mt-6 border-b pb-1.5 text-xl font-semibold tracking-tight"
        {...props}
      />
    ),
    h3: ({ node, ...props }: ComponentProps<"h3"> & ExtraProps) => (
      <h3 className="text-foreground mt-4 text-lg font-semibold" {...props} />
    ),
    h4: ({ node, ...props }: ComponentProps<"h4"> & ExtraProps) => (
      <h4 className="text-foreground mt-2 font-semibold" {...props} />
    ),

    pre: ({ node, ...props }: ComponentProps<"pre"> & ExtraProps) => (
      <pre
        className={`${codeBlockClass} my-4 [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-sm`}
        {...props}
      />
    ),
    code: ({ node, className, ...props }: ComponentProps<"code"> & ExtraProps) => (
      <code
        className={`bg-muted text-foreground rounded px-1.5 py-0.5 font-mono text-[0.85em] ${className ?? ""}`}
        {...props}
      />
    ),

    // Dogfood the AppShell Table for every markdown table.
    table: ({ node, ...props }: ComponentProps<"table"> & ExtraProps) => <Table.Root {...props} />,
    thead: ({ node, ...props }: ComponentProps<"thead"> & ExtraProps) => (
      <Table.Header {...props} />
    ),
    tbody: ({ node, ...props }: ComponentProps<"tbody"> & ExtraProps) => <Table.Body {...props} />,
    tfoot: ({ node, ...props }: ComponentProps<"tfoot"> & ExtraProps) => (
      <Table.Footer {...props} />
    ),
    tr: ({ node, ...props }: ComponentProps<"tr"> & ExtraProps) => <Table.Row {...props} />,
    // `align` is remark-gfm's deprecated string attr; drop it (alignment also
    // arrives as inline `style`, which Table.Head/Cell honor).
    th: ({ node, align, ...props }: ComponentProps<"th"> & ExtraProps) => (
      <Table.Head className="whitespace-normal! align-top" {...props} />
    ),
    td: ({ node, align, ...props }: ComponentProps<"td"> & ExtraProps) => (
      <Table.Cell className="whitespace-normal! align-top break-words" {...props} />
    ),
    caption: ({ node, ...props }: ComponentProps<"caption"> & ExtraProps) => (
      <Table.Caption {...props} />
    ),

    blockquote: ({ node, ...props }: ComponentProps<"blockquote"> & ExtraProps) => (
      <blockquote
        className="border-primary/60 bg-muted/40 text-foreground my-4 rounded-r-md border-l-2 py-2 pr-3 pl-4 [&>p]:my-1.5 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0"
        {...props}
      />
    ),
    ul: ({ node, ...props }: ComponentProps<"ul"> & ExtraProps) => (
      <ul className="my-3 list-disc space-y-1 pl-6 [&_ul]:my-1 [&_ol]:my-1" {...props} />
    ),
    ol: ({ node, ...props }: ComponentProps<"ol"> & ExtraProps) => (
      <ol className="my-3 list-decimal space-y-1 pl-6 [&_ul]:my-1 [&_ol]:my-1" {...props} />
    ),
    li: ({ node, ...props }: ComponentProps<"li"> & ExtraProps) => (
      <li className="leading-relaxed" {...props} />
    ),
    a: ({ node, href, ...props }: ComponentProps<"a"> & ExtraProps) => {
      const to = href ? mdHrefToRoute(href, unit.output) : null;
      return to ? <Link to={to} {...props} /> : <a href={href} {...props} />;
    },
  } as Components;

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeRaw, rehypeDocumentStructure]}
      components={components}
    >
      {unit.markdown}
    </ReactMarkdown>
  );
});

export function DocPage({ slug }: { slug: string }) {
  const unit = units.find((u) => u.slug === slug);
  if (unit) return <DocArticle key={unit.route} unit={unit} />;

  return (
    <Layout className="px-4 md:px-8">
      <Layout.Header title="Not found" />
      <Layout.Column>Unknown doc unit: {slug}</Layout.Column>
    </Layout>
  );
}
