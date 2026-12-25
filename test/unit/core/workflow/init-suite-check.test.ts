import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import type { ValidationCheckV3 } from "src/core/tasks/task.js";
import type { InitCheckSpec } from "src/core/workflow/init-spec.js";
import { initTaskWorkflow } from "src/core/workflow/init-task.js";
import { initializeUtcProject } from "test/support/workflow-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories();

async function writeTestProject(root: string): Promise<void> {
  await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { test: "vitest run" } }));
  await mkdir(join(root, "test"), { recursive: true });
  await writeFile(join(root, "test", "sample.test.ts"), "");
}

describe("a declared check that already runs the whole suite", () => {
  const suite = {
    id: "chk-all",
    criterionIds: ["ac-1"],
    command: "npm test",
    scope: "full" as const,
    inputs: ["src/**", "test/**"],
  };

  async function checks(change: Partial<InitCheckSpec>, criteria = ["one"]): Promise<ValidationCheckV3[]> {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeTestProject(root);
    const task = await initTaskWorkflow(root, { title: "Task", criteria, checks: [{ ...suite, ...change }] });
    return task.validationPlan;
  }

  const planned = async (change: Partial<InitCheckSpec>, criteria?: string[]): Promise<string[]> =>
    (await checks(change, criteria)).map(({ id }) => id);

  it("replaces the default suite check", async () => {
    expect(await planned({})).toEqual(["chk-all"]);
    // Left at the default scope it is still the suite check, so it gets the full scope of the one it replaces.
    expect(await checks({ scope: "focused" })).toMatchObject([{ id: "chk-all", scope: "full" }]);
  });

  it.each<[string, Partial<InitCheckSpec>, string[]?]>([
    ["runs another command", { command: "npx vitest run test/a.test.ts" }],
    ["runs in another directory", { cwd: "test" }],
    ["misses a criterion", {}, ["one", "two"]],
    ["does not cover the tests", { inputs: ["src/**"] }],
  ])("does not when it %s", async (_why, change, criteria) => {
    expect(await planned(change, criteria)).toContain("check-suite");
  });
});
