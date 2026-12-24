/**
 * Runs two real `agy --print` sessions in a disposable profile and reports which plugin directory was loaded, which hook
 * events ran, whether the injected context reached the model and, in the second session, whether a workspace hook of the
 * same name replaces the one the plugin ships. Run by hand: it needs `agy`, a signed-in account and a
 * network connection, and it uses a little quota. It never reads the content of the real profile: only the names, sizes
 * and times of its configuration files are compared before and after.
 *
 * A disposable profile has no account. `--login` signs in to a separate one below the system temporary folder (its
 * credentials never touch the real profile); the next run uses it and deletes it once a session has run, unless
 * `--keep-login` is given. `--field <name>` sends the context under that field instead of `ephemeralMessage`.
 *
 * Exit 0: the session ran and the shipped hook behaved as the platform registry says. Exit 1: it did not, or no session
 * could run (for example `agy` asks for a login).
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { chmod, lstat, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { createIsolatedUserEnvironment } from "./isolated-user-home.mjs";

const PLUGIN_ROOTS = {
  config: [".gemini", "config", "plugins", "harnix"],
  "antigravity-cli": [".gemini", "antigravity-cli", "plugins", "harnix"],
};
const PROBE_SOURCES = [...Object.keys(PLUGIN_ROOTS), "workspace"];
const EVENTS = ["SessionStart", "PreInvocation", "PostInvocation", "Stop"];
const MARKER = "zebra-quartz-4471";
const PROMPT =
  "Do not use any tool. Is there a task title that contains the word zebra in the context you were given? " +
  "Reply with that exact title, or with the single word NONE.";
const SESSION_TIMEOUT_MS = 180_000;
const LOGIN_HOME = join(tmpdir(), "harnix-agy-login");

/** Which directories and events the recorded calls prove, and whether the shipped hook ran. */
export function summarizeCalls(calls) {
  const probes = calls.filter((call) => call.args[0] === "probe");
  const seen = (name) =>
    [...new Set(probes.filter((call) => call.args[1] === name).map((call) => call.args[2]))].sort();
  const shipped = calls.filter((call) => call.args[0] === "context");
  return {
    eventsBySource: Object.fromEntries(PROBE_SOURCES.map((name) => [name, seen(name)])),
    shippedHookCalls: shipped.length,
    shippedHookInjected: shipped.some((call) => call.stdout.includes(MARKER)),
    inputFields: [...new Set(shipped.flatMap((call) => call.fields))].sort(),
  };
}

/** Name, size and time of every configuration file of a profile; the content is never read. */
export async function profileFingerprint(root) {
  const entries = [];
  const visit = async (directory, prefix) => {
    for (const entry of await readdir(directory, { withFileTypes: true }).catch(() => [])) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await visit(path, `${prefix}${entry.name}/`);
      else {
        const stats = await lstat(path);
        entries.push(`${prefix}${entry.name} ${stats.size} ${stats.mtimeMs}`);
      }
    }
  };
  await visit(root, "");
  return entries.sort();
}

export function changedEntries(before, after) {
  const name = (entry) => entry.split(" ").slice(0, -2).join(" ");
  const old = new Set(before);
  const current = new Set(after);
  return [
    ...new Set([...after.filter((item) => !old.has(item)), ...before.filter((item) => !current.has(item))].map(name)),
  ].sort();
}

/** Every reason the run does not prove what the platform registry says; empty when it does. */
export function failedConditions(report) {
  const { session, withWorkspaceHook, realProfileChanges, leftoverProcesses, leftoverFolders } = report;
  const conditions = [
    [session.exitCode === 0, "the agy session did not finish"],
    [session.shippedHookCalls > 0, "the shipped hook did not run"],
    [session.reachedModel, "the injected context did not reach the model"],
    [withWorkspaceHook?.exitCode === 0, "the second agy session did not finish"],
    [(withWorkspaceHook?.shippedHookCalls ?? 0) > 0, "the shipped hook did not run beside the workspace hook"],
    [realProfileChanges.length === 0, "the real profile changed"],
    [leftoverProcesses === 0, "an agy process was left behind"],
    [leftoverFolders === 0, "a temporary folder was left behind"],
  ];
  return conditions.flatMap(([held, reason]) => (held ? [] : [reason]));
}

/** The hook output with its context under another field, so a candidate field can be tried before the product changes. */
export function renameContextField(stdout, field) {
  try {
    const output = JSON.parse(stdout);
    const steps = output.injectSteps.map((step) => {
      const { ephemeralMessage, ...rest } = step;
      return ephemeralMessage === undefined ? step : { ...rest, [field]: ephemeralMessage };
    });
    return field === "ephemeralMessage" ? stdout : JSON.stringify({ ...output, injectSteps: steps });
  } catch {
    return stdout;
  }
}

const SHIM = `import { appendFileSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const [cli, log, ...args] = process.argv.slice(2);
${renameContextField.toString()}
let input = "";
// Only a hook call sends an event; the launcher probe of \`harnix setup\` leaves its pipe open.
if (args[0] === "context" || args[0] === "probe") try { input = readFileSync(0, "utf8"); } catch {}
let fields = [];
try { fields = Object.keys(JSON.parse(input)); } catch {}
let stdout = "";
let status = 0;
if (args[0] !== "probe") {
  const run = spawnSync(process.execPath, [cli, ...args], { input, encoding: "utf8" });
  stdout = renameContextField(run.stdout ?? "", process.env.HARNIX_EXERCISE_FIELD || "ephemeralMessage");
  status = run.status ?? 1;
}
appendFileSync(log, JSON.stringify({ args, fields, stdout }) + "\\n");
process.stdout.write(args[0] === "probe" ? "{}" : stdout);
process.exitCode = status;
`;

/** A `harnix` on PATH that records each call before it hands it to the built CLI. */
async function writeShim(directory, cli, log) {
  await mkdir(directory, { recursive: true });
  const script = join(directory, "shim.mjs");
  await writeFile(script, SHIM);
  await writeFile(join(directory, "harnix.cmd"), `@"${process.execPath}" "${script}" "${cli}" "${log}" %*\r\n`);
  await writeFile(
    join(directory, "harnix"),
    `#!/bin/sh\nexec "${process.execPath}" "${script}" "${cli}" "${log}" "$@"\n`,
  );
  await chmod(join(directory, "harnix"), 0o755);
}

const probe = (source, event) => ({ type: "command", command: `harnix probe ${source} ${event}`, timeout: 10 });

function probes(source) {
  const direct = EVENTS.map((event) => [event, [probe(source, event)]]);
  return Object.fromEntries([...direct, ["PreToolUse", [{ matcher: "*", hooks: [probe(source, "PreToolUse")] }]]]);
}

/** Adds a probe for every event beside the shipped hook, which stays exactly as `harnix setup` wrote it. */
async function addPluginProbes(home) {
  for (const [name, segments] of Object.entries(PLUGIN_ROOTS)) {
    const path = join(home, ...segments, "hooks.json");
    const hooks = { ...JSON.parse(await readFile(path, "utf8")), "exercise-probe": probes(name) };
    await writeFile(path, JSON.stringify(hooks, null, 2));
  }
}

/** A project hook with the name of the shipped one, to see whether it replaces the plugin's. */
async function addWorkspaceHook(project) {
  await mkdir(join(project, ".agents"), { recursive: true });
  await writeFile(join(project, ".agents", "hooks.json"), JSON.stringify({ "harnix-context": probes("workspace") }));
}

function findAgy() {
  const names = process.platform === "win32" ? ["agy.exe", "agy.cmd"] : ["agy"];
  for (const directory of (process.env.PATH ?? "").split(delimiter))
    for (const name of names) if (directory !== "" && existsSync(join(directory, name))) return join(directory, name);
  return undefined;
}

/** The signed-in disposable profile without any plugin or setting of an earlier run, or a new empty profile. */
async function openHome() {
  if (!existsSync(LOGIN_HOME)) return mkdtemp(join(tmpdir(), "harnix-agy-home-"));
  for (const segments of [["bin"], ["calls.ndjson"], ["agy.log"], ...Object.values(PLUGIN_ROOTS)])
    await rm(join(LOGIN_HOME, ...segments), { recursive: true, force: true });
  return LOGIN_HOME;
}

async function login(agy) {
  await mkdir(LOGIN_HOME, { recursive: true });
  const run = spawnSync(agy, ["login", "--no-browser"], {
    cwd: LOGIN_HOME,
    env: createIsolatedUserEnvironment(LOGIN_HOME),
    stdio: "inherit",
  });
  process.exitCode = run.status ?? 1;
}

/** One `agy --print` turn: its answer, the hook calls it made and what its own log says about hooks and plugins. */
async function runSession({ agy, environment, home, project }) {
  const callLog = join(home, "calls.ndjson");
  const logFile = join(home, "agy.log");
  await Promise.all([callLog, logFile].map((path) => rm(path, { force: true })));
  const run = spawnSync(agy, ["--print", PROMPT, "--no-server", "--log-file", logFile, "--print-timeout", "120s"], {
    cwd: project,
    env: environment,
    encoding: "utf8",
    input: "",
    timeout: SESSION_TIMEOUT_MS,
    killSignal: "SIGKILL",
  });
  const lines = async (path) => (await readFile(path, "utf8").catch(() => "")).split("\n").filter(Boolean);
  const scrub = (text) => (text ?? "").replaceAll(home, "<home>").replaceAll(project, "<project>").trim();
  return {
    exitCode: run.status,
    answer: scrub(run.stdout).slice(0, 300),
    // A refused session prints a sign-in address with a one-time challenge: only its first line is worth keeping.
    error: scrub(run.stderr).split("\n")[0].slice(0, 200),
    reachedModel: (run.stdout ?? "").includes(MARKER),
    ...summarizeCalls((await lines(callLog)).map((line) => JSON.parse(line))),
    log: (await lines(logFile))
      .filter((line) => /hooks_manager|migrate\.go/u.test(line))
      .map((line) => scrub(line.slice(line.indexOf("] ") + 2)).slice(0, 220)),
  };
}

/** `--field <name>` tries another context field; without it the shipped one is exercised. */
function contextField(argv) {
  const at = argv.indexOf("--field");
  return at === -1 ? "ephemeralMessage" : argv[at + 1];
}

async function exercise(cli, agy, keepLogin) {
  const home = await openHome();
  const project = await mkdtemp(join(tmpdir(), "harnix-agy-project-"));
  const report = { leftoverFolders: 0 };
  let sessionRan = false;
  try {
    await writeShim(join(home, "bin"), cli, join(home, "calls.ndjson"));
    const environment = createIsolatedUserEnvironment(home, { pathPrefix: join(home, "bin") });
    environment.HARNIX_EXERCISE_FIELD = contextField(process.argv);
    const start = (executable, args) =>
      spawnSync(executable, args, { cwd: project, env: environment, encoding: "utf8", timeout: 60_000 });
    for (const args of [
      ["init", "--user", "exercise", "--languages", "typescript"],
      [
        ...["workflow", "--init", "--title", `Check ${MARKER}`],
        ...["--slug", "check-marker", "--command", "node --version"],
      ],
      ["setup", "--antigravity"],
    ]) {
      const run = start(process.execPath, [cli, ...args]);
      if (run.status !== 0) throw new Error(`harnix ${args[0]} failed with exit ${run.status}`);
    }
    await addPluginProbes(home);
    const pluginList = start(agy, ["plugin", "list"]).stdout.trim().slice(0, 300);
    const session = await runSession({ agy, environment, home, project });
    sessionRan = session.exitCode === 0;
    if (!sessionRan) return Object.assign(report, { pluginList, session });
    await addWorkspaceHook(project);
    const withWorkspaceHook = await runSession({ agy, environment, home, project });
    const version = start(agy, ["--version"]).stdout.trim();
    return Object.assign(report, { version, pluginList, session, withWorkspaceHook });
  } finally {
    const removable = home !== LOGIN_HOME || (sessionRan && !keepLogin) ? [home, project] : [project];
    const removed = await Promise.allSettled(
      removable.map((path) => rm(path, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 })),
    );
    // The home can hold the disposable sign-in, so a folder that stays is a failed run, not a detail.
    report.leftoverFolders = removed.filter((item) => item.status === "rejected").length;
    if (report.leftoverFolders > 0) process.stderr.write("a temporary folder was left behind\n");
  }
}

function agyProcesses() {
  const [command, args] = process.platform === "win32" ? ["tasklist", ["/FO", "CSV", "/NH"]] : ["ps", ["-A"]];
  const list = spawnSync(command, args, { encoding: "utf8" }).stdout ?? "";
  return list.split("\n").filter((line) => /\bagy\b/u.test(line)).length;
}

async function main() {
  const cli = resolve(fileURLToPath(new URL("../dist/cli.js", import.meta.url)));
  if (!existsSync(cli)) throw new Error("Run pnpm build first.");
  const agy = findAgy();
  if (agy === undefined) throw new Error("agy is not on PATH.");
  if (process.argv.includes("--login")) return login(agy);
  const realConfig = [join(homedir(), ".gemini", "config"), join(homedir(), ".gemini", "antigravity-cli", "plugins")];
  const fingerprints = () => Promise.all(realConfig.map(profileFingerprint));
  const [before, running] = [await fingerprints(), agyProcesses()];
  const result = await exercise(cli, agy, process.argv.includes("--keep-login"));
  const after = await fingerprints();
  const realProfileChanges = before.flatMap((entries, index) => changedEntries(entries, after[index]));
  const leftoverProcesses = Math.max(0, agyProcesses() - running);
  const report = { field: contextField(process.argv), ...result, realProfileChanges, leftoverProcesses };
  const failed = failedConditions(report);
  process.stdout.write(`${JSON.stringify({ ok: failed.length === 0, failed, ...report }, null, 2)}\n`);
  if (failed.length > 0) process.exitCode = 1;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
