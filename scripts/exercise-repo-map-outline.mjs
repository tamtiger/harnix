import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { assertBuilt } from "./assert-built.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
assertBuilt(root);

const project = mkdtempSync(join(tmpdir(), "harnix-exercise-outline-"));
const run = (command, args) => spawnSync(command, args, { cwd: project, encoding: "utf8" });
const harnix = (...args) => run(process.execPath, [join(root, "dist", "cli.js"), ...args]);
const failures = [];

try {
  mkdirSync(join(project, "src"));
  writeFileSync(join(project, "src", "a.js"), "export function one() {}\n");
  writeFileSync(join(project, "package.json"), JSON.stringify({ name: "t" }));
  run("git", ["init", "-q"]);
  if (harnix("init", "--user", "tester").status !== 0) throw new Error("harnix init failed");

  const cases = [
    ["undeclared symbol names --refs", ["src/a.js", "--symbol", "gone"], /"status":"ready".*repo-map --refs gone/u],
    ["directory target says it needs a file", ["src"], /"status":"skipped".*needs a file/u],
    ["declared symbol has no hint", ["src/a.js", "--symbol", "one"], /^(?!.*"hint").*"name":"one"/u],
  ];
  for (const [name, args, expected] of cases) {
    const result = harnix("repo-map", "--outline", ...args);
    if (result.status !== 0 || !expected.test(result.stdout.trim())) failures.push(`${name}: ${result.stdout.trim()}`);
  }
  process.stdout.write(
    `exercised ${String(cases.length)} outline cases with dist/cli.js, ${String(failures.length)} failed\n`,
  );
  for (const failure of failures) process.stderr.write(`${failure}\n`);
  process.exitCode = failures.length === 0 ? 0 : 1;
} finally {
  rmSync(project, { recursive: true, force: true });
}
