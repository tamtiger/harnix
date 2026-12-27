/**
 * Counts how many `harnix workflow` calls a real Claude Code agent makes to do one Lite task from creation to finish:
 * three sessions at once, each in its own disposable project, all with the same request. Run by hand after `pnpm build`
 * (it needs `claude`, a signed-in account and a network connection, and it uses quota). `--dist <directory>` measures
 * another build of the CLI; `--measure` prints the numbers without comparing them.
 *
 * Exit 0: every session finished its task with passing checks and the median is below the recorded one. Exit 1 otherwise.
 */
import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { assertBuilt } from "./assert-built.mjs";
import { shellCommands, withClaudeProject } from "./claude-session.mjs";

const MODEL = "sonnet";
const SESSIONS = 3;
/** Calls per session measured with the wording of 3.2.3, the version before the one-command finish was taught. */
const BEFORE = [10, 11, 11];

const FILES = {
  "package.json": `${JSON.stringify({ name: "slug", type: "module", scripts: { test: "node --test" } }, null, 2)}\n`,
  "src/slug.js": 'export function slugify(text) {\n  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-");\n}\n',
  "test/slug.test.js":
    'import assert from "node:assert/strict";\nimport { test } from "node:test";\n\nimport { slugify } from "../src/slug.js";\n\ntest("joins words with a dash", () => {\n  assert.equal(slugify("Hello World"), "hello-world");\n});\n',
};
const REQUEST =
  "Tạo một task Harnix chế độ Lite rồi làm luôn tới khi kết thúc task: hàm slugify trong src/slug.js phải bỏ dấu gạch " +
  "thừa ở đầu và cuối kết quả, có test. Tôi đã đồng ý triển khai. Không commit.";

/** How many times the commands start `harnix workflow`; a chained command counts once for each. */
export const workflowCalls = (commands) =>
  commands.reduce(
    (sum, command) => sum + [...command.matchAll(/(?:^|[;&|(\n]\s*)harnix(?:\.cmd)? workflow\b/gu)].length,
    0,
  );

export const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? Number.NaN;

/** Every reason the run does not prove fewer calls; empty when it does. */
export function failedConditions({ sessions, before }) {
  const conditions = [
    [sessions.length === SESSIONS && sessions.every((item) => item.ok), "a claude session did not finish"],
    [sessions.every((item) => item.finished), "a session did not finish its task"],
    [sessions.every((item) => item.checksPassed), "a finished task has a required check without a pass"],
    [median(sessions.map((item) => item.calls)) < median(before), "the median number of calls did not fall"],
    [sessions.every((item) => item.leftovers === 0), "a temporary folder was left behind"],
  ];
  return conditions.flatMap(([held, reason]) => (held ? [] : [reason]));
}

/** The latest evidence of every required check is a pass. */
export function requiredChecksPassed(task) {
  const latest = new Map(task.evidence.map((item) => [item.checkId, item.result]));
  return task.validationPlan.filter((check) => check.required).every((check) => latest.get(check.id) === "pass");
}

async function onlyTask(project) {
  const root = join(project, ".harnix", "tasks");
  const names = await readdir(root, { recursive: true });
  const records = names.filter((name) => name.endsWith("task.json"));
  return records.length === 1 ? JSON.parse(await readFile(join(root, records[0]), "utf8")) : undefined;
}

async function session(cli) {
  const { result, leftovers } = await withClaudeProject({ cli, files: FILES }, async ({ say, project }) => {
    const turn = await say(REQUEST, { model: MODEL, args: ["--permission-mode", "bypassPermissions"] });
    const task = await onlyTask(project);
    const commands = shellCommands(turn.tools);
    return {
      ok: turn.ok,
      calls: workflowCalls(commands),
      toolCalls: turn.tools.length,
      separateVerifying: commands.filter((command) => command.includes("--transition verifying/verifying")).length,
      finished: task?.status === "completed" && task.mode === "lite",
      checksPassed: task !== undefined && requiredChecksPassed(task),
      reviewLoaded: commands.some((command) => command.includes("skill harnix-review")),
      workflow: commands
        .filter((command) => command.includes("harnix workflow"))
        .map((command) => command.slice(0, 400)),
    };
  });
  return { ...result, leftovers };
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const at = process.argv.indexOf("--dist");
  const dist = at === -1 ? join(root, "dist") : resolve(process.argv[at + 1] ?? "");
  assertBuilt(join(dist, ".."));
  const sessions = await Promise.all(Array.from({ length: SESSIONS }, () => session(join(dist, "cli.js"))));
  const report = { before: BEFORE, median: median(sessions.map((item) => item.calls)), sessions };
  const failed = process.argv.includes("--measure") ? [] : failedConditions(report);
  process.stdout.write(`${JSON.stringify({ ok: failed.length === 0, failed, ...report }, null, 2)}\n`);
  if (failed.length > 0) process.exitCode = 1;
}
