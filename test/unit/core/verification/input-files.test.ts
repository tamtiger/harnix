import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { inspectRequiredChecks } from "src/core/verification/check-report.js";
import { computeInputDigest } from "src/core/verification/input-digest.js";
import { readInputFiles, shareInputFiles, type InputFiles } from "src/core/verification/input-files.js";
import type { TaskRecordV3 } from "src/core/tasks/task.js";
import { buildCheck, buildEvidence, buildTaskV3 } from "test/support/builders.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-input-files-");
const now = Date.parse("2026-12-24T01:00:00.000Z");

async function seed(): Promise<{ root: string; task: TaskRecordV3 }> {
  const root = await temporaryRepository();
  await mkdir(join(root, "src"));
  await mkdir(join(root, "test"));
  await writeFile(join(root, "src", "a.ts"), "export const a = 1;\r\n");
  await writeFile(join(root, "test", "a.test.ts"), "a;\n");
  const inputs = { unit: ["src/**", "test/**"], lint: ["src/**"], suite: ["**"] };
  const base = buildTaskV3({
    validationPlan: Object.entries(inputs).map(([id, globs]) =>
      buildCheck({ id, criterionIds: ["ac-one"], inputs: globs }),
    ),
  });
  const evidence = await Promise.all(
    Object.keys(inputs).map(async (id) => ({
      ...buildEvidence({ id: `ev-${id}`, checkId: id, recordedAt: "2026-12-24T00:00:00.000Z" }),
      inputDigest: (await computeInputDigest(root, base, id)).inputDigest,
    })),
  );
  return { root, task: { ...base, evidence } };
}

function counted(files: InputFiles): { files: InputFiles; matched: string[]; hashed: string[] } {
  const matched: string[] = [];
  const hashed: string[] = [];
  return {
    matched,
    hashed,
    files: {
      match: (input) => (matched.push(input), files.match(input)),
      hash: (path) => (hashed.push(path), files.hash(path)),
    },
  };
}

describe("input files of a check", () => {
  it("reads each file and matches each input once for all the checks of one report", async () => {
    const { root, task } = await seed();
    const { files, matched, hashed } = counted(readInputFiles(root));

    const reports = await inspectRequiredChecks(root, "unused", task, now, files);

    expect(reports.map(({ id, state }) => `${id} ${state}`)).toEqual(["unit passed", "lint passed", "suite passed"]);
    expect(matched.sort()).toEqual(["**", "src/**", "test/**"]);
    expect(hashed.sort()).toEqual(["src/a.ts", "test/a.test.ts"]);
  });

  it("gives the same snapshot shared or not", async () => {
    const { root, task } = await seed();
    const shared = shareInputFiles(readInputFiles(root));

    for (const { id } of task.validationPlan)
      expect(await computeInputDigest(root, task, id, shared)).toEqual(await computeInputDigest(root, task, id));
  });

  it("sees a change in the next report, so a shared read never outlives one", async () => {
    const { root, task } = await seed();
    await inspectRequiredChecks(root, "unused", task, now);
    await writeFile(join(root, "test", "a.test.ts"), "changed;\n");

    const reports = await inspectRequiredChecks(root, "unused", task, now);

    expect(reports.map(({ id, state }) => `${id} ${state}`)).toEqual(["unit stale", "lint passed", "suite stale"]);
  });
});
