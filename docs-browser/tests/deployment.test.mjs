import assert from "node:assert/strict";
import { test } from "node:test";

import { deploymentBadge } from "../src/deployment.ts";

const appShell = {
  name: "@example/project",
  version: "1.2.3",
  repositoryUrl: "https://github.com/example/project",
};

test("local development is labeled Local even when a deployment is specified", () => {
  assert.deepEqual(deploymentBadge(true, appShell, "pr", "123"), {
    label: "Local",
    variant: "subtle-neutral",
  });
});

test("PR builds show the PR number and link back to the PR", () => {
  assert.deepEqual(deploymentBadge(false, appShell, "pr", "123"), {
    label: "Preview #123",
    variant: "subtle-warning",
    href: "https://github.com/example/project/pull/123",
  });
});

test("main preview builds show the short SHA and link to the full commit", () => {
  const sha = "abc1234567890123456789012345678901234567a";
  assert.deepEqual(deploymentBadge(false, appShell, "main", undefined, sha), {
    label: "main @ abc1234",
    variant: "subtle-warning",
    href: `https://github.com/example/project/commit/${sha}`,
  });
});

test("main preview builds without a SHA link to the main branch", () => {
  assert.deepEqual(deploymentBadge(false, appShell, "main", undefined, ""), {
    label: "Main preview",
    variant: "subtle-warning",
    href: "https://github.com/example/project/tree/main",
  });
});

const releaseBadge = {
  label: "v1.2.3",
  variant: "subtle-info",
  href: "https://github.com/example/project/releases#release-%40example%2Fproject%401.2.3",
};

test("release and unspecified builds link the built version to its release heading", () => {
  assert.deepEqual(deploymentBadge(false, appShell, "release", "123"), releaseBadge);
  assert.deepEqual(deploymentBadge(false, appShell), releaseBadge);
});

test("PR builds with an invalid PR number fall back to the version badge", () => {
  for (const invalid of [undefined, "", "0", "-1", "1.5", "not a number"]) {
    assert.deepEqual(deploymentBadge(false, appShell, "pr", invalid), releaseBadge);
  }
});
