---
name: push-for-review
description: "Takes finished work to a PR that is ready for human review: opens a draft PR, waits for the review bot, fixes or answers each of its comments, and marks the PR ready once no bot thread is unresolved. Use when: the work on a branch is done, pushing for review, opening a PR, waiting on or responding to the review bot."
---

# Push for Review

Opening a draft PR starts the review bot (`.github/workflows/review-bot.yaml`). It posts one status
comment (started, then finished) and one review, mostly as inline threads. This skill is the author's
side of that loop. Stay in the session that wrote the code: you know things about the task that the
PR does not show, and that is what makes your answers to the bot worth more than a fresh agent's.

All commands below run from the repository root. `cli.mjs` is `.github/scripts/review-bot/cli.mjs`;
it finds the PR from the current branch and uses your `gh` login.

## Procedure

### Step 1: Push and open the draft PR

1. Run the [`quality-check`](../quality-check/SKILL.md) skill and add a changeset if the change is
   user-facing ([`create-changeset`](../create-changeset/SKILL.md)). Commit everything.
2. Push the branch. If it has no PR, open one as a **draft**:

   ```sh
   gh pr create --draft --title "<conventional commit title>" --body-file <file>
   ```

   Put the context a reviewer cannot get from the diff in the description: the linked ticket, why
   this approach, what was ruled out, what is deliberately left for later. The bot reads it too, so
   context written here saves a round of comments.

3. If the PR exists and is already ready for review, stop: the bot only reviews drafts.

### Step 2: Wait for the review

The review takes a few minutes. Run this in the background and carry on when it returns; do not
poll it yourself.

```sh
node .github/scripts/review-bot/cli.mjs status --wait
```

It prints JSON once the bot has finished on the PR's head commit (or after 20 minutes). Read
`review`:

| `review`                      | Meaning                                    | Do                                                                                                 |
| ----------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `finished`                    | The bot reviewed the head commit           | Go to Step 3                                                                                       |
| `failed`                      | The run failed; the status comment has why | Tell the developer, with the run link from the PR. Do not mark ready                               |
| `none`                        | The bot never started                      | The PR is from a fork or not a draft, or the bot is not set up. Tell the developer and stop        |
| `started`, `stale`, `pending` | Still running at the timeout               | Check the run with `gh run list --workflow review-bot.yaml`, then wait again or tell the developer |

### Step 3: Decide on every open thread

`openThreads` lists the bot's unresolved threads with their tag (`T1`…), severity, body and replies.
Handle the ones with `"awaiting": "author"`. For each, read the code it points at and choose:

- **Fix** when the finding is right. Most are cheap to fix and not worth debating.
- **Decline** when you know something that makes it wrong or not worth doing: a constraint from the
  ticket, a decision made earlier in this session, behaviour that is intentional, a fix that belongs
  in another PR. Verify the reason against the code first. "The bot is probably wrong" is not one.
- **Ask** when you cannot tell which it is. Put the question in the thread, or to the developer if
  only they can answer.

Do not adopt a suggestion you believe is wrong just to close the thread, and do not decline one
because it is inconvenient.

### Step 4: Act, once per round

Make all the fixes first, as **one commit**, and push once. Every push starts a new review, so one
push per round keeps the bot to one pass.

Then answer each thread:

```sh
# Fixed: say where, and close the thread.
node .github/scripts/review-bot/cli.mjs reply --thread T1 --resolve --message "Fixed in <short sha>."

# Declined: give the reason and leave the thread open for the bot to answer.
node .github/scripts/review-bot/cli.mjs reply --thread T2 --message "<reason>"
```

Writing a reply:

- Lead with the decision and the reason in one or two sentences. Add detail after that only if the
  reviewer needs it to check your claim.
- State facts you verified. Link the ticket or point at the file and line that backs the reason.
- If a human reviewer would ask the same question, the reason belongs in the PR description or a
  code comment as well. Add it there in the same commit.

Who closes a thread:

- You resolve what you **fixed**, and `low` findings you declined with a reason.
- You leave declined `medium`, `high` and `critical` threads open. On its next pass the bot either
  accepts the reply and resolves the thread, or answers in the thread.
- When the bot's last word on a thread is "Accepted, resolving." but the thread is still open,
  resolve it.

### Step 5: Get the next pass

- **You pushed:** the bot starts by itself. Go back to Step 2.
- **You only replied:** nothing triggers the bot, so ask for a pass and wait for a review newer than
  the one you just read (`reviewedAt` from the last status output):

  ```sh
  gh workflow run review-bot.yaml -f pr=<number>
  node .github/scripts/review-bot/cli.mjs status --wait --after <reviewedAt>
  ```

### Step 6: Mark the PR ready, or stop

When the status prints `"ready": true`, the bot has reviewed the head commit and none of its threads
are unresolved. Mark the PR ready and tell the developer:

```sh
gh pr ready
```

Stop and hand over to the developer instead when:

- **A thread has gone two rounds without agreement.** Do not reply a third time. Leave it open.
- **Three review rounds have passed** and threads are still open.
- **The review `failed`** or never started.

Give them the open threads with links, your position on each, and the bot's. If they decide to go
ahead anyway, add an "Open for human reviewer" section to the PR description listing those threads,
then run `gh pr ready`. Never mark the PR ready with open threads on your own judgement.

## Output

Report to the developer:

1. The PR link and whether it is now ready for review.
2. Findings fixed, by commit.
3. Findings declined, each with its reason and whether the bot accepted it.
4. Anything still open, and what you need from them.
