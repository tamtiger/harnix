import { describe, expect, it } from "vitest";

import { preflightWorkflow } from "src/core/workflow/preflight.js";
import { saveWorkflow } from "src/core/workflow/save.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject, taskV3 } from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories();

describe("preflight awaitHint", () => {
  it("is present only at nextStage await, and tells to stop for the user's approval", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    const planning = taskV3("planning", "planning");
    await saveWorkflow(root, { task: planning });
    await expect(preflightWorkflow(root)).resolves.not.toHaveProperty("awaitHint");
    await saveWorkflow(root, {
      task: { ...planning, status: "ready", checkpoint: "ready", updatedAt: "2026-08-13T00:01:00.000Z" },
    });

    const ready = await preflightWorkflow(root);

    expect(ready.nextStage).toBe("await");
    expect(ready.awaitHint).toMatch(/dừng/iu);
    expect(ready.awaitHint).toContain("harnix workflow --transition in_progress/implementing");
  });

  it("is absent when --expected-task turns the stage into stop", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    const planning = taskV3("planning", "planning");
    await saveWorkflow(root, { task: planning });
    await saveWorkflow(root, {
      task: { ...planning, status: "ready", checkpoint: "ready", updatedAt: "2026-08-13T00:01:00.000Z" },
    });

    const switched = await preflightWorkflow(root, Date.now(), undefined, "20260101-000000-other");

    expect(switched.nextStage).toBe("stop");
    expect(switched).not.toHaveProperty("awaitHint");
  });
});
