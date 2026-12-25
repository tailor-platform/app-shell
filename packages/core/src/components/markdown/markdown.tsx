import type { ComponentPropsWithoutRef, ComponentType, ReactNode } from "react";
import { compiler, RuleType, type MarkdownToJSX } from "markdown-to-jsx/react";

import { cn } from "@/lib/utils";
import { Alert, type AlertProps } from "../alert";
import { Table } from "../table";
import { Text } from "../text";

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

type MarkdownProps = {
  /** The complete Markdown source. */
  children: string;
  /** Additional classes on the Markdown container. */
  className?: string;
  /** Replacements for supported HTML elements. Unspecified elements keep their defaults. */
  components?: { [Tag in MarkdownTag]?: ComponentType<ComponentPropsWithoutRef<Tag>> };
  /** Components for `[!NAME]` blocks, keyed by lowercase name. Children are the rendered block body. */
  directives?: Readonly<Record<string, ComponentType<{ children: ReactNode }>>>;
};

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

function MarkdownLink({ href, children, title }: ComponentPropsWithoutRef<"a">) {
  const destination = allowedHref(href);
  if (!destination) return <>{children}</>;
  return (
    <a href={destination} title={title} className="astw:underline astw:underline-offset-2">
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

type StrategyOptions = Pick<MarkdownProps, "components" | "directives">;
type RuleNode<Type extends RuleType> = MarkdownToJSX.ASTNode & { type: Type };
type RenderStrategy<Type extends RuleType> = (
  node: RuleNode<Type>,
  renderChildren: MarkdownToJSX.ASTRender,
  state: MarkdownToJSX.State,
  options: StrategyOptions,
) => ReactNode;

const renderStrategies: { [Type in RuleType]?: RenderStrategy<Type> } = {
  [RuleType.codeBlock](node, _renderChildren, { key }, { components }) {
    // Fence info can contain HTML attributes even when raw HTML is disabled.
    const lang = node.lang && /^[\w+#.-]+$/.test(node.lang) ? node.lang : undefined;
    const Pre = components?.pre ?? MarkdownPre;
    const Code = components?.code ?? MarkdownCode;
    return (
      <Pre key={key}>
        <Code className={lang ? `language-${lang}` : undefined}>{node.text}</Code>
      </Pre>
    );
  },
  [RuleType.blockQuote](node, renderChildren, state, { directives }) {
    if (!node.alert) return;
    const name = node.alert.toLowerCase();
    const Directive = directives && Object.hasOwn(directives, name) ? directives[name] : null;
    if (Directive) {
      return <Directive key={state.key}>{renderChildren(node.children, state)}</Directive>;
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

/** Block Markdown with AppShell typography, tables, and named directives. */
function Markdown({ children, className, components, directives }: MarkdownProps) {
  const overrides: Overrides = {
    ...defaultComponents,
    a: MarkdownLink,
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

  return (
    <div
      data-slot="markdown"
      className={cn(
        "astw:min-w-0 astw:space-y-3 astw:text-body-md-relaxed astw:wrap-anywhere",
        className,
      )}
    >
      {compiler(children, {
        forceBlock: true,
        wrapper: null,
        disableParsingRawHTML: true,
        ignoreHTMLBlocks: true,
        disableFrontmatter: true,
        overrides,
        renderRule: createRenderRule({ components, directives }),
      })}
    </div>
  );
}

export { Markdown, type MarkdownProps };
