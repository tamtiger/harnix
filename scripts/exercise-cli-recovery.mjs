import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { assertBuilt } from "./assert-built.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
assertBuilt(root);

const project = mkdtempSync(join(tmpdir(), "harnix-exercise-cli-"));
const run = (command, args) => spawnSync(command, args, { cwd: project, encoding: "utf8" });
const harnix = (...args) => run(process.execPath, [join(root, "dist", "cli.js"), ...args]);
const failures = [];
let total = 0;

function expect(name, result, status, pattern) {
  total += 1;
  const line = result.stdout.trim().split("\n").at(-1) ?? "";
  if (result.status !== status || !pattern.test(line)) failures.push(`${name}: exit ${String(result.status)} ${line}`);
}

try {
  mkdirSync(join(project, "src"));
  writeFileSync(join(project, "src", "a.js"), "x\n");
  writeFileSync(join(project, "package.json"), JSON.stringify({ name: "t", scripts: { test: "node -e 0" } }));
  run("git", ["init", "-q"]);
  if (harnix("init", "--user", "tester").status !== 0) throw new Error("harnix init failed");
  harnix("workflow", "--init", "--title", "Case", "--slug", "case", "--mode", "lite", "--text", "a");

  const setPath = (path) => harnix("workflow", "--set-paths", "--relevant-path", path);
  expect("a trailing slash names the path and the fix", setPath("src/"), 2, /normalized.*--relevant-path.{0,4}src/u);
  expect("traversal stays rejected without a suggestion", setPath("../x"), 2, /^(?!.*normalized).*unsafe/u);
  expect("brackets are accepted", setPath("src/[id].ts"), 0, /"id"/u);
  expect("tool --help prints the catalog", harnix("tool", "--help"), 0, /"tools":\[/u);
  expect("an unknown tool stays a usage error", harnix("tool", "nope"), 2, /Unknown tool nope/u);

  process.stdout.write(
    `exercised ${String(total)} recovery cases with dist/cli.js, ${String(failures.length)} failed\n`,
  );
  for (const failure of failures) process.stderr.write(`${failure}\n`);
  process.exitCode = failures.length === 0 ? 0 : 1;
} finally {
  rmSync(project, { recursive: true, force: true });
}
