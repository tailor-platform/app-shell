import {
  Fragment,
  useId,
  useMemo,
  type ComponentPropsWithoutRef,
  type ComponentType,
  type ReactNode,
} from "react";
import { astToJSX, parser, RuleType, slugify, type MarkdownToJSX } from "markdown-to-jsx/react";

import { defineI18nLabels } from "@/hooks/i18n";
import { cn } from "@/lib/utils";
import { Alert, type AlertProps } from "../alert";
import { ItemList } from "../item-list";
import { Table } from "../table";
import { Text } from "../text";
import { prepareDirectives, type DirectiveSource } from "./directives";

type MarkdownTag =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "p"
  | "blockquote"
  | "ul"
  | "ol"
  | "li"
  | "pre"
  | "code"
  | "table";

type Overrides = NonNullable<MarkdownToJSX.Options["overrides"]>;

const defaultComponents = {
  h1: Text.h1,
  h2: Text.h2,
  h3: Text.h3,
  h4: Text.h4,
  h5: Text.h5,
  h6: Text.h6,
  p: { component: Text.p, props: { variant: "body-md-relaxed" } },
  blockquote: { props: { className: "astw:border-s-2 astw:border-border astw:ps-4" } },
  ul: { props: { className: "astw:list-disc astw:ps-6" } },
  ol: { props: { className: "astw:list-decimal astw:ps-6" } },
  li: "li",
  pre: MarkdownPre,
  code: MarkdownCode,
  table: Table.Root,
} satisfies Record<MarkdownTag, Overrides[string]>;

type LinkProps = { href: string; title?: string; children: ReactNode };
type CodeBlockProps = { code: string; lang?: string };
type TextDirective = { mode: "text"; component: ComponentType<{ text: string }> };
type Directive = ComponentType<{ children: ReactNode }> | TextDirective;

function isTextDirective(directive: Directive): directive is TextDirective {
  return typeof directive === "object" && "mode" in directive;
}

function findDirective(directives: UseMarkdownRendererOptions["directives"], name: string) {
  return directives && Object.hasOwn(directives, name) ? directives[name] : undefined;
}

type UseMarkdownRendererOptions = {
  /** The complete Markdown source. */
  source: string;
  /** Generates the base ID from the visible heading label. Duplicate IDs get numeric suffixes. */
  getHeadingSlug?: (label: string) => string;
  /** Rendering replacements. Links receive an allowed destination and code blocks receive no metadata attributes. */
  components?: { [Tag in MarkdownTag]?: ComponentType<ComponentPropsWithoutRef<Tag>> } & {
    a?: ComponentType<LinkProps>;
    codeBlock?: ComponentType<CodeBlockProps>;
  };
  /** Components for `:::name` containers or `::name[text]` text directives, keyed by lowercase name. */
  directives?: Readonly<Record<string, Directive>>;
};

type Heading = { id: string; label: string; level: number };
type MarkdownRendererValue = { content: ReactNode; headings: readonly Heading[] };

type MarkdownRendererProps = {
  /** Parsed and rendered content returned by useMarkdownRenderer. */
  value: MarkdownRendererValue;
  /** Additional classes on the renderer's outer container. */
  className?: string;
};

const parseOptions = {
  forceBlock: true,
  disableParsingRawHTML: true,
  ignoreHTMLBlocks: true,
  disableFrontmatter: true,
};

function defaultHeadingSlug(label: string) {
  return label
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}_\s-]/gu, "")
    .replace(/ /g, "-");
}

function inlineText(node: MarkdownToJSX.ASTNode): string {
  if (node.type === RuleType.image) return node.alt ?? "";
  if (node.type === RuleType.breakLine) return " ";
  if ("text" in node && typeof node.text === "string") return node.text;
  return "children" in node && node.children ? node.children.map(inlineText).join("") : "";
}

function prepareDocument({
  source,
  getHeadingSlug = defaultHeadingSlug,
  directives,
}: Omit<UseMarkdownRendererOptions, "components">) {
  const prepared = prepareDirectives(source, (name) => {
    const directive = findDirective(directives, name);
    return !!directive && !isTextDirective(directive);
  });
  const ast = parser(prepared.source, parseOptions);
  const headings: Heading[] = [];
  const ids = new Set<string>();
  const nextSuffix = new Map<string, number>();
  const [references] = ast;
  // The parser renders footnotes using its default slugger, independent of our heading IDs.
  if (references?.type === RuleType.refCollection) {
    for (const key of Object.keys(references.refs)) {
      if (key.startsWith("^")) ids.add(slugify(key.slice(1)));
    }
  }

  function visit(nodes: MarkdownToJSX.ASTNode[], topLevel: boolean) {
    for (const node of nodes) {
      switch (node.type) {
        case RuleType.heading: {
          const label = node.children.map(inlineText).join("").replace(/\s+/g, " ").trim();
          if (!label) break;
          const base = getHeadingSlug(label) || "section";
          let id = base;
          let suffix = nextSuffix.get(base) ?? 1;
          while (ids.has(id)) id = `${base}-${suffix++}`;
          ids.add(id);
          nextSuffix.set(base, suffix);
          node.id = id;
          if (topLevel) headings.push({ id, label, level: node.level });
          break;
        }
        case RuleType.blockQuote:
          visit(node.children, false);
          break;
        case RuleType.orderedList:
        case RuleType.unorderedList:
          for (const item of node.items) visit(item, false);
          break;
      }
    }
  }

  visit(ast, true);
  return { ast, headings, markers: prepared.markers };
}

const alertVariants = new Map<string, NonNullable<AlertProps["variant"]>>([
  ["note", "info"],
  ["tip", "success"],
  ["important", "info"],
  ["warning", "warning"],
  ["caution", "error"],
]);

// Restrict destinations after markdown-to-jsx's built-in URL sanitizer has run.
function allowedHref(value: string | undefined): string | null {
  const href = value?.trim();
  // Browsers can strip control characters and treat backslashes as path separators.
  if (!href || /[\\\p{Cc}]/u.test(href) || href.startsWith("//")) return null;
  if (/^(https?:\/\/|mailto:)/i.test(href)) return URL.canParse(href) ? href : null;
  return /^[a-z][a-z\d+.-]*:/i.test(href) ? null : href;
}

function DefaultLink({ href, children, title }: LinkProps) {
  return (
    <a href={href} title={title} className="astw:underline astw:underline-offset-2">
      {children}
    </a>
  );
}

function MarkdownImageAlt({ alt }: ComponentPropsWithoutRef<"img">) {
  return alt ?? null;
}

function MarkdownTask({ checked }: ComponentPropsWithoutRef<"input">) {
  return <input type="checkbox" checked={checked ?? false} disabled />;
}

function MarkdownPre({ children }: ComponentPropsWithoutRef<"pre">) {
  return (
    <pre className="astw:max-w-full astw:overflow-x-auto astw:rounded-md astw:bg-muted astw:p-3">
      {children}
    </pre>
  );
}

function MarkdownCode({ className, children }: ComponentPropsWithoutRef<"code">) {
  return (
    <code
      className={cn(
        "astw:font-mono astw:text-code-sm astw:[:not(pre)>&]:rounded astw:[:not(pre)>&]:bg-muted astw:[:not(pre)>&]:px-1 astw:[:not(pre)>&]:py-0.5",
        className,
      )}
    >
      {children}
    </code>
  );
}

type StrategyOptions = Pick<UseMarkdownRendererOptions, "components" | "directives"> & {
  markers: ReadonlyMap<string, DirectiveSource>;
};
type RuleNode<Type extends RuleType> = MarkdownToJSX.ASTNode & { type: Type };
type RenderStrategy<Type extends RuleType> = (
  node: RuleNode<Type>,
  renderChildren: MarkdownToJSX.ASTRender,
  state: MarkdownToJSX.State,
  options: StrategyOptions,
) => ReactNode;

const renderStrategies: { [Type in RuleType]?: RenderStrategy<Type> } = {
  [RuleType.link](node, renderChildren, state, { components }) {
    const href = allowedHref(node.target ?? undefined);
    const children = renderChildren(node.children, state);
    if (!href) return <Fragment key={state.key}>{children}</Fragment>;
    const Link = components?.a ?? DefaultLink;
    return (
      <Link key={state.key} href={href} title={node.title}>
        {children}
      </Link>
    );
  },
  [RuleType.codeBlock](node, _renderChildren, { key }, { components }) {
    // Fence info can contain HTML attributes even when raw HTML is disabled.
    const lang = node.lang && /^[\w+#.-]+$/.test(node.lang) ? node.lang : undefined;
    const CodeBlock = components?.codeBlock;
    if (CodeBlock) return <CodeBlock key={key} code={node.text} lang={lang} />;
    const Pre = components?.pre ?? MarkdownPre;
    const Code = components?.code ?? MarkdownCode;
    return (
      <Pre key={key}>
        <Code className={lang ? `language-${lang}` : undefined}>{node.text}</Code>
      </Pre>
    );
  },
  [RuleType.blockQuote](node, renderChildren, state, { directives, markers }) {
    if (!node.alert) return;
    const name = node.alert.toLowerCase();
    const marker = markers.get(name);
    if (marker) {
      const directive = findDirective(directives, marker.name);
      if (directive) {
        if (isTextDirective(directive)) {
          if (marker.kind === "text") {
            const Component = directive.component;
            return <Component key={state.key} text={marker.text} />;
          }
        } else if (marker.kind === "container") {
          const Component = directive;
          return <Component key={state.key}>{renderChildren(node.children, state)}</Component>;
        }
      }
      return (
        <Text.p key={state.key} className="astw:whitespace-pre-wrap" variant="body-md-relaxed">
          {marker.original}
        </Text.p>
      );
    }
    const variant = alertVariants.get(name);
    if (!variant) return;
    return (
      <Alert.Root key={state.key} variant={variant} role="note">
        <Alert.Title>{node.alert}</Alert.Title>
        <Alert.Description className="astw:min-w-0 astw:grid-cols-[minmax(0,1fr)]">
          {renderChildren(node.children, state)}
        </Alert.Description>
      </Alert.Root>
    );
  },
};

function createRenderRule(
  options: StrategyOptions,
): NonNullable<MarkdownToJSX.Options["renderRule"]> {
  return function renderRule<Type extends RuleType>(
    next: () => ReactNode,
    node: RuleNode<Type>,
    renderChildren: MarkdownToJSX.ASTRender,
    state: MarkdownToJSX.State,
  ) {
    const rendered = renderStrategies[node.type]?.(node, renderChildren, state, options);
    return rendered === undefined ? next() : rendered;
  };
}

function renderContent(ast: MarkdownToJSX.ASTNode[], options: StrategyOptions) {
  const { components } = options;
  const overrides: Overrides = {
    ...defaultComponents,
    img: MarkdownImageAlt,
    input: MarkdownTask,
    thead: Table.Header,
    tbody: Table.Body,
    tr: Table.Row,
    th: { component: Table.Head, props: { scope: "col" } },
    td: Table.Cell,
  };
  for (const tag of Object.keys(defaultComponents) as MarkdownTag[]) {
    const Component = components?.[tag];
    if (Component) overrides[tag] = Component;
  }

  return astToJSX(ast, {
    ...parseOptions,
    wrapper: null,
    overrides,
    renderRule: createRenderRule(options),
  });
}

/** Prepare a Markdown document and its top-level headings from the same parse. */
function useMarkdownRenderer({
  source,
  getHeadingSlug,
  components,
  directives,
}: UseMarkdownRendererOptions): MarkdownRendererValue {
  const { ast, headings, markers } = useMemo(
    () => prepareDocument({ source, getHeadingSlug, directives }),
    [source, getHeadingSlug, directives],
  );
  const content = useMemo(
    () => renderContent(ast, { components, directives, markers }),
    [ast, components, directives, markers],
  );
  return { content, headings };
}

const { useT: useMarkdownRendererT } = defineI18nLabels({
  en: { tableOfContents: "Table of Contents" },
  ja: { tableOfContents: "目次" },
});

/** Render the prepared Markdown with a right-hand table of contents on wider containers. */
function MarkdownRenderer({ value: { content, headings }, className }: MarkdownRendererProps) {
  const t = useMarkdownRendererT();
  const tocTitleId = useId();
  const shallowest = headings.reduce((level, heading) => Math.min(level, heading.level), 6);

  return (
    <div data-slot="markdown-renderer" className={cn("astw:@container astw:min-w-0", className)}>
      <div
        className={cn(
          headings.length > 0 &&
            "astw:grid astw:min-w-0 astw:gap-6 astw:@min-[48rem]:grid-cols-[minmax(0,1fr)_19rem] astw:@min-[48rem]:gap-x-12",
        )}
      >
        {headings.length > 0 && (
          <nav
            aria-labelledby={tocTitleId}
            data-slot="markdown-toc"
            className="astw:min-w-0 astw:self-start astw:@min-[48rem]:sticky astw:@min-[48rem]:top-9 astw:@min-[48rem]:order-last"
          >
            <Text.h2
              id={tocTitleId}
              variant="label-md"
              className="astw:mb-2 astw:px-2 astw:font-semibold astw:text-muted-foreground"
            >
              {t("tableOfContents")}
            </Text.h2>
            <ItemList.Root className="astw:max-h-48 astw:overflow-y-auto astw:p-1 astw:@min-[48rem]:max-h-[calc(100svh-var(--appshell-topbar-h,0px)-5rem)]">
              {headings.map(({ id, label, level }) => (
                <ItemList.Item
                  key={id}
                  render={<a aria-label={label} href={`#${encodeURIComponent(id)}`} />}
                  className="astw:min-h-8 astw:h-auto! astw:py-1.5! astw:[&_[data-slot=item-list-label]]:whitespace-normal! astw:[&_[data-slot=item-list-label]]:wrap-anywhere"
                  style={{ paddingInlineStart: `${0.5 + (level - shallowest) * 0.75}rem` }}
                >
                  {label}
                </ItemList.Item>
              ))}
            </ItemList.Root>
          </nav>
        )}
        <div
          data-slot="markdown-content"
          className="astw:min-w-0 astw:space-y-3 astw:text-body-md-relaxed astw:wrap-anywhere"
        >
          {content}
        </div>
      </div>
    </div>
  );
}

export {
  MarkdownRenderer,
  useMarkdownRenderer,
  type MarkdownRendererProps,
  type UseMarkdownRendererOptions,
};
