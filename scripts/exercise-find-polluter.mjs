import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { ensureFreshBuild, tool } from "./exercise-tool.mjs";

/** Runs `harnix tool find-polluter` through the built CLI against real node scripts that do or do not create a file. */
export function exercise(root, cwd) {
  const failures = [];
  const node = process.execPath;
  const fail = (label, result) =>
    failures.push(`${label}: got exit ${String(result.status)} ${JSON.stringify(result.output)}`);

  writeFileSync(join(cwd, "a.test.js"), "process.exit(0);\n");
  writeFileSync(join(cwd, "b.test.js"), "require('fs').writeFileSync('polluted.txt', 'x');\n");
  writeFileSync(join(cwd, "c.test.js"), "process.exit(0);\n");

  const run = (check, files) => tool(root, cwd, ["find-polluter", "--check", check, ...files, "--", node]);
  const matches = (result, status, expected) =>
    result.status === status && Object.entries(expected).every(([key, value]) => result.output?.[key] === value);
  const verify = (label, result, status, expected) => {
    if (!matches(result, status, expected)) fail(label, result);
  };

  verify("polluter b must be named and c never run", run("polluted.txt", ["a.test.js", "b.test.js", "c.test.js"]), 1, {
    ok: false,
    polluter: "b.test.js",
    checked: 2,
    total: 3,
  });
  if (!existsSync(join(cwd, "polluted.txt"))) failures.push("the tool must leave the polluted path in place");

  verify("an existing path must stop the run before any file", run("polluted.txt", ["a.test.js"]), 1, {
    reason: "already-exists",
    checked: 0,
  });

  rmSync(join(cwd, "polluted.txt"));
  verify("no polluter must exit 0 after every file", run("polluted.txt", ["a.test.js", "c.test.js"]), 0, {
    ok: true,
    polluter: null,
    checked: 2,
  });

  const outside = run("../escape.txt", ["a.test.js"]);
  if (outside.status !== 2 || typeof outside.output?.error?.hint !== "string")
    fail("a path outside the working directory must be a usage error with a hint", outside);
  return failures;
}

export function main(root = resolve(fileURLToPath(new URL("..", import.meta.url)))) {
  const rebuilt = ensureFreshBuild(root);
  const cwd = mkdtempSync(join(tmpdir(), "harnix-exercise-polluter-"));
  try {
    const failures = exercise(root, cwd);
    process.stdout.write(
      `mode: full; exercised harnix tool find-polluter with dist/cli.js${rebuilt ? " (rebuilt first)" : ""}: ${String(failures.length)} failed\n`,
    );
    for (const failure of failures) process.stderr.write(`${failure}\n`);
    return failures.length === 0 ? 0 : 1;
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
