import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { runCli } from "src/cli-program.js";
import { output } from "test/support/integration-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { implementingTaskV3 } from "test/support/workflow-fixtures.js";

const originalCwd = process.cwd();
const originalExitCode = process.exitCode;
const fixture = useTemporaryRepositories("harnix-workflow-id-lists-");
afterEach(() => {
  process.chdir(originalCwd);
  process.exitCode = originalExitCode;
  vi.restoreAllMocks();
});

async function run(argv: string[]) {
  const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  const code = await runCli(["node", "harnix", "workflow", ...argv]);
  const result = { code, out: output(stdout.mock.calls), err: output(stderr.mock.calls) };
  stdout.mockRestore();
  stderr.mockRestore();
  return result;
}

const REASON = "Bổ sung kiểm tra theo yêu cầu mới";

async function taskWithTwoCriteria(): Promise<void> {
  const root = await fixture();
  await implementingTaskV3(root);
  await mkdir(join(root, "test"), { recursive: true });
  await writeFile(join(root, "test", "dummy.test.ts"), "export {};");
  process.chdir(root);
  await run(["--add-criterion", "b", "--text", "Tiêu chí thứ hai", "--check", "check", "--reason", REASON, "--brief"]);
}

const setCheck = (criteria: string) =>
  run(
    ["--set-check", "gateway", "--reason", REASON, "--criteria", criteria, "--input", "src/**", "--description"].concat(
      ["Kiểm tra danh sách id", "--scope", "focused", "--command", "pnpm test", "--full"],
    ),
  );

describe.sequential("id lists in workflow flags", () => {
  it.each(["a+b", "a,b", "a b", "a + b"])("reads %j as the two criterion ids a and b", async (criteria) => {
    await taskWithTwoCriteria();

    const result = await setCheck(criteria);

    expect(result.code, result.err).toBe(0);
    const task = JSON.parse(result.out) as { validationPlan: { id: string; criterionIds: string[] }[] };
    expect(task.validationPlan.find((check) => check.id === "gateway")?.criterionIds).toEqual(["a", "b"]);
  });
});
