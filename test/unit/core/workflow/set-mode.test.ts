import { describe, expect, it, vi } from "vitest";

import { resolveActiveTask } from "src/core/tasks/task.js";
import { setModeWorkflow } from "src/core/workflow/set-mode.js";
import { saveWorkflow } from "src/core/workflow/save.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject, taskV3, writeProjectSource } from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories();
const NOW = "2026-08-13T00:30:00.000Z";

async function planningProject(root: string, mode: "lite" | "full" = "lite") {
  await initializeUtcProject(root);
  await writeProjectSource(root);
  const planning = { ...taskV3("planning", "planning"), mode };
  await saveWorkflow(root, { task: planning });
  return planning;
}

describe("setModeWorkflow", () => {
  it("raises a planning Lite task to Full and keeps its criteria, checks, decisions and risks", async () => {
    const root = await temporaryRepository();
    const before = await planningProject(root);

    const after = await setModeWorkflow(root, "full", NOW);

    expect(after.mode).toBe("full");
    expect(after.acceptanceCriteria).toEqual(before.acceptanceCriteria);
    expect(after.validationPlan).toEqual(before.validationPlan);
    expect((await resolveActiveTask(`${root}/.harnix`))?.mode).toBe("full");
  });

  it("answers the mode the task already has with a notice and leaves the task as it is", async () => {
    const root = await temporaryRepository();
    const before = await planningProject(root);
    const write = vi.spyOn(process.stderr, "write").mockImplementation(() => true);

    const after = await setModeWorkflow(root, "lite", NOW);

    expect(after.mode).toBe("lite");
    expect(after.updatedAt).toBe(before.updatedAt);
    expect(String(write.mock.calls.map(([line]) => line).join(""))).toMatch(/nothing changed/u);
    write.mockRestore();
  });

  it("refuses to lower a Full task to Lite and says why", async () => {
    const root = await temporaryRepository();
    await planningProject(root, "full");

    await expect(setModeWorkflow(root, "lite", NOW)).rejects.toThrow(/Full task cannot be lowered to Lite/u);
  });

  it("refuses a value that is neither lite nor full and names both", async () => {
    const root = await temporaryRepository();
    await planningProject(root);

    await expect(setModeWorkflow(root, "medium", NOW)).rejects.toThrow(/lite or full/u);
  });

  it("refuses a task past planning and points to replan", async () => {
    const root = await temporaryRepository();
    const planning = await planningProject(root);
    await saveWorkflow(root, {
      task: { ...planning, status: "ready", checkpoint: "ready", updatedAt: "2026-08-13T00:01:00.000Z" },
    });

    await expect(setModeWorkflow(root, "full", NOW)).rejects.toThrow(/only while the task is in planning.*replan/su);
  });
});
