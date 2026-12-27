import { type ReactNode, useMemo } from "react";
import { createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import bash from "shiki/langs/bash.mjs";
import css from "shiki/langs/css.mjs";
import markdown from "shiki/langs/markdown.mjs";
import tsx from "shiki/langs/tsx.mjs";
import typescript from "shiki/langs/typescript.mjs";
import githubDark from "shiki/themes/github-dark-default.mjs";
import githubLight from "shiki/themes/github-light-default.mjs";

const highlighter = createHighlighterCoreSync({
  engine: createJavaScriptRegexEngine(),
  langs: [bash, css, markdown, tsx, typescript],
  themes: [githubLight, githubDark],
});
const languages = new Set(highlighter.getLoadedLanguages());

function highlight(code: string, lang: string): ReactNode {
  if (!languages.has(lang)) return code;
  const { tokens } = highlighter.codeToTokens(code, {
    lang,
    themes: { light: githubLight, dark: githubDark },
    defaultColor: false,
  });
  return tokens.map((line, i) => (
    <span key={i}>
      {i > 0 && "\n"}
      {line.map((token) => (
        <span key={token.offset} style={token.htmlStyle}>
          {token.content}
        </span>
      ))}
    </span>
  ));
}

export function CodeBlock({
  code,
  lang = "tsx",
  className = "",
}: {
  code: string;
  lang?: string;
  className?: string;
}) {
  const content = useMemo(() => highlight(code, lang), [code, lang]);
  return (
    <pre
      className={`code-block bg-muted text-foreground overflow-x-auto rounded-lg p-4 font-mono text-sm ${className}`}
    >
      <code>{content}</code>
    </pre>
  );
}
