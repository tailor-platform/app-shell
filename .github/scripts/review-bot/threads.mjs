// The bot's own review threads: how they are marked, read back, and matched
// against a new report. crag keeps nothing between runs, so this is the only
// memory the review loop has.

export const FINDING_MARKER = "<!-- app-shell-review-bot:finding -->";
export const STATUS_MARKER = "<!-- app-shell-review-bot:status -->";

const SEVERITY_LABEL = { critical: "Critical", high: "High", medium: "Medium", low: "Low" };
const HEADING = /^\*\*(Critical|High|Medium|Low)\*\* · (.+)$/m;
const THREAD_TAG = /^\s*\[T(\d+)\]\s*/;

export function isBlocking(severity) {
  return severity === "critical" || severity === "high";
}

export function findingHeading(finding) {
  return `**${SEVERITY_LABEL[finding.severity]}** · ${stripTag(finding.title)}`;
}

export function stripTag(title) {
  return title.replace(THREAD_TAG, "");
}

/** The `[T3]` reference a re-raised finding carries, as a number. */
export function threadTag(title) {
  const match = THREAD_TAG.exec(title);
  return match ? Number(match[1]) : undefined;
}

export function findingBody(finding) {
  const parts = [findingHeading(finding), finding.body];
  if (finding.suggestion) parts.push(`**Suggestion:** ${finding.suggestion}`);
  parts.push(FINDING_MARKER);
  return parts.join("\n\n");
}

const THREADS_QUERY = `
query($owner:String!, $repo:String!, $number:Int!, $after:String) {
  repository(owner:$owner, name:$repo) {
    pullRequest(number:$number) {
      reviewThreads(first:100, after:$after) {
        pageInfo { hasNextPage endCursor }
        nodes {
          id isResolved isOutdated path line originalLine
          comments(first:100) {
            nodes { databaseId url body createdAt author { login } }
          }
        }
      }
    }
  }
}`;

/** Every review thread the bot opened on the PR, oldest first, numbered T1… */
export async function fetchBotThreads(github, { owner, repo, number }) {
  const threads = [];
  let after = null;
  do {
    const data = await github.graphql(THREADS_QUERY, { owner, repo, number, after });
    const page = data.repository.pullRequest.reviewThreads;
    threads.push(...page.nodes);
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  return threads
    .filter((thread) => thread.comments.nodes[0]?.body.includes(FINDING_MARKER))
    .map(describeThread)
    .map((thread, index) => ({ ...thread, tag: index + 1 }));
}

export function describeThread(thread) {
  const [first, ...rest] = thread.comments.nodes;
  const heading = HEADING.exec(first.body);
  const last = rest.at(-1) ?? first;
  const lastIsBot = last.body.includes(FINDING_MARKER);
  return {
    id: thread.id,
    path: thread.path,
    line: thread.line ?? thread.originalLine,
    resolved: thread.isResolved,
    outdated: thread.isOutdated,
    severity: heading ? heading[1].toLowerCase() : "medium",
    title: heading ? heading[2] : first.body.split("\n")[0],
    url: first.url,
    firstCommentId: first.databaseId,
    body: first.body.replace(FINDING_MARKER, "").trim(),
    replies: rest.map((comment) => ({
      author: comment.author?.login ?? "ghost",
      bot: comment.body.includes(FINDING_MARKER),
      body: comment.body.replace(FINDING_MARKER, "").trim(),
    })),
    // Whose move it is on an unresolved thread.
    awaiting: thread.isResolved ? null : lastIsBot ? "author" : "bot",
  };
}

const normalise = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * The earlier thread a finding repeats, if any: by its `[Tn]` tag first, then
 * by the same file with the same title or a line within a few of the thread's.
 */
export function matchThread(threads, finding) {
  const tag = threadTag(finding.title);
  if (tag !== undefined) {
    const tagged = threads.find((thread) => thread.tag === tag);
    if (tagged) return tagged;
  }
  const { location } = finding;
  if (!location) return undefined;
  const title = normalise(stripTag(finding.title));
  return threads.find(
    (thread) =>
      thread.path === location.path &&
      (normalise(thread.title) === title ||
        (thread.line != null &&
          thread.line >= location.startLine - 3 &&
          thread.line <= location.endLine + 3)),
  );
}
