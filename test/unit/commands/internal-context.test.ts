import { describe, expect, it } from "vitest";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { renderInternalContextForHook } from "src/commands/internal-context.js";
import { readHooksSeen } from "src/core/context/hook-seen.js";
import { createConfig, writeConfig } from "src/core/config/config.js";
import { saveTask, setActiveTask, type TaskRecord } from "src/core/tasks/task.js";
import { buildTaskV1 } from "test/support/builders.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories();

describe("internal context hook caching", () => {
  it("elides duplicate context injection for repeated calls with same session_id", async () => {
    const root = await temporaryRepository();
    const config = createConfig({ developer: "tam" });
    config.context.mode = "full";
    await writeConfig(join(root, ".harnix", "config.yaml"), config);
    await mkdir(join(root, "docs"), { recursive: true });
    await writeFile(join(root, "docs", "a.md"), "sample context content");
    const task: TaskRecord = buildTaskV1({
      id: "20260807-120000-session-task",
      title: "t",
      status: "in_progress",
      checkpoint: "implementing",
      goal: "t",
      acceptanceCriteria: [],
      relevantPaths: ["docs/a.md"],
      validationPlan: [],
      createdAt: "2026-08-13T00:00:00.000Z",
      updatedAt: "2026-08-13T00:00:00.000Z",
    });
    await saveTask(join(root, ".harnix"), task);
    await setActiveTask(join(root, ".harnix"), task.id);

    const first = await renderInternalContextForHook({
      platform: "codex",
      fallbackCwd: root,
      event: { session_id: "sess-123", cwd: root },
    });
    expect(first).toContain("sample context content");

    const second = await renderInternalContextForHook({
      platform: "codex",
      fallbackCwd: root,
      event: { session_id: "sess-123", cwd: root },
    });
    expect(second).toBe("");
  });
});

async function prepare(
  fields: Pick<Partial<TaskRecord>, "status" | "checkpoint" | "completedAt"> = {},
): Promise<string> {
  const root = await temporaryRepository();
  const config = createConfig({ developer: "tam" });
  config.context.mode = "full";
  await writeConfig(join(root, ".harnix", "config.yaml"), config);
  await mkdir(join(root, "docs"), { recursive: true });
  await writeFile(join(root, "docs", "a.md"), "sample context content");
  const task = buildTaskV1({
    id: "20260807-120000-session-task",
    title: "t",
    status: "in_progress",
    checkpoint: "implementing",
    goal: "t",
    acceptanceCriteria: [],
    relevantPaths: ["docs/a.md"],
    validationPlan: [],
    createdAt: "2026-08-13T00:00:00.000Z",
    updatedAt: "2026-08-13T00:00:00.000Z",
    ...fields,
  });
  await saveTask(join(root, ".harnix"), task);
  await setActiveTask(join(root, ".harnix"), task.id);
  return root;
}

const call = (root: string, sessionId?: string, elapsedMs?: number): Promise<string> =>
  renderInternalContextForHook({
    platform: "codex",
    fallbackCwd: root,
    event: { cwd: root, ...(sessionId === undefined ? {} : { session_id: sessionId }) },
    ...(elapsedMs === undefined ? {} : { elapsedMs: () => elapsedMs }),
  });

describe("internal context per-session dedup", () => {
  it("dedups two interleaved sessions independently (A, B, A, B)", async () => {
    const root = await prepare();
    expect(await call(root, "A")).toContain("sample context content");
    expect(await call(root, "B")).toContain("sample context content");
    expect(await call(root, "A")).toBe("");
    expect(await call(root, "B")).toBe("");
  });

  it("always injects and never writes a cache when the event has no session id", async () => {
    const root = await prepare();
    expect(await call(root)).toContain("sample context content");
    expect(await call(root)).toContain("sample context content");
    const tmp = join(root, ".harnix", "tmp");
    const names = await readdir(tmp).catch(() => [] as string[]);
    expect(names).not.toContain("context-cache");
  });

  it("sends the context again after a run so slow that the host may have dropped its output", async () => {
    const root = await prepare();
    expect(await call(root, "A", 3_001)).toContain("sample context content");
    expect(await call(root, "A", 500)).toContain("sample context content");
    expect(await call(root, "A", 3_001)).toBe("");
  });

  it("injects again for a session when the payload changes", async () => {
    const root = await prepare();
    expect(await call(root, "A")).toContain("sample context content");
    expect(await call(root, "A")).toBe("");
    await writeFile(join(root, "docs", "a.md"), "changed context content");
    expect(await call(root, "A")).toContain("changed context content");
  });
});

describe("SessionStart after a compaction", () => {
  const send = (root: string, event: Record<string, unknown>, elapsedMs = 0): Promise<string> =>
    renderInternalContextForHook({
      platform: "claude",
      fallbackCwd: root,
      event: { cwd: root, session_id: "S", ...event },
      elapsedMs: () => elapsedMs,
    });
  const compacted = { hook_event_name: "SessionStart", source: "compact" };
  const prompt = { hook_event_name: "UserPromptSubmit" };

  it("sends the block again although the session already received it, and not once more on the next prompt", async () => {
    const root = await prepare();
    const first = await send(root, prompt);
    expect(first).toContain("sample context content");
    expect(await send(root, prompt)).toBe("");

    expect(await send(root, compacted)).toBe(first);
    expect(await send(root, prompt)).toBe("");
    expect(await send(root, compacted)).toBe(first);
  });

  it("lets the next prompt send the block when the compaction hook was too slow to be read", async () => {
    const root = await prepare();
    const first = await send(root, prompt);

    expect(await send(root, compacted, 4_000)).toBe(first);
    expect(await send(root, prompt)).toBe(first);
  });

  it.each([{ source: "startup" }, { source: "resume" }, { source: "clear" }, { source: 7 }, {}])(
    "stays silent for %o and leaves the first prompt its block",
    async (fields) => {
      const root = await prepare();
      expect(await send(root, { hook_event_name: "SessionStart", ...fields })).toBe("");
      expect(await send(root, prompt)).toContain("sample context content");
    },
  );

  it("stays silent without an unfinished task and outside a project", async () => {
    const root = await prepare();
    await writeFile(join(root, ".harnix", "tasks", ".active"), "");
    expect(await send(root, compacted)).toBe("");

    const done = await prepare({
      status: "completed",
      checkpoint: "finishing",
      completedAt: "2026-08-13T00:00:00.000Z",
    });
    expect(await send(done, compacted)).toBe("");

    expect(await send(await temporaryRepository(), compacted)).toBe("");
  });

  it("sends the block when the event carries no session id", async () => {
    const root = await prepare();
    expect(await send(root, { ...compacted, session_id: undefined })).toContain("sample context content");
  });
});

describe("hook last seen", () => {
  const seen = async (root: string, platform: string) =>
    (await readHooksSeen(root)).find((hook) => hook.platform === platform)?.lastSeen ?? null;

  it("is recorded for the platform that ran, also when the hook prints nothing", async () => {
    const root = await prepare();
    expect(
      await renderInternalContextForHook({
        platform: "claude",
        fallbackCwd: root,
        event: { cwd: root, hook_event_name: "SessionStart", source: "startup" },
      }),
    ).toBe("");
    expect(await seen(root, "claude")).not.toBeNull();
    expect(await seen(root, "codex")).toBeNull();
  });

  it("leaves the answer as it is when the record cannot be written", async () => {
    const root = await prepare();
    await mkdir(join(root, ".harnix", "tmp"), { recursive: true });
    await writeFile(join(root, ".harnix", "tmp", "hook-seen"), "not a folder");

    expect(await call(root, "A")).toContain("sample context content");
    expect(await seen(root, "codex")).toBeNull();
  });
});
