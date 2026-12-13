import { readFile, writeFile } from "node:fs/promises";

import { describe, expect, it, vi } from "vitest";

import { resolveActiveTask } from "src/core/tasks/task.js";
import { linesNamingCheck } from "src/core/workflow/plan-check-notice.js";
import { removeCheckWorkflow } from "src/core/workflow/remove-check.js";
import { saveWorkflow } from "src/core/workflow/save.js";
import { buildCheck, buildCriterion } from "test/support/builders.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject, taskV3 } from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories();
const NOW = "2026-08-13T00:30:00.000Z";

async function planningWithDuplicateSuite(root: string): Promise<string> {
  await initializeUtcProject(root);
  await saveWorkflow(root, {
    task: {
      ...taskV3("planning", "planning"),
      acceptanceCriteria: [buildCriterion({ id: "a", text: "done" })],
      validationPlan: [
        buildCheck({ id: "check", criterionIds: ["a"], inputs: ["src/**"] }),
        buildCheck({ id: "check-dup", scope: "full", criterionIds: ["a"], inputs: ["src/**"] }),
      ],
    },
  });
  return ((await resolveActiveTask(`${root}/.harnix`)) as { id: string }).id;
}

function captureStderr(): { text: () => string; restore: () => void } {
  const written: string[] = [];
  const spy = vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
    written.push(String(chunk));
    return true;
  });
  return { text: () => written.join(""), restore: () => spy.mockRestore() };
}

describe("linesNamingCheck", () => {
  it("finds a check id as a whole token, not as part of a longer id", () => {
    const text = "- [ ] [check] one\n- [ ] [check-dup] two\n| a | check-dup | x |\nno id here\n";

    expect(linesNamingCheck(text, "check-dup")).toEqual([2, 3]);
    expect(linesNamingCheck(text, "check")).toEqual([1]);
    expect(linesNamingCheck(text, "chk-none")).toEqual([]);
  });
});

describe("noteDocumentsNamingRemovedCheck through --remove-check", () => {
  it("notes on stderr the plan.md lines that still name the removed check, and writes nothing", async () => {
    const root = await temporaryRepository();
    const id = await planningWithDuplicateSuite(root);
    const planPath = `${root}/.harnix/tasks/${id.slice(0, 4)}-${id.slice(4, 6)}/${id}/plan.md`;
    const plan = "# Plan\n- [ ] [check] Slice\n- [ ] [check-dup] Slice duplicate\n| a | check-dup | x | full |\n";
    await writeFile(planPath, plan, "utf8");
    const stderr = captureStderr();

    await removeCheckWorkflow(root, "check-dup", {}, NOW);
    stderr.restore();

    expect(stderr.text()).toMatch(/^notice: plan\.md still names \[check-dup\] on 2 lines \(3, 4\)/mu);
    expect(stderr.text()).toContain("--scaffold-docs --force");
    await expect(readFile(planPath, "utf8")).resolves.toBe(plan);
  });

  it("prints no notice when no document names the removed check", async () => {
    const root = await temporaryRepository();
    await planningWithDuplicateSuite(root);
    const stderr = captureStderr();

    await removeCheckWorkflow(root, "check-dup", {}, NOW);
    stderr.restore();

    expect(stderr.text()).not.toMatch(/still names/u);
  });
});
