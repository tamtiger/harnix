/**
 * Runs one real Claude Code session in a disposable project: a first turn, `/compact`, then a question about the active
 * task. The shipped `UserPromptSubmit` group is left out of the project settings, so the task id can only reach the model
 * through the shipped `SessionStart` group. Run by hand after `pnpm build`: it needs `claude`, a signed-in account and a
 * network connection, and it uses a little quota.
 *
 * Exit 0: the model named the task without a tool. Exit 1: it did not, or a session could not run.
 */
import { randomUUID } from "node:crypto";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { assertBuilt } from "./assert-built.mjs";
import { withClaudeProject } from "./claude-session.mjs";

const MODEL = "haiku";
const QUESTION =
  "Do not use any tool. Does the context you were given name an active task? " +
  "Reply with its exact id, or with the single word NONE.";

/** Every reason the run does not prove the block came back; empty when it does. */
export function failedConditions({ turns, answer, taskId, toolCalls, leftovers }) {
  const conditions = [
    [turns.length === 3 && turns.every((turn) => turn.ok), "a claude turn did not finish"],
    [taskId !== "" && answer.includes(taskId), "the model did not name the active task after /compact"],
    [toolCalls === 0, "the model used a tool"],
    [leftovers === 0, "a temporary folder was left behind"],
  ];
  return conditions.flatMap(([held, reason]) => (held ? [] : [reason]));
}

const withoutPromptHook = ({ UserPromptSubmit: ignored, ...hooks }) => (void ignored, hooks);

async function exercise(cli) {
  const { result, leftovers } = await withClaudeProject({ cli, hooks: withoutPromptHook }, async ({ harnix, say }) => {
    const task = ["--title", "Check the context", "--slug", "zebra-quartz-4471", "--command", "node --version"];
    harnix("workflow", "--init", ...task);
    const id = randomUUID();
    const turns = [
      await say("Reply with the single word hello.", { model: MODEL, args: ["--session-id", id] }),
      await say("/compact", { model: MODEL, args: ["--resume", id] }),
      await say(QUESTION, { model: MODEL, args: ["--resume", id] }),
    ];
    return { turns, taskId: JSON.parse(harnix("workflow", "--preflight")).activeTask.id };
  });
  const toolCalls = result.turns.reduce((sum, turn) => sum + turn.tools.length, 0);
  const turns = result.turns.map(({ ok, hooks }) => ({ ok, hooks }));
  return { ...result, turns, answer: result.turns[2].answer.slice(0, 300), toolCalls, leftovers };
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  assertBuilt(root);
  const report = await exercise(join(root, "dist", "cli.js"));
  const failed = failedConditions(report);
  process.stdout.write(`${JSON.stringify({ ok: failed.length === 0, failed, ...report }, null, 2)}\n`);
  if (failed.length > 0) process.exitCode = 1;
}
