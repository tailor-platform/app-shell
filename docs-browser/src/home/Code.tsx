import { Fragment } from "react";

// A tiny TSX/Markdown highlighter for the home page's short, hand-written
// snippets. It is not a parser: it colours comments, strings, keywords, JSX
// tags, props and punctuation, which is all these samples need.
const KEYWORDS = new Set([
  "const",
  "let",
  "async",
  "await",
  "satisfies",
  "export",
  "default",
  "return",
  "import",
  "from",
  "true",
  "false",
]);

const TOKEN =
  /(\/\/[^\n]*)|(^#[^\n]*)|("[^"\n]*"|'[^'\n]*')|((?:[\w@.-]+\/)+[\w@.-]+)|(<\/?)([A-Za-z][\w.]*)|\b([A-Za-z_]\w*)(?=\s*[:=](?!=|>))|\b([A-Za-z_]\w*)\b|([{}()[\]<>/=,;.?]|=>)/gm;

type Kind =
  | "comment"
  | "heading"
  | "path"
  | "string"
  | "tag"
  | "prop"
  | "keyword"
  | "punct"
  | "plain";

const COLOR: Record<Kind, string | undefined> = {
  comment: "var(--h-code-dim)",
  heading: "var(--h-code-key)",
  path: "var(--h-code-tag)",
  string: "var(--h-code-str)",
  tag: "var(--h-code-tag)",
  prop: "var(--h-code-prop)",
  keyword: "var(--h-code-key)",
  punct: "var(--h-code-punct)",
  plain: undefined,
};

function tokenize(code: string): { text: string; kind: Kind }[] {
  const out: { text: string; kind: Kind }[] = [];
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    const index = m.index ?? 0;
    if (index > last) out.push({ text: code.slice(last, index), kind: "plain" });
    const [whole, comment, heading, string, path, open, tag, prop, word, punct] = m;
    if (comment) out.push({ text: comment, kind: "comment" });
    else if (heading) out.push({ text: heading, kind: "heading" });
    else if (path) out.push({ text: path, kind: "path" });
    else if (string) out.push({ text: string, kind: "string" });
    else if (tag) {
      out.push({ text: open, kind: "punct" });
      out.push({ text: tag, kind: "tag" });
    } else if (prop) out.push({ text: prop, kind: "prop" });
    else if (word) out.push({ text: word, kind: KEYWORDS.has(word) ? "keyword" : "plain" });
    else if (punct) out.push({ text: punct, kind: "punct" });
    else out.push({ text: whole, kind: "plain" });
    last = index + whole.length;
  }
  if (last < code.length) out.push({ text: code.slice(last), kind: "plain" });
  return out;
}

// ✅ Reusable Component: highlighted code block for marketing-style snippets.
export function Code({ code, className = "" }: { code: string; className?: string }) {
  return (
    <pre className={`m-0 overflow-x-auto font-mono leading-[1.8] text-(--h-code-fg) ${className}`}>
      <code>
        {tokenize(code).map((t, i) =>
          COLOR[t.kind] ? (
            <span key={i} style={{ color: COLOR[t.kind] }}>
              {t.text}
            </span>
          ) : (
            <Fragment key={i}>{t.text}</Fragment>
          ),
        )}
      </code>
    </pre>
  );
}
