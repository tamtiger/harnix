import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { initializeProject } from "src/commands/init.js";
import { inspectEpicRecords } from "src/core/doctor/project-epics.js";
import type { DoctorFinding } from "src/core/doctor/findings.js";
import type { TaskRecord } from "src/core/tasks/task.js";
import { buildEpic, buildTaskV3 } from "test/support/builders.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-doctor-epics-");
const GOOD = "20260105-090000-good";

async function project(epics: Record<string, string>): Promise<string> {
  const root = await temporaryRepository();
  await initializeProject({ developer: "tam", root, yes: true });
  for (const [folder, content] of Object.entries(epics)) {
    const directory = join(root, ".harnix", "epics", folder);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, "epic.json"), content);
  }
  return root;
}

async function inspect(root: string, tasks: TaskRecord[] = []): Promise<DoctorFinding[]> {
  const findings: DoctorFinding[] = [];
  await inspectEpicRecords(root, new Map(tasks.map((task) => [`tasks/2026-01/${task.id}`, task])), findings);
  return findings;
}

describe("epic record diagnostics", () => {
  it("warns for each unusable epic, live or archived, with its real path and no file content", async () => {
    const root = await project({
      [`2026-01/${GOOD}`]: JSON.stringify(buildEpic({ id: GOOD })),
      "2026-01/20260105-090001-cut": '{ "title": "private words',
      "_archive/2026-01/20260105-090002-schema": JSON.stringify({ generator: "harnix", schemaVersion: 9 }),
    });

    const findings = await inspect(root);

    expect(findings).toEqual([
      expect.objectContaining({
        code: "epic-unreadable",
        severity: "warning",
        path: "epics/2026-01/20260105-090001-cut/epic.json",
        message: expect.stringContaining("not valid JSON") as string,
      }),
      expect.objectContaining({
        code: "epic-unreadable",
        path: "epics/_archive/2026-01/20260105-090002-schema/epic.json",
        message: expect.stringContaining("Invalid or unsupported epic record") as string,
      }),
    ]);
    expect(JSON.stringify(findings)).not.toContain("private words");
    expect(JSON.stringify(findings)).not.toContain(root);
  });

  it("warns for a task whose epic does not exist, and not for a broken epic or a task without one", async () => {
    const root = await project({ [`2026-01/${GOOD}`]: "{ broken" });
    const task = (id: string, epicId?: string) => buildTaskV3({ id, ...(epicId === undefined ? {} : { epicId }) });

    const findings = await inspect(root, [
      task("20260106-000000-a", GOOD),
      task("20260106-000001-b", "20260105-090009-gone"),
      task("20260106-000002-c"),
    ]);

    expect(findings.map((item) => item.code)).toEqual(["epic-unreadable", "task-epic-missing"]);
    expect(findings[1]).toMatchObject({ path: "tasks/2026-01/20260106-000001-b/task.json", severity: "warning" });
  });
});
