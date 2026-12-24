import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";

import { runCli } from "src/cli-program.js";
import { initializeProject } from "src/commands/init.js";
import { output } from "test/support/integration-fixtures.js";

type Run = (
  command: string,
  args: string[],
  options: { cwd: string },
) => { status: number; stdout: string; stderr: string };

const { exerciseRunCheck } = (await import(new URL("../../scripts/exercise-run-check.mjs", import.meta.url).href)) as {
  exerciseRunCheck(root: string, project: string, run: Run): string[];
};

const root = fileURLToPath(new URL("../..", import.meta.url));
const directories: string[] = [];
const LOG = ".harnix/tmp/check-logs/chk-focused.log";

function project(): string {
  const directory = mkdtempSync(join(tmpdir(), "harnix-run-check-exercise-test-"));
  mkdirSync(join(directory, ".harnix", "tmp", "check-logs"), { recursive: true });
  mkdirSync(join(directory, "src"));
  directories.push(directory);
  return directory;
}

const reply = (json: object, status = 0) => ({ status, stdout: `${JSON.stringify(json)}\n`, stderr: "" });

/** A stand-in for the built CLI that behaves as the scenario expects; `broken` drops the failure log and the skipped list. */
function fakeCli(directory: string, broken = false): Run {
  let runChecks = 0;
  let green = false;
  const logFile = join(directory, ...LOG.split("/"));
  return (_command, args) => {
    const action = args.slice(2);
    if (action.includes("--run-checks")) {
      runChecks += 1;
      if (runChecks === 1)
        return reply({
          ran: [{ id: "chk-focused", result: "fail", exitCode: 1 }],
          remaining: [],
          ...(broken ? {} : { skipped: ["criterion", "transition", "finish"] }),
        });
      return reply({ status: "completed" });
    }
    if (action.includes("--run-check")) {
      if (action.includes("--")) return { status: 1, stdout: "", stderr: "differs from the declared command" };
      if (!green) {
        green = true;
        if (!broken) writeFileSync(logFile, "line 0\nline 59\nassertion: flag is not ok\n");
        return reply({ result: "fail", ...(broken ? {} : { logPath: LOG }) });
      }
      rmSync(logFile, { force: true });
      return reply({ result: "pass" });
    }
    return reply({});
  };
}

const originalCwd = process.cwd();
const originalExitCode = process.exitCode;

afterEach(() => {
  process.chdir(originalCwd);
  process.exitCode = originalExitCode;
  vi.restoreAllMocks();
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

describe("scripts/exercise-run-check.mjs", () => {
  it("passes when the CLI runs the declared command, keeps the log, stops the batch and finishes it", () => {
    const directory = project();

    expect(exerciseRunCheck(root, directory, fakeCli(directory))).toEqual([]);
  });

  it("reports a missing log path, a missing skipped list and a log that is not there", () => {
    const directory = project();

    const failures = exerciseRunCheck(root, directory, fakeCli(directory, true));

    expect(failures.some((line) => line.includes("returns logPath"))).toBe(true);
    expect(failures.some((line) => line.includes("whole output"))).toBe(true);
    expect(failures.some((line) => line.includes("skipped"))).toBe(true);
  });
});

/** Runs one check through the public CLI; the check is a real process that prints `text` and exits with `exitCode`. */
async function runPrintedCheck(text: string, exitCode: number) {
  const directory = project();
  await initializeProject({ developer: "tam", root: directory, yes: true });
  writeFileSync(join(directory, "src", "output.txt"), text);
  writeFileSync(
    join(directory, "src", "runner.cjs"),
    `process.stdout.write(require("node:fs").readFileSync("src/output.txt", "utf8"));process.exitCode = ${exitCode};`,
  );
  process.chdir(directory);
  const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  const command = ["--command", "node src/runner.cjs", "--input", "src/**"];
  await runCli(["node", "harnix", "workflow", "--init", "--title", "Runner", "--slug", "runner", ...command]);
  stdout.mockClear();
  const code = await runCli(["node", "harnix", "workflow", "--run-check", "check-1"]);
  const result = JSON.parse(output(stdout.mock.calls)) as { result?: string; error?: { message: string } };
  stdout.mockClear();
  await runCli(["node", "harnix", "status", "--checks"]);
  const { checks } = JSON.parse(output(stdout.mock.calls)) as { checks: { id: string; state: string }[] };
  return { code, result, state: checks.find((check) => check.id === "check-1")?.state };
}

describe("workflow --run-check on what a test runner printed", () => {
  it("refuses a dotnet run whose filter matched nothing and records nothing", async () => {
    const run = await runPrintedCheck("No test matches the given testcase filter `Name=x` in App.Tests.dll\n", 0);

    expect(run.code).toBe(2);
    expect(run.result.error?.message).toContain("no test to run");
    expect(run.state).toBe("pending");
  });

  it("records a go run where one package passed and another has no test file", async () => {
    const run = await runPrintedCheck("ok  \ta/core\t0.012s\n?   \ta/cmd\t[no test files]\n", 0);

    expect(run.result).toMatchObject({ result: "pass" });
    expect(run.state).toBe("passed");
  });

  it("records a red run as failed although its output names a missing command", async () => {
    const run = await runPrintedCheck("sh: tool: command not found\n==== 1 failed, 4 passed in 0.12s ====\n", 1);

    expect(run.result).toMatchObject({ result: "fail" });
    expect(run.state).toBe("failed");
  });

  it("still reports a command that does not exist as not started", async () => {
    const run = await runPrintedCheck("sh: vitest: command not found\n", 127);

    expect(run.code).toBe(2);
    expect(run.result.error?.message).toContain("could not start");
    expect(run.state).toBe("pending");
  });
});
