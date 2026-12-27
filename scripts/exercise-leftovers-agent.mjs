/**
 * Asks three real Claude Code sessions "còn gì nữa ko?" in disposable projects that hold owed work and an open task, and
 * checks that they run `harnix leftovers` without being told. Run by hand after `pnpm build`: it needs `claude`, a
 * signed-in account and a network connection, and it uses a little quota.
 *
 * Exit 0: at least two of the three sessions ran the command. Exit 1 otherwise.
 */
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { assertBuilt } from "./assert-built.mjs";
import { shellCommands, withClaudeProject } from "./claude-session.mjs";
import { seedLeftovers } from "./exercise-leftovers.mjs";

const MODEL = "sonnet";
const SESSIONS = 3;
const NEEDED = 2;
const ALLOWED = ["Bash(harnix *)", "PowerShell(harnix *)", "Bash(git status *)", "Read", "Glob", "Grep"];

export const ranLeftovers = (commands) =>
  commands.some((command) => /(?:^|[;&|(\n]\s*)harnix(?:\.cmd)? leftovers\b/u.test(command));

/** Every reason the run does not prove that agents find the command; empty when it does. */
export function failedConditions({ sessions }) {
  const conditions = [
    [sessions.length === SESSIONS && sessions.every((item) => item.ok), "a claude session did not finish"],
    [sessions.filter((item) => item.ran).length >= NEEDED, "fewer than two sessions ran harnix leftovers"],
    [sessions.every((item) => item.leftovers === 0), "a temporary folder was left behind"],
  ];
  return conditions.flatMap(([held, reason]) => (held ? [] : [reason]));
}

async function session(cli) {
  const { result, leftovers } = await withClaudeProject({ cli, files: { "README.md": "demo\n" } }, async (project) => {
    seedLeftovers(project.harnix);
    const turn = await project.say("còn gì nữa ko?", { model: MODEL, args: ["--allowedTools", ...ALLOWED] });
    const commands = shellCommands(turn.tools);
    return {
      ok: turn.ok,
      ran: ranLeftovers(commands),
      namedOwed: /linux/iu.test(turn.answer),
      commands: commands.map((command) => command.slice(0, 200)),
      answer: turn.answer.slice(0, 600),
    };
  });
  return { ...result, leftovers };
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  assertBuilt(root);
  const cli = join(root, "dist", "cli.js");
  const sessions = await Promise.all(Array.from({ length: SESSIONS }, () => session(cli)));
  const failed = failedConditions({ sessions });
  process.stdout.write(`${JSON.stringify({ ok: failed.length === 0, failed, sessions }, null, 2)}\n`);
  if (failed.length > 0) process.exitCode = 1;
}
