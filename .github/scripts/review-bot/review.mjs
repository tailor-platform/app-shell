// Turns a crag report into what gets posted: one review with inline comments
// where a finding can be anchored, replies on threads the author pushed back
// on, and the threads the bot now lets go.

import { anchor } from "./diff.mjs";
import {
  FINDING_MARKER,
  findingBody,
  findingHeading,
  isBlocking,
  matchThread,
} from "./threads.mjs";

const lineRef = ({ startLine, endLine }) =>
  startLine === endLine ? `line ${startLine}` : `lines ${startLine}–${endLine}`;

export function planReview({ report, index, threads }) {
  const plan = { inline: [], fileLevel: [], general: [], replies: [], skipped: [], resolve: [] };
  const raised = new Set();

  for (const finding of report.findings) {
    const thread = matchThread(threads, finding);
    if (thread) {
      raised.add(thread.id);
      if (thread.awaiting === "bot") {
        // The author answered and the reviewer still stands by the finding.
        plan.replies.push({ thread, body: `${finding.body}\n\n${FINDING_MARKER}` });
      } else {
        plan.skipped.push({ finding, thread });
      }
      continue;
    }

    const target = anchor(index, finding.location);
    if (target.kind === "line") {
      plan.inline.push({ ...target, body: findingBody(finding), finding });
    } else if (target.kind === "file") {
      const where = `_Refers to ${lineRef(finding.location)}, outside the diff._`;
      plan.fileLevel.push({
        path: target.path,
        body: `${where}\n\n${findingBody(finding)}`,
        finding,
      });
    } else {
      plan.general.push({ body: generalBody(finding), finding });
    }
  }

  // An answered thread the reviewer did not raise again is accepted.
  plan.resolve = threads.filter((thread) => thread.awaiting === "bot" && !raised.has(thread.id));
  return plan;
}

export function generalBody(finding) {
  const parts = [findingHeading(finding)];
  if (finding.location) parts.push(`\`${finding.location.path}\`, ${lineRef(finding.location)}`);
  parts.push(finding.body);
  if (finding.suggestion) parts.push(`**Suggestion:** ${finding.suggestion}`);
  return parts.join("\n\n");
}

/** Top-level review body: only findings with nowhere inline to live. */
export function reviewBody(general, sha) {
  const marker = `<!-- app-shell-review-bot:review ${sha} -->`;
  return [...general.map((item) => item.body), marker].join("\n\n---\n\n");
}

/** Open bot threads once this plan is applied, for the status comment. */
export function countOpen(plan, threads) {
  const resolving = new Set(plan.resolve.map((thread) => thread.id));
  const carried = threads.filter((thread) => !thread.resolved && !resolving.has(thread.id));
  const fresh = [...plan.inline, ...plan.fileLevel, ...plan.general].map((item) => item.finding);
  const severities = [...carried, ...fresh].map((item) => item.severity);
  const blocking = severities.filter(isBlocking).length;
  return { blocking, other: severities.length - blocking, accepted: plan.resolve.length };
}
