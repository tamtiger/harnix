import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { ensureFreshBuild, tool } from "./exercise-tool.mjs";

const MANY_MODULES = 20;
const PREFLIGHT_BUDGET_MS = 1000;
const COMMIT = /^[0-9a-f]{40}$/u;

function report(module, overrides = {}) {
  return JSON.stringify({
    module,
    sourcePaths: ["src/a.ts", "src/b.ts"],
    responsibilities: ["Holds constants"],
    dependencies: [],
    entryPoints: [{ path: "src/a.ts", symbols: ["a"] }],
    facts: [{ claim: "a is 1", evidence: "src/a.ts:1" }],
    inferences: [],
    unknowns: [],
    confidence: "high",
    ...overrides,
  });
}

/** `value.a.b` without throwing when a link is missing. */
const at = (value, ...path) => path.reduce((current, key) => (current === undefined ? undefined : current[key]), value);

function git(cwd, args) {
  const identity = ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false"];
  return spawnSync("git", [...identity, ...args], { cwd, encoding: "utf8" });
}

function cli(context, args) {
  return spawnSync(process.execPath, [join(context.root, "dist", "cli.js"), ...args], {
    cwd: context.cwd,
    encoding: "utf8",
  });
}

function preflight(context) {
  const started = Date.now();
  const result = cli(context, ["workflow", "--preflight"]);
  const elapsedMs = Date.now() - started;
  try {
    return { output: JSON.parse(result.stdout.trim().split(/\r?\n/u).pop() ?? ""), elapsedMs };
  } catch {
    return { output: undefined, elapsedMs };
  }
}

const HOOK_LINE = "saved module knowledge exists";

/** What the UserPromptSubmit hook prints for a Claude Code event in this project. */
function hookText(context) {
  const event = JSON.stringify({ hook_event_name: "UserPromptSubmit", cwd: context.cwd });
  const result = spawnSync(
    process.execPath,
    [join(context.root, "dist", "cli.js"), "context", "--platform", "claude"],
    {
      cwd: context.cwd,
      encoding: "utf8",
      input: event,
    },
  );
  return result.status === 0 ? result.stdout : undefined;
}

function setup(context) {
  const { cwd, check } = context;
  mkdirSync(join(cwd, "src"));
  writeFileSync(join(cwd, "src", "a.ts"), "export const a = 1;\n");
  writeFileSync(join(cwd, "src", "b.ts"), "export const b = 2;\n");
  check("git init", git(cwd, ["init", "-q"]).status === 0);
  check("harnix init", cli(context, ["init"]).status === 0);
  check("git commit", git(cwd, ["add", "-A"]).status === 0 && git(cwd, ["commit", "-q", "-m", "first"]).status === 0);
  check("preflight has no knowledge field before any save", at(preflight(context).output, "knowledge") === undefined);
  const before = hookText(context);
  check("the hook runs and prints its repo-map tip", before !== undefined && before.includes("harnix repo-map --refs"));
  check("the hook has no knowledge line before any save", before !== undefined && !before.includes(HOOK_LINE));
}

function saveAndStale(context) {
  const { cwd, check, run } = context;
  const saved = run(["save"], report("alpha"));
  check(
    "save records the module and the commit",
    at(saved.output, "module") === "alpha" && COMMIT.test(at(saved.output, "commitSha") ?? ""),
  );
  check("list is fresh after a save", at(run(["list"]).output, "knowledge", 0, "status") === "fresh");
  const withEntry = hookText(context);
  check("the hook adds the knowledge line once an entry exists", withEntry?.split(HOOK_LINE).length === 2);
  check("the hook never prints the module name", withEntry !== undefined && !withEntry.includes("alpha"));
  writeFileSync(join(cwd, "src", "a.ts"), "export const a = 99;\n");
  const stale = at(run(["list"]).output, "knowledge", 0);
  check("a changed source is stale", at(stale, "status") === "stale" && at(stale, "reason") === "changed-files");
  check("preflight names the stale module", at(preflight(context).output, "knowledge", "stale", 0) === "alpha");
  writeFileSync(join(cwd, "src", "a.ts"), "export const a = 1;\r\n");
  check(
    "a restored source is fresh again, CRLF included",
    at(run(["list"]).output, "knowledge", 0, "status") === "fresh",
  );
  rmSync(join(cwd, "src", "b.ts"));
  check("a deleted source is missing-path", at(run(["list"]).output, "knowledge", 0, "reason") === "missing-path");
  writeFileSync(join(cwd, "src", "b.ts"), "export const b = 2;\n");
}

function refusalsAndInvalid(context) {
  const { cwd, check, run } = context;
  const escape = run(["save"], report("evil", { sourcePaths: ["../outside.ts"], facts: [] }));
  check(
    "a path that leaves the project is refused with exit 2",
    escape.status === 2 && /sourcePaths/u.test(escape.stderr),
  );
  writeFileSync(join(cwd, ".harnix", "cache", "knowledge", "broken.json"), "{ not json");
  const items = at(run(["list"]).output, "knowledge") ?? [];
  check(
    "a broken entry is invalid and does not fail the list",
    at(
      items.find((item) => item.module === "broken"),
      "status",
    ) === "invalid",
  );
  check(
    "remove drops the broken entry",
    String(at(run(["remove", "broken"]).output, "removed")).endsWith("broken.json"),
  );
  check("remove refuses a traversing name", run(["remove", "../src/a"]).status === 2);
  run(["remove", "alpha"]);
  const emptied = hookText(context);
  check(
    "the hook drops the knowledge line when the store is empty again",
    emptied !== undefined && !emptied.includes(HOOK_LINE),
  );
  run(["save"], report("alpha"));
}

function manyAndNoGit(context) {
  const { cwd, check, run } = context;
  for (let index = 0; index < MANY_MODULES; index += 1) run(["save"], report(`m${String(index).padStart(2, "0")}`));
  const many = preflight(context);
  const knowledge = at(many.output, "knowledge");
  check(
    "preflight names at most 10 fresh modules and counts all",
    at(knowledge, "fresh", "length") === 10 && at(knowledge, "total") === MANY_MODULES + 1,
  );
  check("preflight stays within its time budget", many.elapsedMs <= PREFLIGHT_BUDGET_MS);
  rmSync(join(cwd, ".git"), { recursive: true, force: true });
  check("list works without Git", at(run(["list"]).output, "counts", "fresh") === MANY_MODULES + 1);
  const noGit = run(["save"], report("nogit"));
  check(
    "save works without Git and records no commit",
    noGit.status === 0 && at(noGit.output, "commitSha") === undefined,
  );
  return many.elapsedMs;
}

export async function main(root = resolve(fileURLToPath(new URL("..", import.meta.url)))) {
  const rebuilt = ensureFreshBuild(root);
  const cwd = mkdtempSync(join(tmpdir(), "harnix-exercise-knowledge-"));
  const failures = [];
  const context = {
    root,
    cwd,
    check: (label, condition) => {
      if (!condition) failures.push(label);
    },
    run: (args, input) => tool(root, cwd, ["knowledge", ...args], spawnSync, input),
  };
  try {
    setup(context);
    saveAndStale(context);
    refusalsAndInvalid(context);
    const preflightMs = manyAndNoGit(context);
    const build = rebuilt ? " (rebuilt first)" : "";
    process.stdout.write(
      `mode: full; exercised harnix tool knowledge with dist/cli.js${build}; preflight with ${String(MANY_MODULES + 1)} entries took ${String(preflightMs)} ms: ${String(failures.length)} failed\n`,
    );
    for (const failure of failures) process.stderr.write(`${failure}\n`);
    return failures.length === 0 ? 0 : 1;
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main();
}
