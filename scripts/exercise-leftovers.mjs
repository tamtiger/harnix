/**
 * Runs `harnix leftovers` of the built CLI through a whole round in a disposable Git repository: a finished task that
 * owes work, a dirty file, a stash and an unpushed commit, then `--done`, `--reopen`, the archive and a folder without Git.
 * Needs `pnpm build` and `git`. Exit 0 when every step holds; otherwise 1 with the steps that did not.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { assertBuilt } from "./assert-built.mjs";

/**
 * One finished Lite task that owes work, holds a tripwire and leaves an old undone wording, plus one unfinished task.
 * `harnix` runs one command of the CLI under test and returns its stdout.
 */
export function seedLeftovers(harnix) {
  const init = (title, slug) =>
    harnix(
      ...["workflow", "--init", "--mode", "lite", "--title", title, "--slug", slug, "--text", `${title} works`],
      ...["--command", "node --version", "--input", "README.md", "--brief"],
    );
  init("Export the report", "export-report");
  const risks = [
    ["r-owed", "Còn nợ: chạy thử bản xuất trên máy Linux"],
    ["r-old", "Bộ lọc ngày chưa kiểm với năm nhuận"],
    ["r-trip", "Tripwire: chạy lại nếu file xuất chưa kiểm được"],
  ];
  for (const [id, text] of risks) harnix("workflow", "--add-risk", id, "--text", text, "--severity", "low", "--brief");
  harnix("workflow", "--transition", "ready/ready", "--brief");
  harnix("workflow", "--transition", "in_progress/implementing", "--brief");
  const finish = ["--criterion", "ac-1", "--met", "--transition", "verifying/finishing", "--finish", "--brief"];
  harnix("workflow", "--run-checks", ...finish);
  init("Add a login page", "login-page");
}

/** The absolute path of the one task record whose folder name ends with `slug`. */
function recordOf(project, slug) {
  const root = join(project, ".harnix", "tasks");
  const name = readdirSync(root, { recursive: true }).find(
    (path) => /[\\/]task\.json$/u.test(path) && path.includes(slug),
  );
  return join(root, name);
}

function runner(command, prefix, cwd, environment) {
  return (...args) => {
    const run = spawnSync(command, [...prefix, ...args], {
      cwd,
      env: environment,
      encoding: "utf8",
      windowsHide: true,
    });
    if (run.status !== 0) throw new Error(`${args.slice(0, 2).join(" ")} failed: ${String(run.stderr).split("\n")[0]}`);
    return run.stdout;
  };
}

function exercise(cli) {
  const work = realpathSync(mkdtempSync(join(tmpdir(), "harnix-exercise-leftovers-")));
  const environment = { ...process.env, GIT_CONFIG_GLOBAL: join(work, "gitconfig"), GIT_CONFIG_NOSYSTEM: "1" };
  const steps = [];
  const step = (name, held) => steps.push({ name, held });
  try {
    writeFileSync(join(work, "gitconfig"), "[user]\n\tname = t\n\temail = t@example.invalid\n");
    const project = join(work, "project");
    mkdirSync(project);
    writeFileSync(join(project, "README.md"), "demo\n");
    const harnix = runner(process.execPath, [cli], project, environment);
    const git = runner("git", [], project, environment);
    const leftovers = (...args) => JSON.parse(harnix("leftovers", ...args));

    harnix("init", "--user", "exercise");
    seedLeftovers(harnix);
    const bare = leftovers();
    step(
      "says unknown without Git",
      Object.values(bare.git).every((value) => value === "unknown"),
    );
    step("lists the open task", bare.openTasks.total === 1 && bare.openTasks.items[0].id.endsWith("login-page"));
    const ref = bare.owed.items[0]?.ref ?? "";
    step("lists the owed risk", bare.owed.total === 1 && ref.endsWith("export-report/r-owed"));
    step("keeps the old wording apart", bare.maybeOwed.total === 1 && bare.summary.otherRisks === 1);

    git("init", "--quiet", "--initial-branch", "main");
    git("add", "-A");
    git("commit", "--quiet", "-m", "one");
    step("says unknown without an upstream", leftovers().git.unpushedCommits === "unknown");
    git("init", "--quiet", "--bare", join(work, "remote.git"));
    git("remote", "add", "origin", join(work, "remote.git"));
    git("push", "--quiet", "--set-upstream", "origin", "main");
    git("commit", "--quiet", "--allow-empty", "-m", "two");
    writeFileSync(join(project, "README.md"), "demo 2\n");
    git("stash", "--quiet");
    mkdirSync(join(project, "notes"));
    for (const name of ["a.txt", "b.txt"]) writeFileSync(join(project, "notes", name), name);
    const state = leftovers().git;
    step("counts Git work", JSON.stringify(Object.values(state)) === "[2,1,1]");

    const record = recordOf(project, "export-report");
    const before = readFileSync(record);
    harnix("leftovers", "--done", ref, "--note", "đã chạy trên Linux");
    step("hides a done item", leftovers().owed.total === 0 && leftovers("--include-done").owed.total === 1);
    harnix("leftovers", "--reopen", ref);
    step("lists it again after reopen", leftovers().owed.total === 1);
    step("leaves the task record alone", readFileSync(record).equals(before));
    harnix("archive", "--task", ref.split("/")[0], "--apply");
    step("still lists an archived task", leftovers().owed.items[0]?.ref === ref);
    for (const query of ["còn gì nữa không", "what is left to do"])
      step(
        `suggests itself for "${query}"`,
        JSON.parse(harnix("skill", "--suggest", query)).tools?.[0]?.name === "leftovers",
      );
  } finally {
    rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
  return steps;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  assertBuilt(root);
  const steps = exercise(join(root, "dist", "cli.js"));
  const failed = steps.filter((item) => !item.held).map((item) => item.name);
  process.stdout.write(`${JSON.stringify({ ok: failed.length === 0, failed, steps: steps.length }, null, 2)}\n`);
  if (failed.length > 0) process.exitCode = 1;
}
