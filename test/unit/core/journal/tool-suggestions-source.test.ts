import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { suggestToolsForProject } from "src/core/journal/tool-suggestions-source.js";
import { saveTask } from "src/core/tasks/task.js";
import { at, buildCheck, buildTaskV3 } from "test/support/builders.js";
import { initializeUtcProject } from "test/support/workflow-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-tool-suggestions-");

async function saveWithCommand(root: string, index: number, command: string, status?: "cancelled"): Promise<void> {
  await saveTask(
    join(root, ".harnix"),
    buildTaskV3({
      id: `20261001-00000${index}-task-${index}`,
      ...(status === undefined
        ? {}
        : {
            status,
            checkpoint: "cancelling",
            cancellation: { reason: "Task không còn cần thiết nữa.", authorizedBy: "user" as const },
            cancelledAt: at(50),
            updatedAt: at(40),
          }),
      validationPlan: [buildCheck({ command })],
    }),
  );
}

describe("suggestToolsForProject", () => {
  it("suggests a script for a check command that three live tasks declare", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    for (const index of [1, 2, 3]) await saveWithCommand(root, index, `pnpm vitest run test/file-${index}.test.ts`);

    const report = await suggestToolsForProject(root);

    expect(report.scanned).toBe(3);
    expect(report.suggestions).toEqual([
      expect.objectContaining({ kind: "script", shape: "pnpm vitest run <arg>", tasks: 3 }),
    ]);
  });

  it("ignores cancelled tasks and commands that already are a package script", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { "test:gates": "vitest run" } }));
    await saveWithCommand(root, 1, "pnpm test:gates");
    await saveWithCommand(root, 2, "pnpm test:gates");
    await saveWithCommand(root, 3, "pnpm test:gates");
    await saveWithCommand(root, 4, "pnpm vitest run a.test.ts", "cancelled");

    const report = await suggestToolsForProject(root);

    expect(report.scanned).toBe(3);
    expect(report.suggestions).toEqual([]);
  });

  it("returns an empty report when there are no tasks", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);

    expect(await suggestToolsForProject(root)).toEqual({ scanned: 0, suggestions: [] });
  });
});
