import { access, mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { createIsolatedUserEnvironment } from "./isolated-user-home.mjs";
import { healthyReadiness } from "./scan-release-assertions.mjs";

const repository = resolve(fileURLToPath(new URL("..", import.meta.url)));
const artifacts = join(repository, ".artifacts");
const tarball = (await readdir(artifacts)).find((name) => name.endsWith(".tgz"));
if (!tarball) throw new Error("Run pnpm pack:check before smoke:tarball.");
let outlineChecked = false;

for (const platforms of [
  ["--kiro"],
  ["--antigravity"],
  ["--codex"],
  ["--claude"],
  ["--opencode"],
  ["--cursor"],
  ["--kiro", "--antigravity", "--codex", "--claude", "--opencode", "--cursor"],
]) {
  const home = await mkdtemp(join(tmpdir(), "harnix-smoke-home-"));
  const packageManagerHome = await mkdtemp(join(tmpdir(), "harnix-smoke-package-manager-home-"));
  const project = await mkdtemp(join(tmpdir(), "harnix-smoke-project-"));
  try {
    const npmEntrypoint = process.env.npm_execpath;
    if (!npmEntrypoint) throw new Error("smoke:tarball must run through pnpm or npm.");
    const install = run(
      process.execPath,
      [npmEntrypoint, "add", "--ignore-scripts", "--no-lockfile", join(artifacts, tarball)],
      project,
      createIsolatedUserEnvironment(packageManagerHome),
    );
    if (install.status !== 0)
      throw new Error(
        `tarball install failed: ${install.error?.message ?? install.stderr ?? install.stdout ?? "unknown"}`,
      );

    const cli = join(project, "node_modules", "@tamtiger", "harnix", "dist", "cli.js");
    const environment = createIsolatedUserEnvironment(home, {
      pathPrefix: join(project, "node_modules", ".bin"),
    });
    run(process.execPath, [cli, "init", "--user", "smoke", "--languages", "vue"], project, environment);
    if (!outlineChecked) {
      await assertTreeSitterOutline(cli, project, environment);
      outlineChecked = true;
    }
    assertToolCommand(cli, project, environment);
    const setup = run(process.execPath, [cli, "setup", ...platforms], project, environment, [0, 1]);
    assertGlobalSetupResult(setup, platforms, home);
    await assertNoProjectLocalPlatformSurfaces(project);
    await assertExpectedGlobalSurfaces(home, platforms);
    process.stdout.write(`${JSON.stringify({ platforms, ok: true })}\n`);
  } finally {
    await Promise.all([
      rm(home, { force: true, recursive: true }),
      rm(packageManagerHome, { force: true, recursive: true }),
      rm(project, { force: true, recursive: true }),
    ]);
  }
}

function run(executable, args, cwd, env, expectedStatuses = [0]) {
  const result = spawnSync(executable, args, { cwd, encoding: "utf8", env, windowsHide: true });
  if (!expectedStatuses.includes(result.status)) {
    throw new Error(
      `${args.join(" ")} failed: ${result.error?.message ?? result.stderr ?? result.stdout ?? "unknown"}`,
    );
  }
  return result;
}

/** The installed package lists its tools, and every script tool has its packaged .mjs beside the bundle. */
function assertToolCommand(cli, project, environment) {
  const catalog = JSON.parse(run(process.execPath, [cli, "tool"], project, environment).stdout);
  if (catalog.ok !== true || !Array.isArray(catalog.tools))
    throw new Error(`harnix tool did not list its tools: ${JSON.stringify(catalog)}`);
  for (const tool of catalog.tools.filter((entry) => entry.kind === "script")) {
    if (!existsSync(join(dirname(cli), "tools", `${tool.name}.mjs`)))
      throw new Error(`The script of tool ${tool.name} is missing from the package.`);
  }
  const unknown = run(process.execPath, [cli, "tool", "no-such-tool"], project, environment, [2]);
  if (!/Gợi ý|hint/u.test(unknown.stdout)) throw new Error("An unknown tool must answer with a hint.");
}

/** The installed package reads C# with its bundled grammar: an explicit interface method is invisible to the regex fallback. */
async function assertTreeSitterOutline(cli, project, environment) {
  await mkdir(join(project, "src"), { recursive: true });
  await writeFile(
    join(project, "src", "Billing.cs"),
    "public class Billing\n{\n    void IDisposable.Dispose() { }\n}\n",
  );
  const outline = run(
    process.execPath,
    [cli, "repo-map", "--outline", "src/Billing.cs", "--format", "compact"],
    project,
    environment,
  );
  const symbols = JSON.parse(outline.stdout).symbols;
  if (
    !Array.isArray(symbols) ||
    !symbols.some((s) => s.startsWith("Billing ")) ||
    !symbols.some((s) => s.startsWith("Dispose "))
  )
    throw new Error(`repo-map --outline did not read C# through the bundled grammar: ${outline.stdout}`);
}

function assertGlobalSetupResult(processResult, platforms, home) {
  const { status, stderr, stdout: output } = processResult;
  let result;
  try {
    result = JSON.parse(output);
  } catch {
    throw new Error(`setup did not return valid JSON: ${output}`);
  }
  const selected = platforms.map((flag) => flag.slice(2)).sort();
  const actual = Array.isArray(result.platforms) ? result.platforms.map((platform) => platform?.platform).sort() : [];
  if (result.scope !== "user" || JSON.stringify(actual) !== JSON.stringify(selected)) {
    throw new Error(`setup returned an unexpected global result: ${output}`);
  }
  // Each platform is healthy at its own readiness (Codex waits for hook trust); an informational notice on stderr is
  // not a finding. A clean disposable install must therefore exit 0.
  const unhealthy = result.platforms.filter((platform) => platform?.readiness !== healthyReadiness(platform?.platform));
  const expectedStatus = unhealthy.length > 0 ? 1 : 0;
  if (status !== expectedStatus)
    throw new Error(`setup returned exit ${status}; expected ${expectedStatus} for its readiness result: ${output}`);
  if (unhealthy.length > 0 && stderr.trim().length === 0)
    throw new Error("setup omitted stderr guidance for an actionable readiness result.");
  if (output.includes(home) || stderr.includes(home))
    throw new Error("setup exposed the physical disposable home path.");
}

async function assertNoProjectLocalPlatformSurfaces(project) {
  const forbidden = [".agents", ".claude", ".codex", ".cursor", ".gemini", ".kiro", ".opencode", "GEMINI.md"];
  const present = [];
  for (const name of forbidden) {
    try {
      await access(join(project, name));
      present.push(name);
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
  }
  if (present.length > 0) throw new Error(`setup created project-local platform surfaces: ${present.join(", ")}`);
}

async function assertExpectedGlobalSurfaces(home, platforms) {
  const expected = [];
  if (platforms.includes("--kiro")) {
    expected.push(".kiro/harnix/managed.json", ".kiro/hooks/harnix-context.json", ".kiro/steering/harnix.md");
  }
  if (platforms.includes("--antigravity")) {
    for (const pluginRoot of [".gemini/config/plugins/harnix", ".gemini/antigravity-cli/plugins/harnix"]) {
      expected.push(
        `${pluginRoot}/.managed.json`,
        `${pluginRoot}/hooks.json`,
        `${pluginRoot}/plugin.json`,
        `${pluginRoot}/rules/AGENTS.md`,
      );
    }
  }
  if (platforms.includes("--codex")) {
    expected.push(
      ".agents/harnix/managed.json",
      ".agents/skills",
      ".codex/AGENTS.md",
      ".codex/harnix/managed.json",
      ".codex/config.toml",
    );
  }
  if (platforms.includes("--claude")) {
    expected.push(".claude/harnix/managed.json", ".claude/skills", ".claude/CLAUDE.md", ".claude/settings.json");
  }
  if (platforms.includes("--opencode")) {
    expected.push(".config/opencode/harnix/managed.json", ".config/opencode/AGENTS.md", ".config/opencode/skills");
  }
  if (platforms.includes("--cursor")) {
    expected.push(".cursor/harnix/managed.json", ".cursor/skills");
  }
  for (const relativePath of expected) {
    try {
      await access(join(home, ...relativePath.split("/")));
    } catch (error) {
      if (error?.code === "ENOENT") throw new Error(`missing expected global integration surface: ${relativePath}`);
      throw error;
    }
  }
}
