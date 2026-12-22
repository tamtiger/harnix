import { describe, expect, it } from "vitest";

import { inputMatchAdvisories } from "src/core/workflow/input-match-advisory.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject, taskV3, writeProjectSource } from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories("harnix-input-match-");

async function advisoriesFor(input: string): Promise<string[]> {
  const root = await temporaryRepository();
  await initializeUtcProject(root);
  await writeProjectSource(root);
  const task = taskV3("planning", "planning");
  task.validationPlan = task.validationPlan.map((check) => ({ ...check, inputs: [input] }));
  return inputMatchAdvisories(root, task);
}

describe("inputMatchAdvisories", () => {
  it("names a required check input that matches nothing", async () => {
    await expect(advisoriesFor("nowhere/**")).resolves.toEqual([expect.stringContaining('"nowhere/**"')]);
  });

  it("is silent for an input that matches a file", async () => {
    await expect(advisoriesFor("src/**")).resolves.toEqual([]);
  });
});
