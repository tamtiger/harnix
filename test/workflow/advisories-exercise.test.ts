import { afterEach, describe, expect, it, vi } from "vitest";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

import { runCli } from "src/cli-program.js";
import { output } from "test/support/integration-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject } from "test/support/workflow-fixtures.js";

interface Scenario {
  name: string;
  match: RegExp;
  expect: boolean;
}

type Cli = (...args: string[]) => Promise<{ json: unknown; stderr: string }>;

const originalCwd = process.cwd();
const originalExitCode = process.exitCode;
const temporaryRepository = useTemporaryRepositories("harnix-epic-walk-");
afterEach(() => {
  process.chdir(originalCwd);
  process.exitCode = originalExitCode;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const cli: Cli = async (...args) => {
  const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  await runCli(["node", "harnix", ...args], {});
  const result = { json: JSON.parse(output(stdout.mock.calls)) as unknown, stderr: output(stderr.mock.calls) };
  stdout.mockRestore();
  stderr.mockRestore();
  return result;
};

const { CASES, evaluate, exerciseEpics } = (await import(
  new URL("../../scripts/exercise-advisories.mjs", import.meta.url).href
)) as {
  CASES: Scenario[];
  evaluate(scenario: Scenario, observed: string[]): string | undefined;
  exerciseEpics(run: Cli): Promise<string[]>;
};

describe("scripts/exercise-advisories.mjs", () => {
  it("covers the early edit, stale draft, code-only evidence and premortem advisories, present and absent", () => {
    const names = CASES.map((scenario) => scenario.name).join("\n");

    expect(names).toMatch(/changed while planning/u);
    expect(names).toMatch(/real ready transition/u);
    expect(names).toMatch(/commit on relevantPaths/u);
    expect(names).toMatch(/code-only evidence with no risk/u);
    expect(names).toMatch(/premortem/u);
    expect(CASES.some((scenario) => scenario.expect)).toBe(true);
    expect(CASES.some((scenario) => !scenario.expect)).toBe(true);
  });

  it("gives the epic advice in stdout and stderr, and questions a second epic only while the first is untouched", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { test: "node -e 0" } }));
    process.chdir(root);
    // Every command at one instant: members are dated one second apart, so they lie in the future here.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-01T08:00:00.500Z") });

    await expect(exerciseEpics(cli)).resolves.toEqual([]);
  });

  it("reports what is missing when the CLI gives no advice", async () => {
    const failures = await exerciseEpics(async () => ({ json: { advisories: [] }, stderr: "" }));

    expect(failures.join("\n")).toMatch(/merge advice is missing/u);
    expect(failures.join("\n")).toMatch(/no advice about a second epic/u);
  });

  it("passes when the advisory shows up exactly as expected and reports the case that does not", () => {
    const present = { name: "x", match: /already changed/u, expect: true };
    const absent = { name: "y", match: /already changed/u, expect: false };

    expect(evaluate(present, ["Files already changed here"])).toBeUndefined();
    expect(evaluate(absent, ["something else"])).toBeUndefined();
    expect(evaluate(present, [])).toContain("expected");
    expect(evaluate(absent, ["Files already changed here"])).toContain("absent");
  });
});
