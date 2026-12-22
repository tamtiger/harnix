import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { untrackedEvidenceAdvisories } from "src/core/workflow/untracked-evidence-advisory.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject, taskV3, writeProjectSource } from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories("harnix-untracked-evidence-");

async function advisoriesFor(command: string | undefined, inputs = ["src/**"], required = true): Promise<string[]> {
  const root = await temporaryRepository();
  await initializeUtcProject(root);
  await writeProjectSource(root);
  for (const directory of [".harnix/tmp", ".harnix/spec"]) {
    await mkdir(join(root, directory), { recursive: true });
    await writeFile(join(root, directory, "probe.mjs"), "x\n");
  }
  const task = taskV3("planning", "planning");
  task.validationPlan = task.validationPlan.map((check) => {
    const next = { ...check, inputs, required };
    if (command === undefined) delete next.command;
    else next.command = command;
    return next;
  });
  return untrackedEvidenceAdvisories(root, task);
}

describe("untrackedEvidenceAdvisories", () => {
  it("always warns about a script under .harnix/tmp, even when an input names it", async () => {
    for (const command of [
      "node .harnix/tmp/probe.mjs",
      "node .harnix\\tmp\\probe.mjs",
      'bash -c "node ./.harnix/tmp/probe.mjs"',
    ]) {
      const found = await advisoriesFor(command, ["src/**", ".harnix/tmp/**"]);
      expect(found).toHaveLength(1);
      expect(found[0]).toContain(".harnix/tmp");
      expect(found[0]).not.toContain("probe.mjs");
    }
  });

  it("warns about another .harnix file only while no input covers it", async () => {
    await expect(advisoriesFor("node .harnix/spec/probe.mjs")).resolves.toEqual([expect.stringContaining("inputs")]);
    await expect(advisoriesFor("node .harnix/spec/probe.mjs", ["src/**", ".harnix/spec/**"])).resolves.toEqual([]);
  });

  it("stays silent for other commands, a missing command and an optional check", async () => {
    await expect(advisoriesFor("pnpm run test")).resolves.toEqual([]);
    await expect(advisoriesFor(undefined)).resolves.toEqual([]);
    await expect(advisoriesFor("node x.harnix/tmp/probe.mjs")).resolves.toEqual([]);
    await expect(advisoriesFor("node .harnix/tmp/probe.mjs", ["src/**"], false)).resolves.toEqual([]);
  });
});

describe("untrackedEvidenceAdvisories with path lists", () => {
  it("does not report a glob it cannot compare with the hashed files", async () => {
    await expect(advisoriesFor("node --test .harnix/spec/*.mjs", [".harnix/spec/**"])).resolves.toEqual([]);
  });

  it("splits a comma separated list", async () => {
    const command = "node .harnix/spec/probe.mjs,src/a.js";
    await expect(advisoriesFor(command, ["src/**", ".harnix/spec/**"])).resolves.toEqual([]);
  });

  it("leaves an input problem to the advisory that owns it", async () => {
    await expect(advisoriesFor("node .harnix/spec/probe.mjs", ["nowhere/**"])).resolves.toEqual([]);
  });
});

describe("untrackedEvidenceAdvisories with an uncovered glob", () => {
  it("warns when no hashed file is under the folder of the glob", async () => {
    await expect(advisoriesFor("node --test .harnix/spec/*.mjs")).resolves.toEqual([
      expect.stringContaining("inputs do not cover"),
    ]);
  });
});
