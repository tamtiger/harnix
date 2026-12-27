/**
 * Runs one real Claude Code session in a disposable project: a first turn, `/compact`, then a question about the active
 * task. The shipped `UserPromptSubmit` group is left out of the project settings, so the task id can only reach the model
 * through the shipped `SessionStart` group. Run by hand after `pnpm build`: it needs `claude`, a signed-in account and a
 * network connection, and it uses a little quota. The user settings are not loaded and not changed; the transcript folder
 * Claude Code keeps for the disposable project is removed again.
 *
 * Exit 0: the model named the task without a tool. Exit 1: it did not, or a session could not run.
 */
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { chmod, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { basename, delimiter, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { assertBuilt } from "./assert-built.mjs";
import { createIsolatedUserEnvironment } from "./isolated-user-home.mjs";

const SLUG = "zebra-quartz-4471";
const MODEL = "haiku";
const QUESTION =
  "Do not use any tool. Does the context you were given name an active task? " +
  "Reply with its exact id, or with the single word NONE.";

/** The folder name Claude Code derives from a project path. */
export const transcriptFolder = (project) => project.replace(/[^A-Za-z0-9]/gu, "-");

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

function run(executable, args, options) {
  return spawnSync(executable, args, { encoding: "utf8", timeout: 180_000, killSignal: "SIGKILL", ...options });
}

function findClaude() {
  const names = process.platform === "win32" ? ["claude.exe"] : ["claude"];
  for (const directory of (process.env.PATH ?? "").split(delimiter))
    for (const name of names) if (directory !== "" && existsSync(join(directory, name))) return join(directory, name);
  throw new Error("claude is not on PATH.");
}

/** A `harnix` on PATH that is the CLI built from this tree. */
async function writeShim(directory, cli) {
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, "harnix.cmd"), `@"${process.execPath}" "${cli}" %*\r\n`);
  await writeFile(join(directory, "harnix"), `#!/bin/sh\nexec "${process.execPath}" "${cli}" "$@"\n`);
  await chmod(join(directory, "harnix"), 0o755);
}

/** Initializes the project, gives it one active task and installs the shipped hook groups but the prompt one. */
async function prepare(cli, work, project) {
  const home = join(work, "home");
  const environment = createIsolatedUserEnvironment(home, { pathPrefix: join(work, "bin") });
  await mkdir(home, { recursive: true });
  await writeShim(join(work, "bin"), cli);
  const harnix = (...args) => {
    const result = run(process.execPath, [cli, ...args], { cwd: project, env: environment });
    if (result.status !== 0) throw new Error(`harnix ${args[0]} failed with exit ${result.status}`);
    return result.stdout;
  };
  harnix("init", "--user", "exercise", "--languages", "typescript");
  harnix("workflow", "--init", "--title", "Check the context", "--slug", SLUG, "--command", "node --version");
  harnix("setup", "--claude");
  const { hooks } = JSON.parse(await readFile(join(home, ".claude", "settings.json"), "utf8"));
  delete hooks.UserPromptSubmit;
  await mkdir(join(project, ".claude"), { recursive: true });
  await writeFile(join(project, ".claude", "settings.json"), JSON.stringify({ hooks }));
  return JSON.parse(harnix("workflow", "--preflight")).activeTask.id;
}

/** One `claude -p` turn of the session: its answer and the tools it called. */
function turn(claude, environment, project, session, prompt) {
  const args = ["-p", ...session, "--model", MODEL, "--setting-sources", "project", "--output-format", "stream-json"];
  const result = run(claude, [...args, "--verbose"], { cwd: project, env: environment, input: prompt });
  const events = (result.stdout ?? "").split("\n").flatMap((line) => {
    try {
      return [JSON.parse(line)];
    } catch {
      return [];
    }
  });
  const content = events.filter((event) => event.type === "assistant").flatMap((event) => event.message?.content ?? []);
  return {
    ok: result.status === 0,
    answer: String(events.findLast((event) => event.type === "result")?.result ?? "").slice(0, 300),
    tools: content.filter((item) => item.type === "tool_use").length,
    hooks: events
      .filter((event) => event.type === "system" && event.subtype === "hook_response")
      .map((event) => ({ name: event.hook_name, outcome: event.outcome, output: String(event.output).length })),
  };
}

async function exercise(cli) {
  const claude = findClaude();
  const work = await realpath(await mkdtemp(join(tmpdir(), "harnix-claude-compact-")));
  const project = join(work, "project");
  const transcripts = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "projects");
  const report = { turns: [], answer: "", taskId: "", toolCalls: 0, leftovers: 0 };
  try {
    await mkdir(project);
    report.taskId = await prepare(cli, work, project);
    const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
    const environment = { ...process.env, [pathKey]: `${join(work, "bin")}${delimiter}${process.env[pathKey]}` };
    const id = randomUUID();
    const say = (session, prompt) => turn(claude, environment, project, session, prompt);
    report.turns = [
      say(["--session-id", id], "Reply with the single word hello."),
      say(["--resume", id], "/compact"),
      say(["--resume", id], QUESTION),
    ];
    report.answer = report.turns[2].answer;
    report.toolCalls = report.turns.reduce((sum, item) => sum + item.tools, 0);
  } finally {
    const own = join(transcripts, transcriptFolder(project));
    // Only the folder that carries the random name of this run is ever removed from the real profile.
    const folders = own.includes(transcriptFolder(basename(work))) ? [work, own] : [work];
    const removed = await Promise.allSettled(
      folders.map((path) => rm(path, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 })),
    );
    report.leftovers = removed.filter((item) => item.status === "rejected").length;
  }
  return report;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  assertBuilt(root);
  const report = await exercise(join(root, "dist", "cli.js"));
  const failed = failedConditions(report);
  process.stdout.write(`${JSON.stringify({ ok: failed.length === 0, failed, ...report }, null, 2)}\n`);
  if (failed.length > 0) process.exitCode = 1;
}
