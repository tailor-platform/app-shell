import assert from "node:assert/strict";
import { test } from "node:test";

import { deploymentBadge } from "../src/deployment.ts";

const appShell = { version: "1.2.3", repositoryUrl: "https://github.com/example/project" };

test("local development is labeled Local even when a PR number is set", () => {
  assert.deepEqual(deploymentBadge(true, appShell, "123"), { label: "Local" });
});

test("PR builds show the PR number and link back to the PR", () => {
  assert.deepEqual(deploymentBadge(false, appShell, "123"), {
    label: "Preview #123",
    href: "https://github.com/example/project/pull/123",
  });
});

test("production builds without a valid PR number show the built version", () => {
  for (const invalid of [undefined, "", "0", "-1", "1.5", "not a number"]) {
    assert.deepEqual(deploymentBadge(false, appShell, invalid), { label: "v1.2.3" });
  }
});
