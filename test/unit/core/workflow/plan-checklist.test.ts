import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { saveTask, setActiveTask } from "src/core/tasks/task.js";
import { computeInputDigest } from "src/core/verification/input-digest.js";
import { finishWorkflowTask } from "src/core/workflow/finish.js";
import { planChecklistProblem } from "src/core/workflow/plan-checklist.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { finishingTask } from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories();
const ID = "20260807-120000-plan";

async function kindOf(mode: "lite" | "full", plan?: string): Promise<string | undefined> {
  const root = await temporaryRepository();
  const directory = join(root, "tasks", "2026-08", ID);
  await mkdir(directory, { recursive: true });
  if (plan !== undefined) await writeFile(join(directory, "plan.md"), plan);
  return (await planChecklistProblem(root, { id: ID, mode }))?.kind;
}

describe("plan checklist before verifying and at finish", () => {
  it("accepts ticked items and names an item that is not ticked", async () => {
    expect(await kindOf("full", "# Plan\n- [x] done\n")).toBeUndefined();
    expect(await kindOf("full", "# Plan\n- [x] done\n- [ ] open\n")).toBe("unticked");
    expect(await kindOf("lite", "- [ ] open\n")).toBe("unticked");
  });

  it("refuses a Full plan whose items were all removed or that is gone, and never asks a Lite task for one", async () => {
    expect(await kindOf("full", "# Plan\nprose only\n")).toBe("missing");
    expect(await kindOf("full")).toBe("missing");
    expect(await kindOf("lite", "# Plan\nprose only\n")).toBeUndefined();
    expect(await kindOf("lite")).toBeUndefined();
  });

  it("stops the finish of such a task, and lets it finish once the items are back", async () => {
    const root = await temporaryRepository();
    const current = new Date().toISOString();
    const lite = await finishingTask(root, current);
    const full = { ...lite, id: ID, mode: "full" as const };
    const { inputDigest } = await computeInputDigest(root, full, "check");
    full.evidence = lite.evidence.map((entry) => ({ ...entry, inputDigest }));
    await saveTask(root, full);
    await setActiveTask(root, ID);
    const plan = join(root, "tasks", "2026-08", ID, "plan.md");
    await writeFile(plan, "# Plan\nprose only\n");
    const finish = () => finishWorkflowTask(root, join(root, "journal.jsonl"), "tam", full, current);

    await expect(finish()).rejects.toThrow(/Cannot finish: plan\.md of this Full task has no checklist item left/u);

    await writeFile(plan, "# Plan\n- [x] done\n");
    expect((await finish()).status).toBe("completed");
  });
});
