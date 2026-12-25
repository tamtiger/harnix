import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { saveTask, setActiveTask, type TaskRecordV3 } from "src/core/tasks/task.js";
import { computeInputDigest } from "src/core/verification/input-digest.js";
import { preflightWorkflow } from "src/core/workflow/preflight.js";
import { checksAtRetryLimit, RETRY_HINT } from "src/core/workflow/retry-limit.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject, taskV3, writeProjectSource } from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories("harnix-retry-limit-");
const NOW = Date.parse("2026-08-13T00:03:00.000Z");

async function twiceRed(): Promise<{ root: string; task: TaskRecordV3 }> {
  const root = await temporaryRepository();
  await initializeUtcProject(root);
  await writeProjectSource(root);
  const base = taskV3("in_progress", "implementing");
  const { inputDigest } = await computeInputDigest(root, base, "check");
  const task: TaskRecordV3 = {
    ...base,
    evidence: ["00:01", "00:02"].map((time, index) => ({
      id: `failed-${index}`,
      checkId: "check",
      recordedAt: `2026-08-13T${time}:00.000Z`,
      result: "fail" as const,
      exitCode: 1,
      summary: "red",
      artifactPaths: [],
      inputDigest,
    })),
  };
  await saveTask(join(root, ".harnix"), task);
  await setActiveTask(join(root, ".harnix"), task.id);
  return { root, task };
}

describe("a check that failed twice in a row", () => {
  it("stops preflight with the rule for going on while its inputs are unchanged", async () => {
    const { root } = await twiceRed();

    const result = await preflightWorkflow(root, NOW);

    expect(result).toMatchObject({ retryLimitReached: ["check"], nextStage: "stop", retryHint: RETRY_HINT });
    expect(RETRY_HINT).toMatch(/một vòng.*không phải là cho phép reset/u);
    expect(await preflightWorkflow(root, NOW, undefined, "20260101-000000-other")).not.toHaveProperty("retryHint");
  });

  it("no longer stops preflight once its inputs changed, like --run-check", async () => {
    const { root } = await twiceRed();
    await writeFile(join(root, "src", "a.ts"), "export const a = 2;\n");

    const result = await preflightWorkflow(root, NOW);

    expect(result).toMatchObject({ retryLimitReached: [], nextStage: "implement" });
    expect(result).not.toHaveProperty("retryHint");
  });

  it("stays at the limit when the inputs cannot be read", async () => {
    const { root, task } = await twiceRed();
    await writeFile(join(root, "src", "a.ts"), "export const a = 2;\n");
    const broken = {
      ...task,
      validationPlan: task.validationPlan.map((check) => ({ ...check, inputs: ["../out/**"] })),
    };

    expect(await checksAtRetryLimit(root, broken, NOW)).toEqual(["check"]);
  });
});
