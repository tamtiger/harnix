/**
 * Shared by the hand-run exercises that drive real Claude Code sessions in a disposable project. The sessions use the
 * signed-in account but load only the project settings; the transcript folder Claude Code keeps for the disposable
 * project is removed again.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { chmod, copyFile, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { basename, delimiter, join } from "node:path";

import { createIsolatedUserEnvironment } from "./isolated-user-home.mjs";

const TURN_TIMEOUT_MS = 600_000;

/** The folder name Claude Code derives from a project path. */
export const transcriptFolder = (project) => project.replace(/[^A-Za-z0-9]/gu, "-");

/** The answer, the tool calls and the hook outcomes of one `--output-format stream-json` run. */
export function readStream(text) {
  const events = text.split("\n").flatMap((line) => {
    try {
      return [JSON.parse(line)];
    } catch {
      return [];
    }
  });
  const content = events.filter((event) => event.type === "assistant").flatMap((event) => event.message?.content ?? []);
  return {
    answer: String(events.findLast((event) => event.type === "result")?.result ?? ""),
    tools: content.filter((item) => item.type === "tool_use").map(({ name, input }) => ({ name, input })),
    hooks: events
      .filter((event) => event.type === "system" && event.subtype === "hook_response")
      .map((event) => ({ name: event.hook_name, outcome: event.outcome, output: String(event.output).length })),
  };
}

/** The shell commands among the tool calls. */
export const shellCommands = (tools) =>
  tools.filter(({ name }) => name === "Bash" || name === "PowerShell").map(({ input }) => String(input?.command ?? ""));

function findClaude() {
  const names = process.platform === "win32" ? ["claude.exe"] : ["claude"];
  for (const directory of (process.env.PATH ?? "").split(delimiter))
    for (const name of names) if (directory !== "" && existsSync(join(directory, name))) return join(directory, name);
  throw new Error("claude is not on PATH.");
}

/** A `harnix` on PATH that is the CLI under test. */
async function writeShim(directory, cli) {
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, "harnix.cmd"), `@"${process.execPath}" "${cli}" %*\r\n`);
  await writeFile(join(directory, "harnix"), `#!/bin/sh\nexec "${process.execPath}" "${cli}" "$@"\n`);
  await chmod(join(directory, "harnix"), 0o755);
}

/** One `claude -p` turn; `args` picks the session and the permissions. */
function runTurn({ project, environment }, prompt, { model, args = [] }) {
  const flags = ["-p", ...args, "--model", model, "--setting-sources", "project", "--output-format", "stream-json"];
  return new Promise((done) => {
    const child = spawn(findClaude(), [...flags, "--verbose"], {
      cwd: project,
      env: environment,
      timeout: TURN_TIMEOUT_MS,
      killSignal: "SIGKILL",
      windowsHide: true,
    });
    let output = "";
    child.stdout.setEncoding("utf8").on("data", (chunk) => (output += chunk));
    child.stderr.resume();
    child.on("error", () => done({ ok: false, ...readStream(output) }));
    child.on("close", (code) => done({ ok: code === 0, ...readStream(output) }));
    child.stdin.on("error", () => undefined).end(prompt);
  });
}

/**
 * A disposable project with Harnix initialized and the shipped Claude Code surface installed as project files: the memory
 * block as `CLAUDE.md` and the hook groups as project settings. `use` gets `harnix` (a command of the CLI under test),
 * `say` (one turn) and the project path; everything is removed afterwards. Resolves to `{ result, leftovers }`.
 */
export async function withClaudeProject({ cli, files = {}, hooks: pickHooks = (hooks) => hooks }, use) {
  const work = await realpath(await mkdtemp(join(tmpdir(), "harnix-claude-exercise-")));
  const [project, home, bin] = ["project", "home", "bin"].map((name) => join(work, name));
  const transcripts = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "projects");
  let result;
  let leftovers = 0;
  try {
    await mkdir(join(project, ".claude"), { recursive: true });
    await mkdir(home);
    await writeShim(bin, cli);
    for (const [path, content] of Object.entries(files)) {
      await mkdir(join(project, path, ".."), { recursive: true });
      await writeFile(join(project, path), content);
    }
    const isolated = createIsolatedUserEnvironment(home, { pathPrefix: bin });
    const harnix = (...args) => {
      const run = spawnSync(process.execPath, [cli, ...args], { cwd: project, env: isolated, encoding: "utf8" });
      if (run.status !== 0) throw new Error(`harnix ${args[0]} failed with exit ${run.status}`);
      return run.stdout;
    };
    harnix("init", "--user", "exercise", "--languages", "typescript");
    harnix("setup", "--claude");
    await copyFile(join(home, ".claude", "CLAUDE.md"), join(project, "CLAUDE.md"));
    const { hooks } = JSON.parse(await readFile(join(home, ".claude", "settings.json"), "utf8"));
    await writeFile(join(project, ".claude", "settings.json"), JSON.stringify({ hooks: pickHooks(hooks) }));
    const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
    const environment = { ...process.env, [pathKey]: `${bin}${delimiter}${process.env[pathKey]}` };
    const say = (prompt, options) => runTurn({ project, environment }, prompt, options);
    result = await use({ harnix, say, project });
  } finally {
    // Only the folder that carries the random name of this run is ever removed from the real profile.
    const own = join(transcripts, transcriptFolder(project));
    const folders = own.includes(transcriptFolder(basename(work))) ? [work, own] : [work];
    const removed = await Promise.allSettled(
      folders.map((path) => rm(path, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 })),
    );
    leftovers = removed.filter((item) => item.status === "rejected").length;
  }
  return { result, leftovers };
}
