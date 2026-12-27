// The bot's single status comment, and the review state read back from it.
// The comment is for people; the JSON in its marker is what agents read.

import { STATUS_MARKER, fetchBotThreads, isBlocking } from "./threads.mjs";

const STATE = /<!-- app-shell-review-bot:state (\{.*?\}) -->/;
const short = (sha) => sha.slice(0, 7);
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

export function statusBody({ sha, status, runUrl, counts, message }) {
  const run = runUrl ? ` ([run](${runUrl}))` : "";
  let text;
  if (status === "started") {
    text = `**Review bot** is reviewing \`${short(sha)}\`…${run}`;
  } else if (status === "failed") {
    text = `**Review bot** could not review \`${short(sha)}\`: ${message}${run}`;
  } else {
    const open = counts.blocking + counts.other;
    const summary =
      open === 0
        ? "No open threads."
        : `${plural(open, "open thread")}, ${counts.blocking} blocking.`;
    const accepted = counts.accepted ? ` Accepted ${plural(counts.accepted, "reply")}.` : "";
    text = `**Review bot** finished reviewing \`${short(sha)}\`. ${summary}${accepted}${run}`;
  }
  const at = new Date().toISOString();
  const state = JSON.stringify({ sha, status, at, ...(counts ? { counts } : {}) });
  return `${text}\n\n${STATUS_MARKER}\n<!-- app-shell-review-bot:state ${state} -->`;
}

export function parseState(body) {
  const match = STATE.exec(body ?? "");
  return match ? JSON.parse(match[1]) : undefined;
}

async function findStatusComment(github, { owner, repo, number }) {
  const comments = await github.paginate(`/repos/${owner}/${repo}/issues/${number}/comments`);
  return comments.find((comment) => comment.body?.includes(STATUS_MARKER));
}

export async function upsertStatus(github, pr, state) {
  const { owner, repo, number } = pr;
  const body = statusBody(state);
  const existing = await findStatusComment(github, pr);
  if (existing) {
    await github.rest("PATCH", `/repos/${owner}/${repo}/issues/comments/${existing.id}`, { body });
  } else {
    await github.rest("POST", `/repos/${owner}/${repo}/issues/${number}/comments`, { body });
  }
}

/**
 * Where the review loop stands for the PR's current head. `ready` is the one
 * definition of "clean": the bot finished on this commit and none of its
 * threads are unresolved.
 */
export function summarise({ headSha, isDraft, state, threads, after }) {
  // `after` is the `reviewedAt` of a review the caller has already seen: until
  // a newer one lands, a re-run asked for without a push is still pending.
  const seen = after && state?.at === after;
  const review = !state
    ? "none"
    : state.sha !== headSha
      ? "stale"
      : seen
        ? "pending"
        : state.status; // started | finished | failed
  const open = threads.filter((thread) => !thread.resolved);
  const ready = review === "finished" && open.length === 0;
  return {
    headSha,
    isDraft,
    review,
    reviewedSha: state?.sha ?? null,
    reviewedAt: state?.at ?? null,
    ready,
    openThreads: open.map((thread) => ({
      tag: `T${thread.tag}`,
      url: thread.url,
      path: thread.path,
      line: thread.line,
      severity: thread.severity,
      blocking: isBlocking(thread.severity),
      awaiting: thread.awaiting,
      title: thread.title,
      body: thread.body,
      replies: thread.replies,
    })),
  };
}

export async function readStatus(github, pr, after) {
  const { owner, repo, number } = pr;
  const [pull, comment, threads] = await Promise.all([
    github.rest("GET", `/repos/${owner}/${repo}/pulls/${number}`),
    findStatusComment(github, pr),
    fetchBotThreads(github, pr),
  ]);
  return summarise({
    headSha: pull.head.sha,
    isDraft: pull.draft,
    state: parseState(comment?.body),
    threads,
    after,
  });
}
