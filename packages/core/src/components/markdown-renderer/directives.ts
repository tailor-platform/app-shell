type DirectiveSource = { name: string; original: string } & (
  | { kind: "text"; text: string }
  | { kind: "container" }
);

const leaf = /^::([a-z][a-z0-9_-]*)\[([^\][\\]*)\][ \t]*$/;
const container = /^:::([a-z][a-z0-9_-]*)[ \t]*$/;
const closeContainer = /^:::[ \t]*$/;
const openFence = /^( {0,3}(?:(?:[-+*]|\d{1,9}[.)]) {1,4})?)(`{3,}|~{3,})(.*)$/;
const closeFence = /^( *)(`{3,}|~{3,})[ \t]*$/;

// shortcut: bridge standalone directives to named quote nodes; use a proper syntax extension if inline or nested directives are needed.
function prepareDirectives(source: string, isContainerRegistered: (name: string) => boolean) {
  const markers = new Map<string, DirectiveSource>();
  if (!source.includes("::")) return { source, markers };

  const reserved = new Set(
    Array.from(source.matchAll(/\[!([a-z]+)\]/gi), ([, name]) => name.toLowerCase()),
  );
  const lines = source.split(/\r\n?|\n/);
  const output: string[] = [];
  let copied = 0;
  let counter = 0;
  let fence: { marker: string; indent: number } | undefined;
  let block: { start: number; name: string; depth: number; nested: boolean } | undefined;

  function emit(start: number, end: number, directive: DirectiveSource, body: string) {
    let marker: string;
    do {
      // Upstream's named quotes only recognize ASCII letters.
      const suffix = (counter++)
        .toString(26)
        .replace(/./g, (digit) => String.fromCharCode(97 + parseInt(digit, 26)));
      marker = `appshelldirective${suffix}`;
    } while (reserved.has(marker));
    markers.set(marker, directive);
    output.push(lines.slice(copied, start).join("\n"), `> [!${marker.toUpperCase()}]${body}`, "");
    copied = end + 1;
  }

  for (const [index, line] of lines.entries()) {
    if (fence) {
      const match = closeFence.exec(line);
      if (line.trim() && !line.startsWith(" ".repeat(fence.indent))) {
        fence = undefined; // A dedent can end a fence scoped to a list item.
      } else {
        if (match && match[1].length <= fence.indent + 3 && match[2].startsWith(fence.marker)) {
          fence = undefined;
        }
        continue;
      }
    }
    const match = openFence.exec(line);
    if (match && (!match[2].startsWith("`") || !match[3].includes("`"))) {
      fence = { marker: match[2], indent: match[1].trim() ? match[1].length : 0 };
      continue;
    }

    const start = container.exec(line);
    if (block) {
      if (start) {
        block.depth++;
        block.nested = true;
      } else if (closeContainer.test(line) && --block.depth === 0) {
        if (!block.nested) {
          const original = lines.slice(block.start, index + 1).join("\n");
          // A literal fallback must not contribute headings or reference definitions to the AST.
          const body = isContainerRegistered(block.name)
            ? lines
                .slice(block.start + 1, index)
                .map((row) => `\n> ${row}`)
                .join("")
            : "";
          emit(block.start, index, { kind: "container", name: block.name, original }, body);
        }
        block = undefined;
      }
      continue;
    }

    if (index !== copied && lines[index - 1].trim()) continue;
    if (start) {
      block = { start: index, name: start[1], depth: 1, nested: false };
      continue;
    }
    const inline = leaf.exec(line);
    const text = inline?.[2].trim();
    if (inline && text) {
      emit(index, index, { kind: "text", name: inline[1], text, original: line }, "");
    }
  }

  if (!markers.size) return { source, markers };
  output.push(lines.slice(copied).join("\n"));
  return { source: output.join("\n"), markers };
}

export { prepareDirectives, type DirectiveSource };
