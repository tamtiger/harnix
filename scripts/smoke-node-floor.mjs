/**
 * Runs the packed package on the lowest Node version `engines` allows. The current Node installs the tarball (the
 * toolchain itself no longer supports that floor); every Harnix command then runs on the old one, with a disposable home
 * and project. Run by hand after `pnpm pack:check`.
 *
 * The old Node is `HARNIX_NODE_FLOOR` (the path of its executable) or the one unpacked below `.harnix/tmp/node-floor/`;
 * this script never downloads anything but the dependencies of the tarball.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { createIsolatedUserEnvironment } from "./isolated-user-home.mjs";

const repository = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PLATFORMS = ["kiro", "antigravity", "codex", "claude", "opencode", "cursor"];
const HOOK_EVENTS = {
  kiro: { hook_event_name: "UserPromptSubmit" },
  antigravity: { invocationNum: 0 },
  codex: { hook_event_name: "UserPromptSubmit" },
  claude: { hook_event_name: "UserPromptSubmit" },
};

/** The commands a user meets first, each with the text its output must hold. */
export function floorSteps(project) {
  const event = (platform) => JSON.stringify({ cwd: project, workspacePaths: [project], ...HOOK_EVENTS[platform] });
  return [
    { name: "init", args: ["init", "--user", "floor", "--languages", "typescript"], expect: '"status"' },
    { name: "setup", args: ["setup", ...PLATFORMS.map((id) => `--${id}`)], expect: '"scope":"user"' },
    {
      name: "workflow --init",
      args: ["workflow", "--init", "--title", "Floor", "--slug", "floor", "--command", "node --version"],
      expect: '"planning"',
    },
    { name: "status", args: ["status"], expect: "floor" },
    { name: "workflow --preflight", args: ["workflow", "--preflight"], expect: '"nextStage"' },
    {
      name: "workflow --transition",
      args: ["workflow", "--transition", "ready/ready", "--brief"],
      expect: '"ready"',
    },
    {
      name: "workflow --transition (start)",
      args: ["workflow", "--transition", "in_progress/implementing", "--brief"],
      expect: '"implementing"',
    },
    { name: "workflow --run-check", args: ["workflow", "--run-check", "check-1"], expect: '"result":"pass"' },
    ...Object.keys(HOOK_EVENTS).map((platform) => ({
      name: `context ${platform}`,
      args: ["context", "--platform", platform],
      input: event(platform),
      expect: "Floor",
    })),
    { name: "repo-map --query", args: ["repo-map", "--query", "Billing"], expect: "Billing.cs" },
    { name: "repo-map --outline", args: ["repo-map", "--outline", "src/Billing.cs"], expect: "Dispose" },
    { name: "doctor", args: ["doctor"], expect: '"schemaVersion"', statuses: [0, 1] },
  ];
}

/** Runs every step, a failed one included, so one run names all the commands that do not work. */
export function runSteps(steps, run) {
  return steps.map((step) => {
    const { status, stdout, stderr } = run(step.args, step.input);
    const ok = (step.statuses ?? [0]).includes(status) && stdout.includes(step.expect);
    return ok
      ? { name: step.name, ok }
      : { name: step.name, ok, exitCode: status, output: `${stderr}${stdout}`.trim().slice(0, 300) };
  });
}

/** Why this Node says nothing about the floor: its major version is not the lowest one `engines` allows. */
export function floorProblem(version, engines) {
  const lowest = /\d+/u.exec(engines)?.[0];
  return version.replace(/^v/u, "").split(".")[0] === lowest
    ? undefined
    : `Node ${version} is not the lowest version of engines "${engines}"`;
}

/** The executable of the floor version, and the version it reports. */
function findFloorNode() {
  const floor = join(repository, ".harnix", "tmp", "node-floor");
  const unpacked = existsSync(floor) ? readdirSync(floor).map((name) => join(floor, name)) : [];
  const candidates = [
    process.env.HARNIX_NODE_FLOOR,
    ...unpacked.flatMap((directory) => [join(directory, "node.exe"), join(directory, "bin", "node")]),
  ];
  const executable = candidates.find((path) => path !== undefined && path !== "" && existsSync(path));
  if (executable === undefined)
    throw new Error("No floor Node found: set HARNIX_NODE_FLOOR or unpack one below .harnix/tmp/node-floor/.");
  return { executable, version: spawnSync(executable, ["--version"], { encoding: "utf8" }).stdout.trim() };
}

async function installTarball(project, cache) {
  const artifacts = join(repository, ".artifacts");
  const tarball = (await readdir(artifacts).catch(() => [])).find((name) => name.endsWith(".tgz"));
  if (tarball === undefined) throw new Error("Run pnpm pack:check before smoke-node-floor.");
  const npm = [
    join(dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js"),
    join(dirname(process.execPath), "..", "lib", "node_modules", "npm", "bin", "npm-cli.js"),
  ].find((path) => existsSync(path));
  if (npm === undefined) throw new Error("npm was not found beside the current Node.");
  await writeFile(join(project, "package.json"), '{"name":"floor","private":true}\n');
  const installed = spawnSync(
    process.execPath,
    [npm, "install", "--ignore-scripts", "--no-package-lock", "--no-audit", "--no-fund", join(artifacts, tarball)],
    { cwd: project, encoding: "utf8", env: createIsolatedUserEnvironment(cache) },
  );
  if (installed.status !== 0) throw new Error(`tarball install failed: ${installed.stderr.slice(0, 400)}`);
  return join(project, "node_modules", "@tamtiger", "harnix");
}

async function main() {
  const node = findFloorNode();
  const directories = await Promise.all(
    ["home", "cache", "project"].map((name) => mkdtemp(join(tmpdir(), `harnix-floor-${name}-`))),
  );
  const [home, cache, project] = directories;
  try {
    const installed = await installTarball(project, cache);
    const { engines, version } = JSON.parse(await readFile(join(installed, "package.json"), "utf8"));
    const problem = floorProblem(node.version, engines.node);
    if (problem !== undefined) throw new Error(problem);
    await mkdir(join(project, "src"));
    await writeFile(
      join(project, "src", "Billing.cs"),
      "public class Billing\n{\n    void IDisposable.Dispose() { }\n}\n",
    );
    const env = createIsolatedUserEnvironment(home, { pathPrefix: dirname(node.executable) });
    const steps = runSteps(floorSteps(project), (args, input) =>
      spawnSync(node.executable, [join(installed, "dist", "cli.js"), ...args], {
        cwd: project,
        encoding: "utf8",
        env,
        input: input ?? "",
        timeout: 120_000,
      }),
    );
    const failed = steps.filter((step) => !step.ok).map((step) => step.name);
    const report = {
      ok: failed.length === 0,
      node: node.version,
      engines: engines.node,
      package: version,
      failed,
      steps,
    };
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    if (failed.length > 0) process.exitCode = 1;
  } finally {
    await Promise.all(directories.map((path) => rm(path, { recursive: true, force: true, maxRetries: 5 })));
  }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
