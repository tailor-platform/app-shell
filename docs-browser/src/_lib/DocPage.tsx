import {
  memo,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useCallback,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { ExternalLinkIcon, Maximize2Icon } from "lucide-react";
import ReactMarkdown, { type Components, type ExtraProps } from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";

import {
  Button,
  buttonVariants,
  Dialog,
  ItemList,
  Layout,
  Link,
  Table,
  Tabs,
  Text,
  Tooltip,
  useLocation,
  useNavigate,
} from "@tailor-platform/app-shell";

import { type DocExample, type DocUnit, units } from "../docs";
import { resolveDocumentLink } from "../document-links";
import { codeFence, rehypeDocumentStructure, type TocEntry } from "../document-structure";
import { CodeBlock } from "./CodeBlock";
import { CopyButton } from "./CopyButton";
import { ExamplePreview } from "./ExamplePreview";

const routeByOutput = new Map(units.map((u) => [u.output, u.route]));

const MIN_PREVIEW_WIDTH = 25;
const MAX_PREVIEW_WIDTH = 75;

function ExampleCodeActions({ example }: { example: DocExample }) {
  return (
    <>
      <CopyButton label={`Copy ${example.label} code`} text={example.code} />
      <Tooltip.Root>
        <Tooltip.Trigger
          render={
            <a
              href={example.sourceHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${example.label} source on GitHub (new tab)`}
              className={buttonVariants({ variant: "ghost", size: "icon", className: "size-8!" })}
            />
          }
        >
          <ExternalLinkIcon aria-hidden="true" />
        </Tooltip.Trigger>
        <Tooltip.Content>View source on GitHub</Tooltip.Content>
      </Tooltip.Root>
    </>
  );
}

function ExpandedExamplePanes({
  attachPreview,
  example,
}: {
  attachPreview: (slot: HTMLDivElement | null) => void;
  example: DocExample;
}) {
  const previewId = useId();
  const panes = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(60);
  const drag = useRef({ x: 0, width: 0, containerWidth: 1 });
  const resize = (next: number) => {
    setWidth(Math.min(MAX_PREVIEW_WIDTH, Math.max(MIN_PREVIEW_WIDTH, next)));
  };

  return (
    <Dialog.Body
      ref={panes}
      className="col-start-1 row-start-2 mx-0! min-w-0 p-0! lg:grid lg:grid-cols-[minmax(0,var(--preview-width))_0.5rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden!"
      style={{ "--preview-width": `${width}%` } as CSSProperties}
    >
      <section
        id={previewId}
        className="min-w-0 border-b border-border lg:overflow-auto lg:border-b-0"
      >
        <Text.h3 variant="label-md" className="px-4 pt-3">
          Preview
        </Text.h3>
        <div ref={attachPreview} className="relative overflow-x-auto p-4" />
      </section>
      <div className="relative hidden before:h-full before:w-px before:bg-border hover:before:bg-primary has-[:focus-visible]:before:w-0.5 has-[:focus-visible]:before:bg-ring lg:grid lg:place-items-center">
        <input
          type="range"
          aria-label="Resize Preview"
          aria-controls={previewId}
          aria-valuetext={`${Math.round(width)}%`}
          min={MIN_PREVIEW_WIDTH}
          max={MAX_PREVIEW_WIDTH}
          step="any"
          value={width}
          className="absolute inset-0 size-full cursor-col-resize touch-none opacity-0"
          onChange={(event) => resize(event.currentTarget.valueAsNumber)}
          onPointerDown={(event) => {
            if (event.button !== 0 || !event.isPrimary || !panes.current?.clientWidth) return;
            // The slider provides keyboard navigation; pointer movement is relative to the pane.
            event.preventDefault();
            event.currentTarget.focus({ preventScroll: true });
            drag.current = { x: event.clientX, width, containerWidth: panes.current.clientWidth };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const start = drag.current;
            resize(start.width + ((event.clientX - start.x) / start.containerWidth) * 100);
          }}
        />
      </div>
      <section className="min-w-0 bg-muted lg:flex lg:flex-col lg:overflow-auto">
        <div className="flex items-center justify-between gap-2 px-4 pt-2 lg:shrink-0">
          <Text.h3 variant="label-md">Code</Text.h3>
          <div className="flex items-center gap-1">
            <ExampleCodeActions example={example} />
          </div>
        </div>
        <CodeBlock code={example.code} className="lg:grow lg:shrink-0" />
      </section>
    </Dialog.Body>
  );
}

function ExampleTabs({ example }: { example: DocExample }) {
  const [expanded, setExpanded] = useState(false);
  const [previewHeight, setPreviewHeight] = useState(0);
  const popup = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  // Move the portal host, not the live example, so React and form state survive.
  const [preview] = useState(() => document.createElement("div"));
  const inlineSlot = useCallback(
    (slot: HTMLDivElement | null) => {
      if (slot && !expanded) slot.append(preview);
    },
    [expanded, preview],
  );
  const expandedSlot = useCallback(
    (slot: HTMLDivElement | null) => {
      if (slot && expanded) slot.append(preview);
    },
    [expanded, preview],
  );

  return (
    <>
      <Dialog.Root
        open={expanded}
        onOpenChange={(open) => {
          if (open) setPreviewHeight(preview.offsetHeight);
          setExpanded(open);
        }}
      >
        <div className="min-w-0 rounded-lg border border-border">
          <Tabs.Root defaultValue="preview" variant="capsule" size="sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
              <Tabs.List aria-label={`${example.label} example`}>
                <Tabs.Tab value="preview">Preview</Tabs.Tab>
                <Tabs.Tab value="code">Code</Tabs.Tab>
              </Tabs.List>
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <ExampleCodeActions example={example} />
                <Tooltip.Root>
                  <Dialog.Trigger
                    ref={trigger}
                    aria-label={`Expand ${example.label} example`}
                    render={
                      <Tooltip.Trigger
                        render={<Button variant="ghost" size="icon" className="size-8!" />}
                      />
                    }
                  >
                    <Maximize2Icon aria-hidden="true" />
                  </Dialog.Trigger>
                  <Tooltip.Content>Open full view</Tooltip.Content>
                </Tooltip.Root>
              </div>
            </div>
            <Tabs.Panel
              value="preview"
              keepMounted
              className="relative mt-0! min-h-40 overflow-x-auto px-4 py-6"
            >
              <div ref={inlineSlot} style={{ minHeight: expanded ? previewHeight : undefined }} />
            </Tabs.Panel>
            <Tabs.Panel value="code" className="mt-0!">
              <CodeBlock code={example.code} className="rounded-t-none" />
            </Tabs.Panel>
          </Tabs.Root>
        </div>
        <Dialog.Content
          ref={popup}
          initialFocus={popup}
          finalFocus={trigger}
          className="inset-0! grid! h-dvh max-h-none! max-w-none! translate-none! animate-none! grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-0! overflow-hidden! rounded-none! border-0! p-0! transition-opacity duration-150! data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none [&>button:last-of-type]:static! [&>button:last-of-type]:col-start-1 [&>button:last-of-type]:row-start-1 [&>button:last-of-type]:mr-3 [&>button:last-of-type]:[place-self:center_end]"
        >
          <Dialog.Header className="col-start-1 row-start-1 border-b border-border px-4 py-3 pr-12 text-left!">
            <Dialog.Title>{example.label}</Dialog.Title>
          </Dialog.Header>
          <ExpandedExamplePanes attachPreview={expandedSlot} example={example} />
        </Dialog.Content>
      </Dialog.Root>
      {/* Inline examples must not inherit the fullscreen dialog's nesting context. */}
      {createPortal(
        <ExamplePreview>
          <example.Component />
        </ExamplePreview>,
        preview,
      )}
    </>
  );
}

function DocumentBody({
  title,
  toc,
  examples,
  copyMarkdown,
  children,
}: {
  title: string;
  toc: TocEntry[];
  examples: DocExample[];
  copyMarkdown: string;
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
                  className="min-h-8 h-auto! py-1.5! [&_[data-slot=item-list-label]]:whitespace-normal! [&_[data-slot=item-list-label]]:wrap-anywhere"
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
      className={`mx-auto px-4 md:px-8 [&>[data-layout-header]]:border-b [&>[data-layout-header]]:border-border [&>[data-layout-header]]:pb-3 [&>[data-layout-header]>div:first-child]:flex-wrap [&>[data-layout-header]>div:first-child]:gap-2 [&>[data-layout-header]>div:first-child>div:last-child]:flex-wrap ${toc.length ? "max-w-[88rem]" : "max-w-[66rem]"}`}
    >
      <Layout.Header
        title={title}
        actions={[
          hasExamples && (
            <Tabs.List key="view" aria-label="Page view">
              <Tabs.Tab value="docs">Docs</Tabs.Tab>
              <Tabs.Tab value="examples">Examples</Tabs.Tab>
            </Tabs.List>
          ),
          <CopyButton key="copy" label="Copy as Markdown" text={copyMarkdown} buttonLabel="Copy" />,
        ]}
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
                  <ExampleTabs example={example} />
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
          copyMarkdown={unit.copyMarkdown}
        >
          {children}
        </DocumentBody>
      );
    },
    "example-preview": ({ node }: ExtraProps) => {
      const example = byId.get(String(node?.properties.name ?? ""));
      return example ? <ExampleTabs example={example} /> : null;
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

    pre: ({ node }: ExtraProps) => {
      const { code, lang } = codeFence(node);
      return (
        <div className="relative my-4">
          <CodeBlock code={code} lang={lang} className="pr-14" />
          <div className="absolute top-2 right-2 rounded-md bg-muted">
            <CopyButton label="Copy code" text={code} />
          </div>
        </div>
      );
    },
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
      if (!href) return <a {...props} />;
      const link = resolveDocumentLink(href, unit.output, routeByOutput);
      if (link.kind === "doc") return <Link to={link.href} {...props} data-doc-link="" />;
      return (
        <a href={link.kind === "invalid" ? undefined : link.href} {...props} data-doc-link="" />
      );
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
