#!/usr/bin/env node
// Entry point for the review bot workflow and for `push-for-review`.
//
//   start         mark the review of the head commit as started
//   instructions  write the crag instruction file for this run
//   post          post a crag report as one review and mark it finished
//   fail          mark the review as failed
//   status        print where the review loop stands, as JSON (--wait to block)
//   reply         answer one of the bot's threads as the author (--resolve to close it)

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { indexFiles } from "./diff.mjs";
import { createGithub } from "./github.mjs";
import { buildInstructions } from "./instructions.mjs";
import { countOpen, planReview, reviewBody } from "./review.mjs";
import { readStatus, upsertStatus } from "./status.mjs";
import { FINDING_MARKER, fetchBotThreads } from "./threads.mjs";

const here = (file) => new URL(file, import.meta.url);

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    repo: { type: "string" },
    pr: { type: "string" },
    sha: { type: "string" },
    "run-url": { type: "string" },
    report: { type: "string" },
    out: { type: "string" },
    checklist: { type: "string" },
    message: { type: "string" },
    wait: { type: "boolean", default: false },
    after: { type: "string" },
    thread: { type: "string" },
    resolve: { type: "boolean", default: false },
    timeout: { type: "string", default: "20" },
  },
});

function resolvePr() {
  let repo = values.repo ?? process.env.GITHUB_REPOSITORY;
  let number = values.pr ?? process.env.PR_NUMBER;
  if (!repo || !number) {
    // Locally: the PR of the current branch.
    const view = JSON.parse(
      execFileSync("gh", ["pr", "view", ...(number ? [number] : []), "--json", "number,url"], {
        encoding: "utf8",
      }),
    );
    number ??= view.number;
    repo ??= new URL(view.url).pathname.split("/").slice(1, 3).join("/");
  }
  const [owner, name] = repo.split("/");
  return { owner, repo: name, number: Number(number) };
}

const github = createGithub();
const pr = resolvePr();
const base = `/repos/${pr.owner}/${pr.repo}`;
const sha = values.sha ?? process.env.HEAD_SHA;
const runUrl = values["run-url"] ?? process.env.RUN_URL;

const commands = {
  async start() {
    await upsertStatus(github, pr, { sha, status: "started", runUrl });
  },

  async fail() {
    const message = values.message ?? "the review run failed.";
    await upsertStatus(github, pr, { sha, status: "failed", runUrl, message });
  },

  async instructions() {
    const [pull, threads] = await Promise.all([
      github.rest("GET", `${base}/pulls/${pr.number}`),
      fetchBotThreads(github, pr),
    ]);
    const text = buildInstructions({
      base: readFileSync(here("./instructions.md"), "utf8"),
      checklist: readFileSync(values.checklist, "utf8"),
      threads,
      prAuthor: pull.user.login,
    });
    writeFileSync(values.out, text);
    console.error(`Wrote instructions with ${threads.length} earlier thread(s).`);
  },

  async post() {
    const report = JSON.parse(readFileSync(values.report, "utf8"));
    const pull = await github.rest("GET", `${base}/pulls/${pr.number}`);
    const reviewed = report.source.headSha;
    if (pull.head.sha !== reviewed) {
      // A newer push has its own run; posting this one would anchor to old lines.
      console.error(`Report is for ${reviewed}, head is ${pull.head.sha}. Not posting.`);
      return;
    }

    const [files, threads] = await Promise.all([
      github.paginate(`${base}/pulls/${pr.number}/files`),
      fetchBotThreads(github, pr),
    ]);
    const plan = planReview({ report, index: indexFiles(files), threads });

    if (plan.inline.length + plan.fileLevel.length + plan.general.length > 0) {
      await postReview(plan, reviewed);
    }
    for (const { thread, body } of plan.replies) {
      await reply(thread, body);
    }
    for (const thread of plan.resolve) {
      await accept(thread);
    }
    for (const { finding, thread } of plan.skipped) {
      console.error(
        `Skipped "${finding.title}": already raised in T${thread.tag} (${thread.url}).`,
      );
    }

    const counts = countOpen(plan, threads);
    await upsertStatus(github, pr, { sha: reviewed, status: "finished", runUrl, counts });
    console.error(`Posted. ${JSON.stringify(counts)}`);
  },

  async status() {
    const deadline = Date.now() + Number(values.timeout) * 60_000;
    let status = await readStatus(github, pr, values.after);
    while (
      values.wait &&
      !["finished", "failed"].includes(status.review) &&
      Date.now() < deadline
    ) {
      await new Promise((resolve) => setTimeout(resolve, 30_000));
      status = await readStatus(github, pr, values.after);
    }
    console.log(JSON.stringify(status, null, 2));
  },

  async reply() {
    const threads = await fetchBotThreads(github, pr);
    const thread = threads.find((item) => `T${item.tag}` === values.thread);
    if (!thread) throw new Error(`No bot thread ${values.thread} on this PR.`);
    if (!values.message?.trim()) throw new Error("--message is required.");
    await reply(thread, values.message);
    if (values.resolve) await resolveThread(thread);
    console.error(
      `Replied on ${values.thread}${values.resolve ? " and resolved it" : ""}: ${thread.url}`,
    );
  },
};

async function postReview(plan, commitId) {
  // A run that died mid-way leaves a pending review, and only one is allowed.
  const reviews = await github.paginate(`${base}/pulls/${pr.number}/reviews`);
  for (const review of reviews.filter((item) => item.state === "PENDING")) {
    await github.rest("DELETE", `${base}/pulls/${pr.number}/reviews/${review.id}`);
  }

  // No `event` keeps the review pending, so file-level threads can join it
  // before everything is submitted as one review.
  const review = await github.rest("POST", `${base}/pulls/${pr.number}/reviews`, {
    commit_id: commitId,
    comments: plan.inline.map(({ path, side, line, startLine, body }) => ({
      path,
      side,
      line,
      body,
      ...(startLine ? { start_line: startLine, start_side: side } : {}),
    })),
  });

  const general = [...plan.general];
  for (const item of plan.fileLevel) {
    try {
      await github.graphql(
        `mutation($review:ID!, $path:String!, $body:String!) {
          addPullRequestReviewThread(input:{pullRequestReviewId:$review, path:$path, subjectType:FILE, body:$body}) {
            thread { id }
          }
        }`,
        { review: review.node_id, path: item.path, body: item.body },
      );
    } catch (error) {
      console.error(
        `File-level comment on ${item.path} failed, moving it to the review body. ${error.message}`,
      );
      general.push({
        ...item,
        body: `\`${item.path}\`\n\n${item.body.replace(FINDING_MARKER, "").trim()}`,
      });
    }
  }

  await github.rest("POST", `${base}/pulls/${pr.number}/reviews/${review.id}/events`, {
    event: "COMMENT",
    body: reviewBody(general, commitId),
  });
}

async function reply(thread, body) {
  await github.rest(
    "POST",
    `${base}/pulls/${pr.number}/comments/${thread.firstCommentId}/replies`,
    {
      body,
    },
  );
}

async function resolveThread(thread) {
  await github.graphql(
    `mutation($thread:ID!) { resolveReviewThread(input:{threadId:$thread}) { thread { id } } }`,
    { thread: thread.id },
  );
}

async function accept(thread) {
  try {
    await reply(thread, `Accepted, resolving.\n\n${FINDING_MARKER}`);
    await resolveThread(thread);
  } catch (error) {
    console.error(`Could not resolve T${thread.tag} (${thread.url}). ${error.message}`);
  }
}

const command = commands[positionals[0]];
if (!command) {
  console.error(`Usage: cli.mjs <${Object.keys(commands).join("|")}> [options]`);
  process.exit(2);
}
await command();
