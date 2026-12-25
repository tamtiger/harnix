import { afterEach, describe, expect, it, vi } from "vitest";

import { runCli } from "src/cli-program.js";
import { output } from "test/support/integration-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { implementingTaskV3, initializeUtcProject, loadPersistedTask } from "test/support/workflow-fixtures.js";

const originalCwd = process.cwd();
const originalExitCode = process.exitCode;
const fixture = useTemporaryRepositories("harnix-input-hints-");
afterEach(() => {
  process.chdir(originalCwd);
  process.exitCode = originalExitCode;
  vi.restoreAllMocks();
});

async function run(argv: string[]) {
  const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  const code = await runCli(["node", "harnix", ...argv], {});
  const result = { code, out: output(stdout.mock.calls), err: output(stderr.mock.calls) };
  stdout.mockRestore();
  stderr.mockRestore();
  return result;
}

const errorOf = (out: string): { message: string; hint?: string } =>
  (JSON.parse(out.trim().split("\n").at(-1)!) as { error: { message: string; hint?: string } }).error;

async function project(): Promise<{ root: string; id: string }> {
  const root = await fixture();
  const task = await implementingTaskV3(root);
  process.chdir(root);
  return { root, id: task.id };
}

describe("comma-joined paths", () => {
  it.each(["--relevant-path", "--relevant-spec"])(
    "refuses %s with a comma-joined value and keeps the task",
    async (flag) => {
      const { root, id } = await project();
      const before = await loadPersistedTask(root, id);

      const result = await run(["workflow", "--set-paths", flag, "src/a.ts,src/b.ts"]);

      expect(result.code).toBe(2);
      expect(errorOf(result.out).hint).toContain(`${flag} <path> ${flag}`);
      expect(await loadPersistedTask(root, id)).toEqual(before);
    },
  );

  it("refuses a comma-joined path in a --batch payload", async () => {
    const { root } = await project();
    const { writeFile } = await import("node:fs/promises");
    await writeFile(`${root}/batch.json`, JSON.stringify({ paths: { paths: ["src/a.ts,src/b.ts"] } }));

    const result = await run(["workflow", "--batch", "--file", "batch.json"]);

    expect(result.code).toBe(2);
    expect(errorOf(result.out).message).toContain("src/a.ts,src/b.ts");
  });

  it("still takes a brace glob", async () => {
    await project();

    const result = await run(["workflow", "--set-paths", "--relevant-path", "src/{a,b}.ts"]);

    expect(result.code).toBe(0);
  });
});

describe("two actions and waiving", () => {
  it("says to run one action at a time and that a breaker reset needs the user", async () => {
    await project();

    const result = await run([
      "workflow",
      "--run-check",
      "check",
      "--reset-breaker",
      "check",
      "--reason",
      "x".repeat(12),
    ]);

    expect(errorOf(result.out).message).toContain("requires exactly one of");
    expect(errorOf(result.out).hint).toMatch(/từng action.*người dùng nói rõ là reset/su);
  });

  it("does not mention the breaker for two other actions", async () => {
    await project();

    const result = await run(["workflow", "--inspect", "--preflight"]);

    expect(errorOf(result.out).hint).toContain("từng action");
    expect(errorOf(result.out).hint).not.toContain("reset-breaker");
  });

  it.each(["--waive", "--waived"])("points %s at a --batch waiver instead of --save", async (flag) => {
    await project();

    const result = await run(["workflow", "--criterion", "ac", flag]);

    expect(errorOf(result.out).hint).toMatch(/"waived".*waiverReason.*--batch --file/su);
    expect(errorOf(result.out).hint).not.toContain("--save");
  });
});

describe("repo-map --refs with something that is not an identifier", () => {
  it.each([
    ["a.b.c", "c"],
    ["save(", "save"],
    ["class PaymentRequest", "PaymentRequest"],
  ])("names the runnable --refs command for %s", async (symbol, identifier) => {
    await project();

    const result = await run(["repo-map", "--refs", symbol]);

    expect(result.code).toBe(2);
    expect(errorOf(result.out).hint).toContain(`harnix repo-map --refs ${identifier}`);
  });

  it("keeps only the --query hint for free text", async () => {
    await project();

    const result = await run(["repo-map", "--refs", "two words"]);

    expect(errorOf(result.out).hint).not.toContain("--refs ");
  });
});

describe("a required check input that matches nothing", () => {
  it("is an advisory at ready, not a failure", async () => {
    const root = await fixture();
    await initializeUtcProject(root);
    process.chdir(root);
    await run(["workflow", "--init", "--title", "Second", "--command", "pnpm test", "--input", "nowhere/**"]);

    const result = await run(["workflow", "--transition", "ready/ready", "--dry-run"]);

    expect(result.code).toBe(0);
    expect(JSON.parse(result.out)).toMatchObject({
      valid: true,
      advisories: expect.arrayContaining([expect.stringContaining("nowhere/**")]),
    });
  });
});
