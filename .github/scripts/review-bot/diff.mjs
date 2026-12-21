// Which lines of a PR can carry an inline comment. GitHub rejects a whole
// review if one comment points outside the diff, so every location is checked
// here first.

const HUNK = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

/** Parses one file's unified-diff `patch` into commentable lines per hunk. */
export function parsePatch(patch) {
  const hunks = [];
  let hunk;
  let oldLine = 0;
  let newLine = 0;
  for (const line of (patch ?? "").split("\n")) {
    const header = HUNK.exec(line);
    if (header) {
      oldLine = Number(header[1]);
      newLine = Number(header[2]);
      hunk = { old: new Set(), new: new Set() };
      hunks.push(hunk);
    } else if (!hunk || line.startsWith("\\")) {
      continue;
    } else if (line.startsWith("+")) {
      hunk.new.add(newLine++);
    } else if (line.startsWith("-")) {
      hunk.old.add(oldLine++);
    } else {
      hunk.old.add(oldLine++);
      hunk.new.add(newLine++);
    }
  }
  return hunks;
}

/** Maps the files of a PR (`GET /pulls/{n}/files`) to their hunks, by path. */
export function indexFiles(files) {
  return new Map(files.map((file) => [file.filename, parsePatch(file.patch)]));
}

/**
 * Resolves a crag location to review-comment coordinates.
 * Returns `{ kind: "line", ... }`, `{ kind: "file" }` when the file is in the
 * PR but the lines are not in its diff, or `{ kind: "none" }`.
 */
export function anchor(index, location) {
  if (!location || !index.has(location.path)) return { kind: "none" };
  const { path, side, startLine, endLine } = location;
  const ghSide = side === "old" ? "LEFT" : "RIGHT";
  for (const hunk of index.get(path)) {
    const lines = hunk[side];
    if (!lines.has(endLine)) continue;
    // A range must sit inside one hunk; otherwise keep its last line.
    const start = lines.has(startLine) && startLine < endLine ? startLine : undefined;
    return { kind: "line", path, side: ghSide, line: endLine, startLine: start };
  }
  return { kind: "file", path };
}
