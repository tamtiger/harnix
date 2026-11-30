import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { assertBuilt } from "./assert-built.mjs";

/** The separators an id list must accept: the plus sign of the `--with-check` spec, a comma and a space. */
export const SEPARATORS = ["ac-1+ac-2", "ac-1,ac-2", "ac-1 ac-2"];

function runCli(root, cwd, args) {
  const result = spawnSync(process.execPath, [join(root, "dist", "cli.js"), ...args], { cwd, encoding: "utf8" });
  const line = String(result.stdout ?? "")
    .split("\n")
    .reverse()
    .find((entry) => entry.startsWith("{"));
  return {
    status: result.status,
    json: line === undefined ? undefined : JSON.parse(line),
    stderr: String(result.stderr ?? "").split("\n")[0],
  };
}

/** Returns a failure message when the separator is not read as the ids ac-1 and ac-2, otherwise `undefined`. */
export function evaluate(separator, result, checkId) {
  if (result.status !== 0) return `${separator}: exit ${String(result.status)} ${result.stderr}`;
  const check = (result.json?.validationPlan ?? []).find((entry) => entry.id === checkId);
  const ids = JSON.stringify(check?.criterionIds);
  return ids === JSON.stringify(["ac-1", "ac-2"]) ? undefined : `${separator}: criterionIds were ${ids}`;
}

export function main(root = resolve(fileURLToPath(new URL("..", import.meta.url)))) {
  assertBuilt(root);
  const project = mkdtempSync(join(tmpdir(), "harnix-exercise-id-list-"));
  try {
    writeFileSync(join(project, "package.json"), JSON.stringify({ name: "t", scripts: { test: "node -e 0" } }));
    const init = runCli(root, project, ["init", "--user", "tester"]);
    if (init.status !== 0) throw new Error(`harnix init failed: ${init.stderr}`);
    const created = runCli(root, project, [
      ...["workflow", "--init", "--title", "Check id lists", "--slug", "check-id-lists", "--mode", "lite"],
      ...["--text", "Tiêu chí thứ nhất", "--text", "Tiêu chí thứ hai"],
    ]);
    if (created.status !== 0) throw new Error(`workflow --init failed: ${created.stderr}`);
    const failures = SEPARATORS.flatMap((separator, at) => {
      const checkId = `chk-list-${String(at)}`;
      const result = runCli(root, project, [
        ...["workflow", "--set-check", checkId, "--criteria", separator, "--input", "src/**"],
        ...["--description", "Kiểm tra dấu phân tách", "--scope", "focused", "--command", "node -e 0", "--full"],
      ]);
      return evaluate(separator, result, checkId) ?? [];
    });
    process.stdout.write(
      `exercised ${String(SEPARATORS.length)} id-list separators with dist/cli.js in a temporary project, ${String(failures.length)} failed\n`,
    );
    for (const failure of failures) process.stderr.write(`${failure}\n`);
    return failures.length === 0 ? 0 : 1;
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
