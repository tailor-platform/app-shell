// Temporary: print why Copilot refuses the model request.
import { createRequire } from "node:module";
import { realpathSync, mkdtempSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
const crag = realpathSync(process.argv[2]);
const sdk = createRequire(crag).resolve("@microsoft/copilot-sdk");
const { CopilotClient, RuntimeConnection } = await import(pathToFileURL(sdk));
const show = (e) =>
  String(e?.message ?? e).slice(0, 600) + " data=" + JSON.stringify(e?.data ?? null)?.slice(0, 600);
setTimeout(() => {
  console.log("probe timed out");
  process.exit(0);
}, 90_000).unref();
const client = new CopilotClient({
  mode: "empty",
  runtime: RuntimeConnection.forInProcess({ baseDirectory: mkdtempSync(join(tmpdir(), "probe-")) }),
  github: { useLoggedInUser: true },
});
try {
  const models = await client.listModels();
  console.log(
    "models:",
    models.map((m) => `${m.id}[${m.policy?.state ?? "-"}]`).join(" ") || "(none)",
  );
} catch (e) {
  console.log("listModels failed:", show(e));
}
for (const [model, effort] of [
  ["gpt-6.2-sol", "xhigh"],
  ["gpt-6.2-sol", undefined],
  [undefined, undefined],
]) {
  const label = `${model ?? "default"}/${effort ?? "default"}`;
  try {
    const session = await client.createSession({
      ...(model ? { model } : {}),
      ...(effort ? { inference: { reasoningEffort: effort } } : {}),
      tools: { availableTools: [] },
      permissions: { mode: "manual", onRequest: () => ({ kind: "reject" }) },
    });
    session.on?.("session.error", (e) =>
      console.log(label, "session.error:", JSON.stringify(e.data).slice(0, 700)),
    );
    const r = await session.sendAndWait({ prompt: "Reply with OK." }, undefined, 25_000);
    console.log(label, "ok:", JSON.stringify(r?.data?.content ?? r).slice(0, 80));
  } catch (e) {
    console.log(label, "failed:", show(e));
  }
}
process.exit(0);
