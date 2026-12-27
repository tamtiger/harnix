import { describe, expect, it } from "vitest";

import { launcherFailure, noTestsRan, summarizeCheckOutput } from "src/core/workflow/check-output.js";

const vitestReport = [
  " Test Files  1 failed | 2 passed (3)",
  "",
  "⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯",
  "",
  " FAIL  test/unit/a.test.ts > suite A > does one thing",
  "AssertionError: expected 1 to be 2 // Object.is equality",
  "",
  "- Expected",
  "+ Received",
  "",
  " ❯ test/unit/a.test.ts:10:5",
  "",
  "⎯⎯⎯⎯⎯⎯⎯[1/2]⎯",
  "",
  " FAIL  test/unit/b.test.ts > does another",
  "Error: boom",
  " ❯ test/unit/b.test.ts:3:1",
].join("\n");

describe("summarizeCheckOutput", () => {
  it("lists each failing vitest test with the first line of its message", () => {
    expect(summarizeCheckOutput(vitestReport)).toBe(
      [
        "suite A > does one thing: AssertionError: expected 1 to be 2 // Object.is equality",
        "does another: Error: boom",
      ].join("\n"),
    );
  });

  it("keeps at most 10 failures and 800 characters", () => {
    const many = Array.from(
      { length: 14 },
      (_, index) => ` FAIL  t.test.ts > case ${index}\nError: ${"x".repeat(120)}`,
    ).join("\n\n");

    const summary = summarizeCheckOutput(many);

    expect(summary.length).toBeLessThanOrEqual(800);
    expect(summary).toContain("case 0");
    expect(summary).not.toContain("case 13");
  });

  it("falls back to the last 600 characters of an unrecognized output", () => {
    const summary = summarizeCheckOutput(`${"a".repeat(1000)}END`);

    expect(summary).toHaveLength(600);
    expect(summary.endsWith("END")).toBe(true);
  });

  it("drops ANSI codes and hides absolute machine paths", () => {
    const summary = summarizeCheckOutput(
      "\u001b[31merror\u001b[0m at C:\\Users\\dev\\repo\\src\\a.ts and /home/dev/repo/src/b.ts",
    );

    expect(summary).toBe("error at <path> and <path>");
  });

  it("keeps a web address and still hides a file address", () => {
    const text = "see https://example.com/a/b/c.html and http://x.y/z/ but file:///home/dev/repo/a.ts";
    expect(summarizeCheckOutput(text)).toBe("see https://example.com/a/b/c.html and http://x.y/z/ but file://<path>");
  });
});

describe("launcherFailure", () => {
  it.each([
    ["ERR_PNPM_NO_PKG_MANIFEST  No package.json found in C:\\x", "no package.json"],
    [" ERR_PNPM_NO_SCRIPT  Missing script: test", "missing script"],
    ["'pnpm' is not recognized as an internal or external command,", "command not found"],
    ["bash: pnpm: command not found", "command not found"],
    ["sh: vitest: command not found\n NX   Ran target test\n ✖  1/1 failed", "command not found"],
    ["npm error code ENOENT\nnpm error enoent Could not read package.json", "no package.json"],
  ])("recognizes the launcher error in %j", (output, reason) => {
    expect(launcherFailure(output, 1)).toContain(reason);
  });

  it("ignores a passing run, a red test and an unknown failure", () => {
    expect(launcherFailure("ERR_PNPM_NO_PKG_MANIFEST", 0)).toBeUndefined();
    expect(launcherFailure(`${vitestReport}\nERR_PNPM_NO_SCRIPT`, 1)).toBeUndefined();
    expect(launcherFailure(" RUN  v3.2.7 D:/MyProject\n × test/a.test.ts\n ERR_PNPM_NO_SCRIPT", 1)).toBeUndefined();
    expect(launcherFailure("tests failed", 1)).toBeUndefined();
  });

  it.each([
    "PRINT 'bash: sqlcmd: command not found'",
    "Missing script: seed (printed by a SQL PRINT)",
    "'dotnet' is not recognized as an internal or external command",
    "ERR_PNPM_NO_SCRIPT while seeding",
  ])("never reports a launcher error for exit code 0 whatever the output says: %j", (output) => {
    expect(launcherFailure(output, 0)).toBeUndefined();
    expect(launcherFailure(output, 0, "sqlcmd")).toBeUndefined();
  });

  it.each([
    ["pytest", "sh: foo: command not found\n==== 1 failed, 4 passed in 0.12s ===="],
    ["unittest", "sh: foo: command not found\nRan 5 tests in 0.010s\n\nFAILED (failures=1)"],
    ["dotnet", "sh: foo: command not found\nFailed!  - Failed:     1, Passed:     4, Skipped:     0, Total:     5"],
    ["dotnet detailed", "Missing script: seed\nTotal tests: 5\n     Passed: 4\n     Failed: 1"],
    ["cargo", "sh: foo: command not found\ntest result: FAILED. 4 passed; 1 failed; 0 ignored"],
    ["go", "sh: foo: command not found\n--- FAIL: TestA (0.00s)\nFAIL\nFAIL\texample.com/app\t0.01s"],
    ["mocha", "sh: foo: command not found\n  4 passing (12ms)\n  1 failing"],
    ["jest", "sh: foo: command not found\nTests:       1 failed, 4 passed, 5 total"],
    ["gradle", "sh: foo: command not found\n5 tests completed, 1 failed"],
    ["maven", "sh: foo: command not found\n[ERROR] Tests run: 5, Failures: 1, Errors: 0, Skipped: 0"],
    ["phpunit", "sh: foo: command not found\nTests: 5, Assertions: 7, Failures: 1."],
    ["playwright", "sh: foo: command not found\n  1 failed\n    a.spec.ts:3:1\n  4 passed (3.1s)"],
    ["rspec", "sh: foo: command not found\n5 examples, 1 failure"],
  ])("treats a red %s summary as a red test even when the output names a missing command", (_runner, output) => {
    expect(launcherFailure(output, 1)).toBeUndefined();
  });

  it("reads a red summary through terminal colors", () => {
    const output = "sh: foo: command not found\n\u001b[31m  1 failing\u001b[0m";

    expect(launcherFailure(output, 1)).toBeUndefined();
  });

  it("provides a helpful suggestion when pytest is not found in PATH", () => {
    expect(launcherFailure("'pytest' is not recognized as an internal or external command", 1, "pytest")).toContain(
      "try 'python -m pytest'",
    );
    expect(launcherFailure("bash: pytest: command not found", 1)).toContain("try 'python -m pytest'");
  });
});

describe("noTestsRan", () => {
  it.each([
    "No test is available in App.dll. Make sure that test discoverers & executors are registered.",
    "No test files found, exiting with code 0",
    "Total tests: 0",
    "Ran 0 tests in 0.000s",
    "collected 0 items",
    "No tests found, exiting with code 0",
    "?   	example.com/app	[no test files]",
    "Test summary: total: 0, failed: 0, succeeded: 0, skipped: 0, duration: 0.5s",
    "No test matches the given testcase filter `Name=x` in App.Tests.dll",
    "running 0 tests\n\ntest result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 3 filtered out",
    "testing: warning: no tests to run\nPASS\nok  \texample.com/app\t0.01s [no tests to run]",
    "ok  \texample.com/app\t(cached) [no tests to run]",
    "  0 passing (2ms)",
    "> Task :test NO-SOURCE\n\nBUILD SUCCESSFUL in 1s",
    "No tests executed!",
    "OK, but no tests executed!",
    "No examples found.\n\n0 examples, 0 failures",
    "Tests run: 0, Failures: 0, Errors: 0, Skipped: 0",
    "Test Suites: 0 total\nTests:       0 total",
    "> Task :integrationTests NO-SOURCE\n\nBUILD SUCCESSFUL in 1s",
    "\u001b[32m  0 passing\u001b[0m (2ms)",
    "\u001b[1mTests:\u001b[22m       0 total",
    "test result: \u001b[32mok\u001b[0m. 0 passed; 0 failed",
  ])("recognizes an empty run in %j", (output) => {
    expect(noTestsRan(output, 0)).toBeDefined();
  });

  it.each([
    ["go", "ok  \texample.com/app\t0.012s\n?   \texample.com/app/cmd\t[no test files]"],
    ["go cached", "?   \texample.com/app/cmd\t[no test files]\nok  \texample.com/app\t(cached)"],
    ["go coverage", "ok  \texample.com/app\t0.01s\tcoverage: 80.0% of statements\n?   \ta/b\t[no test files]"],
    ["cargo", "test result: ok. 3 passed; 0 failed\n\nrunning 0 tests\n\ntest result: ok. 0 passed; 0 failed"],
    ["dotnet detailed", "No test matches the given testcase filter `x` in A.dll\nTotal tests: 4\n     Passed: 4"],
    ["mocha", "  0 passing (1ms)\n  12 passing (30ms)"],
    ["gradle", "> Task :lib:test NO-SOURCE\n> Task :app:test\n\nBUILD SUCCESSFUL in 1s"],
    ["gradle build", "> Task :compileJava\n> Task :test NO-SOURCE\n> Task :check UP-TO-DATE\n> Task :build"],
    ["dotnet terminal logger", "No test matches the given testcase filter `x`\nTest summary: total: 5, failed: 0"],
    ["phpunit", "No tests executed!\nOK (3 tests, 5 assertions)"],
    ["phpunit single", "No tests executed!\nOK (1 test, 1 assertion)"],
    ["rspec", "0 examples, 0 failures\n4 examples, 0 failures"],
    ["maven", "Tests run: 0, Failures: 0\nTests run: 6, Failures: 0, Errors: 0, Skipped: 0"],
    ["cargo then node:test", "test result: ok. 0 passed; 0 failed\n# tests 12\n# pass 12\n# fail 0"],
    ["cargo then node:test spec", "test result: ok. 0 passed; 0 failed\nℹ tests 12\nℹ pass 12\nℹ fail 0"],
    ["cargo then ava", "test result: ok. 0 passed; 0 failed\n\n  12 tests passed"],
    ["cargo then coloured vitest", "test result: ok. 0 passed; 0 failed\n Tests  \u001b[32m5 passed\u001b[39m (5)"],
    ["gradle plural task", "> Task :test NO-SOURCE\n> Task :integrationTests\n\nBUILD SUCCESSFUL in 1s"],
    ["gradle multiplatform", "> Task :app:test NO-SOURCE\n> Task :lib:allTests UP-TO-DATE\n\nBUILD SUCCESSFUL in 1s"],
    ["a count that only ends in zero", "10 passing\n20 examples, 0 failures\nTotal tests: 10"],
  ])("accepts a run where one part passed and another had no test: %s", (_runner, output) => {
    expect(noTestsRan(output, 0)).toBeUndefined();
  });

  it("stays silent for a failed run, a run with passing tests and plain output", () => {
    expect(noTestsRan("No test is available in x.dll", 1)).toBeUndefined();
    expect(
      noTestsRan("No test is available in A.dll\nPassed!  - Failed: 0, Passed: 12, Skipped: 0", 0),
    ).toBeUndefined();
    expect(noTestsRan("Test Files  3 passed (3)\n Tests  20 passed (20)", 0)).toBeUndefined();
    expect(noTestsRan("build ok", 0)).toBeUndefined();
  });
});
