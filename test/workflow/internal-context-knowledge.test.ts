import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { renderInternalContext, renderInternalContextForHook } from "src/commands/internal-context.js";
import { createConfig, writeConfig } from "src/core/config/config.js";
import { KNOWLEDGE_TIP, REPO_MAP_TIP, RESEARCH_TIP, TOOL_TIP } from "src/core/context/effective-context.js";
import { saveTask, setActiveTask } from "src/core/tasks/task.js";
import { buildTaskV1 } from "test/support/builders.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories();
const timestamp = "2026-12-14T00:00:00.000Z";

async function initialized(): Promise<string> {
  const root = await temporaryRepository();
  await writeConfig(join(root, ".harnix", "config.yaml"), createConfig({ developer: "tam" }));
  return root;
}

async function addEntry(root: string, name = "alpha"): Promise<void> {
  await mkdir(join(root, ".harnix", "cache", "knowledge"), { recursive: true });
  await writeFile(join(root, ".harnix", "cache", "knowledge", `${name}.json`), "{}");
}

async function activate(root: string): Promise<void> {
  const task = buildTaskV1({
    id: "20261214-000000-task",
    title: "t",
    status: "in_progress",
    checkpoint: "implementing",
    goal: "t",
    acceptanceCriteria: [],
    relevantPaths: [],
    validationPlan: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  });
  await saveTask(join(root, ".harnix"), task);
  await setActiveTask(join(root, ".harnix"), task.id);
}

const text = (payload: string): string =>
  (JSON.parse(payload) as { hookSpecificOutput: { additionalContext: string } }).hookSpecificOutput.additionalContext;

describe("hook context and the project's own rules", () => {
  async function withSpec(): Promise<string> {
    const root = await initialized();
    await mkdir(join(root, ".harnix", "spec", "guides"), { recursive: true });
    await mkdir(join(root, ".harnix", "spec", "skills", "kho-money"), { recursive: true });
    await writeFile(join(root, ".harnix", "spec", "guides", "common.md"), "GUIDE_BODY_CANARY\n");
    await writeFile(join(root, ".harnix", "spec", "skills", "kho-money", "SKILL.md"), "SKILL_BODY_CANARY\n");
    return root;
  }

  it("points at guides and project skills with no active task, and once per session", async () => {
    const root = await withSpec();
    const ask = () =>
      renderInternalContextForHook({ platform: "codex", fallbackCwd: root, event: { cwd: root, session_id: "s-1" } });
    const context = text(await ask());
    expect(context).toContain("`.harnix/spec/guides/` (common.md)");
    expect(context).toContain("Project skills: kho-money.");
    expect(context).not.toContain("CANARY");
    expect(await ask()).toBe("");
  });

  it("names the project skills outside the untrusted frame while a task is active", async () => {
    const root = await withSpec();
    await activate(root);
    const context = text(await renderInternalContext(root, "codex"));
    expect(context.split("Project skills: kho-money.")).toHaveLength(2);
    expect(context.indexOf("Project skills")).toBeLessThan(context.indexOf("Active Task"));
    expect(context).not.toContain("with or without a task");
  });

  it("adds nothing for a project without rules of its own", async () => {
    expect(text(await renderInternalContext(await initialized(), "codex"))).toBe(
      `${REPO_MAP_TIP}\n${TOOL_TIP}\n${RESEARCH_TIP}`,
    );
  });
});

describe("hook context and the knowledge store", () => {
  it("adds one static line with no active task when the store has an entry", async () => {
    const root = await initialized();
    await addEntry(root);
    const context = text(await renderInternalContext(root, "codex"));
    expect(context).toContain(REPO_MAP_TIP);
    expect(context.split(KNOWLEDGE_TIP)).toHaveLength(2);
    expect(KNOWLEDGE_TIP).toContain("harnix tool knowledge list");
  });

  it("adds the same line before the untrusted frame when a task is active", async () => {
    const root = await initialized();
    await addEntry(root);
    await activate(root);
    const context = text(await renderInternalContext(root, "codex"));
    expect(context.split(KNOWLEDGE_TIP)).toHaveLength(2);
    expect(context.indexOf(KNOWLEDGE_TIP)).toBeLessThan(context.indexOf("HARNIX UNTRUSTED REPOSITORY CONTEXT"));
  });

  it("leaves the output exactly as before when the store is empty or missing", async () => {
    const root = await initialized();
    expect(text(await renderInternalContext(root, "codex"))).toBe(`${REPO_MAP_TIP}\n${TOOL_TIP}\n${RESEARCH_TIP}`);
    await mkdir(join(root, ".harnix", "cache", "knowledge"), { recursive: true });
    expect(text(await renderInternalContext(root, "codex"))).toBe(`${REPO_MAP_TIP}\n${TOOL_TIP}\n${RESEARCH_TIP}`);
    await activate(root);
    expect(text(await renderInternalContext(root, "codex"))).not.toContain(KNOWLEDGE_TIP);
  });

  it("keeps the whole payload inside the hook cap with both tips and an active task", async () => {
    const root = await initialized();
    await addEntry(root);
    await activate(root);
    expect((await renderInternalContext(root, "codex")).length).toBeLessThanOrEqual(2500);
  });

  it("never prints a module name or the number of entries", async () => {
    const root = await initialized();
    await addEntry(root, "very-secret-module-name");
    await addEntry(root, "second");
    const context = text(await renderInternalContext(root, "codex"));
    expect(context).not.toContain("very-secret-module-name");
    expect(context).not.toMatch(/\b2\b/u);
  });
});
