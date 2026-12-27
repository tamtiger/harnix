const MAX_ITEMS = 10;
const MAX_SUMMARY = 800;
const FALLBACK_TAIL = 600;
// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;]*[A-Za-z]/gu;
const WINDOWS_PATH = /\b[A-Za-z]:[\\/][^\s"'<>|]*/gu;
// The second slash of a web address is not the start of a path; the third one of a file address is.
const POSIX_PATH = /(?<![\w.:<]|\bhttps?:\/)\/(?:[\w.@-]+\/)+[\w.@-]*/gu;
const FAIL_LINE = /^\s*FAIL\s+(\S+)(.*)$/u;

const LAUNCHER_ERRORS: readonly { pattern: RegExp; reason: string }[] = [
  {
    pattern: /ERR_PNPM_NO_PKG_MANIFEST|npm error (?:code )?ENOENT/iu,
    reason: "no package.json found in the working directory",
  },
  { pattern: /ERR_PNPM_NO_SCRIPT|Missing script/iu, reason: "missing script in package.json" },
  {
    pattern: /is not recognized as an internal or external command|command not found/iu,
    reason: "command not found",
  },
];

/** Output with terminal colors removed and machine paths hidden: safe to hand back to an agent. */
function clean(output: string): string {
  return output.replace(ANSI, "").replace(WINDOWS_PATH, "<path>").replace(POSIX_PATH, "<path>");
}

/** The cleaning the failure summary and the failure log share: no terminal colors, no machine paths. */
export const scrubCheckOutput = clean;

/**
 * The reason a red check is red, in few tokens: each failing vitest test with the first line of its message
 * (at most 10 and 800 characters), otherwise the last 600 characters. Never persisted.
 */
export function summarizeCheckOutput(output: string): string {
  const lines = clean(output).split(/\r?\n/u);
  const failures: string[] = [];
  lines.forEach((line, index) => {
    const match = FAIL_LINE.exec(line);
    if (match === null) return;
    const names = /^\s*>\s+(.+?)\s*$/u.exec(match[2] ?? "")?.[1] ?? match[1] ?? "";
    const message = lines
      .slice(index + 1)
      .find((next) => next.trim() !== "" && !next.trimStart().startsWith("⎯") && !FAIL_LINE.test(next));
    failures.push(message === undefined ? names : `${names}: ${message.trim()}`);
  });
  if (failures.length === 0) return lines.join("\n").slice(-FALLBACK_TAIL);
  const extra = failures.length > MAX_ITEMS ? `\n(+${failures.length - MAX_ITEMS} more)` : "";
  return `${failures.slice(0, MAX_ITEMS).join("\n")}${extra}`.slice(0, MAX_SUMMARY);
}

/** The summary a test runner prints for a red run: it started, whatever else a script or a test wrote to the output. */
const RED_SUMMARIES: readonly RegExp[] = [
  /^\s*FAIL\s/mu, // vitest, jest, go
  /\b(?:RUN\s+v\d|Test Files\s+\d|\bTests\s+\d|\s*[✓×]\s+\S+)/u, // vitest
  /\b[1-9]\d* failed(?:[,;]| in \d)/u, // pytest, cargo, jest
  /^[ \t]*[1-9]\d* fail(?:ed|ing)\b[ \t]*\r?$/mu, // playwright, mocha
  /^FAILED \((?:failures|errors)=/mu, // unittest
  /^[ \t]*Failed![ \t]+- Failed:|^[ \t]*Total tests: [1-9]|\bTest summary: total: [1-9]/mu, // dotnet
  /\b\d+ tests? completed, [1-9]\d* failed/u, // gradle
  /\bTests run: \d+, Failures: \d+/u, // maven
  /^Tests: \d+, Assertions: \d+/mu, // phpunit
  /\b\d+ examples?, \d+ failures?\b/u, // rspec
];

/**
 * A narrow match of launcher errors (pnpm or npm cannot find the project or script, the command does not exist):
 * the check never ran, so the run is not a red test. A report with failing tests is never a launcher error.
 */
export function launcherFailure(output: string, exitCode: number, executable?: string): string | undefined {
  const plain = output.replace(ANSI, "");
  if (exitCode === 0 || RED_SUMMARIES.some((pattern) => pattern.test(plain))) return undefined;
  for (const { pattern, reason } of LAUNCHER_ERRORS) {
    if (pattern.test(plain)) {
      if (reason === "command not found" && (executable?.toLowerCase() === "pytest" || /\bpytest\b/iu.test(plain))) {
        return "command not found (try 'python -m pytest' or ensure Python Scripts is in PATH)";
      }
      return reason;
    }
  }
  return undefined;
}

const NO_TESTS_RAN: readonly RegExp[] = [
  /No test is available/iu,
  /No tests? files? found|No tests found/iu,
  /\[no test files\]/u,
  /^\s*Total tests:\s*0\s*$/imu,
  /\bRan 0 tests\b/u,
  /\bcollected 0 items\b/u,
  /\bNo test matches the given testcase filter\b|\bTest summary: total: 0\b/u, // dotnet
  /^test result: ok\. 0 passed\b/mu, // cargo
  /\bno tests to run\b/u, // go
  /^[ \t]*0 passing\b/mu, // mocha
  /\bno tests executed!/iu, // phpunit
  /^0 examples, 0 failures\b/mu, // rspec
  /\bTests run: 0,/u, // maven
  /^Tests:[ \t]+0 total\b/mu, // jest
];
const TESTS_PASSED: readonly RegExp[] = [
  /\bPassed!|\b[1-9]\d*\s+passing\b|\b[1-9]\d*\s+passed\b|\bRan [1-9]\d* tests?\b|\bOK \([1-9]\d* tests?\b/u,
  /^[ \t]*Total tests: [1-9]|\bTest summary: total: [1-9]/mu, // dotnet
  /^ok[ \t]+\S+[ \t]+(?:\(cached\)|[\d.]+s)(?!.*\[no tests to run\])/mu, // go
  /^Tests: [1-9]\d*, Assertions: \d+/mu, // phpunit
  /\b[1-9]\d* examples?, 0 failures\b/u, // rspec
  /\bTests run: [1-9]/u, // maven
  /^[ \t]*(?:#|ℹ) pass [1-9]|\b[1-9]\d* tests? passed\b/mu, // node:test, ava
];

const GRADLE_TEST_WITHOUT_SOURCE = /^> Task :(?:\S+:)?\w*tests? NO-SOURCE\b/imu;
/** A test task that ran or was up to date, or a build: `gradle build` of a module without tests still compiled it. */
const GRADLE_OTHER_WORK =
  /^> Task :(?:\S+:)?(?:\w*tests?(?:[ \t]+(?:UP-TO-DATE|FROM-CACHE))?[ \t]*\r?$|(?:build|assemble|check)\b)/imu;

function gradleRanNoTest(output: string): boolean {
  return GRADLE_TEST_WITHOUT_SOURCE.test(output) && !GRADLE_OTHER_WORK.test(output);
}

/**
 * Why a run that exited 0 proved nothing: the runner said no test was discovered (a `dotnet test` on a solution without
 * a test project, a filter that matched nothing, a vitest or pytest run that matched no file) and printed no passing
 * test. A multi-project run where one project has none but another passed is a real run, so any pass keeps it valid.
 */
export function noTestsRan(output: string, exitCode: number): string | undefined {
  const plain = output.replace(ANSI, "");
  if (exitCode !== 0 || TESTS_PASSED.some((pattern) => pattern.test(plain))) return undefined;
  return NO_TESTS_RAN.some((pattern) => pattern.test(plain)) || gradleRanNoTest(plain)
    ? "the runner reported no test to run, so exit 0 proves nothing"
    : undefined;
}
