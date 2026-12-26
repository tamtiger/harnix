import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { batchWorkflow } from "src/core/workflow/batch.js";
import { declarationNotices } from "src/core/workflow/check-declaration-notice.js";
import { initTaskWorkflow } from "src/core/workflow/init-task.js";
import { setCheckWorkflow } from "src/core/workflow/plan-edit.js";
import { saveWorkflow } from "src/core/workflow/save.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject, taskV3, writeProjectSource } from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories("harnix-declaration-");
afterEach(() => vi.restoreAllMocks());

async function project(): Promise<string> {
  const root = await temporaryRepository();
  await initializeUtcProject(root);
  await writeProjectSource(root);
  await mkdir(join(root, "routes"), { recursive: true });
  await writeFile(join(root, "routes", "+page.svelte"), "x");
  return root;
}
const notices = async (check: { command?: string; inputs?: string[] }) =>
  declarationNotices(await project(), [{ id: "k1", inputs: [], ...check }]);

describe("what a check declaration is told at once", () => {
  it("names an input that matches no file and stays silent for one that does", async () => {
    expect(await notices({ inputs: ["src/**", "nowhere/**"] })).toEqual([
      expect.stringMatching(/check k1.*"nowhere\/\*\*" matches no file yet/u),
    ]);
    expect(await notices({ inputs: ["src/**"] })).toEqual([]);
  });

  it("shows how to write globs joined with a plus, but never questions a real path that has one", async () => {
    const [joined] = await notices({ inputs: ["src/**+routes/**"] });
    expect(joined).toContain('--input "src/**" --input "routes/**"');
    expect(await notices({ inputs: ["routes/+page.svelte"] })).toEqual([]);
    const [missing] = await notices({ inputs: ["routes/+layout.svelte"] });
    expect(missing).not.toContain("--input");
  });

  it.each(["pnpm lint && pnpm test", "pnpm lint&&pnpm test", "pnpm test | tail -5", "a || b", "pnpm lint; pnpm test"])(
    "says a check runs without a shell: %s",
    async (command) => {
      const [notice] = await notices({ command });
      expect(notice).toMatch(/without a shell/u);
      expect(notice).toContain("bash -c");
    },
  );

  it.each(['bash -c "pnpm lint && pnpm test"', "vitest -t 'a | b'", "vitest -t a|b", "pnpm test"])(
    "is silent for %s",
    async (command) => {
      expect(await notices({ command })).toEqual([]);
    },
  );

  it("is printed by --set-check, --batch and --init, and the check is still saved", async () => {
    const root = await project();
    await saveWorkflow(root, { task: taskV3("planning", "planning") });
    const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    const printed = (): string => stderr.mock.calls.map((call) => String(call[0])).join("");
    const base = { description: "d", scope: "focused", criteria: ["a"] } as const;

    const set = await setCheckWorkflow(root, { ...base, id: "k2", command: "a && b", inputs: ["none/**"] });
    expect(set.validationPlan.some((check) => check.id === "k2")).toBe(true);
    expect(printed()).toMatch(/^notice: check k2.*matches no file yet[^]*^notice: check k2.*without a shell/mu);

    stderr.mockClear();
    await setCheckWorkflow(root, { id: "k2", description: "chỉ đổi mô tả" });
    expect(printed()).not.toContain("matches no file");

    stderr.mockClear();
    await batchWorkflow(root, { checks: [{ ...base, id: "k3", command: "x", inputs: ["none/**"] }] });
    expect(printed()).toContain("notice: check k3");

    stderr.mockClear();
    await initTaskWorkflow(root, {
      title: "Another task",
      criteria: ["Works"],
      checks: [{ id: "k4", command: "x", criterionIds: ["ac-1"], inputs: ["none/**"], scope: "focused" }],
      activate: false,
    });
    expect(printed()).toContain("notice: check k4");
  });
});
