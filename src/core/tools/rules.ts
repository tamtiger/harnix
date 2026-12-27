import { lstatSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { globby } from "globby";

import { checkRules, type RulesReport } from "src/core/rules/check.js";
import {
  PROJECT_RULES_COMMAND,
  PROJECT_RULES_PATH,
  ProjectRulesError,
  readProjectRules,
  type ProjectRule,
} from "src/core/rules/schema.js";
import { resolveInsideCwd } from "src/core/tools/safety.js";
import { inspectTextFile } from "src/core/tools/text-files.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";
import { safeGitArgs } from "src/utils/git.js";
import { requireInitializedProject } from "src/utils/project-discovery.js";
import { MAX_WHOLE_OUTPUT } from "src/utils/tool-process.js";

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_LISTED = 50;
const SAMPLE = `schemaVersion: 1
rules:
  - id: core-no-commands
    reason: The core must not depend on the commands
    files: ["src/core/**"]
    forbidImport: ["src/commands/**"]`;

async function loadRules(root: string): Promise<ProjectRule[]> {
  let rules: ProjectRule[] | undefined;
  try {
    rules = await readProjectRules(root);
  } catch (error: unknown) {
    if (!(error instanceof ProjectRulesError)) throw error;
    throw new ToolUsageError(`${PROJECT_RULES_PATH} ${error.message}`, "harnix tool rules --help shows the format");
  }
  if (rules === undefined)
    throw new ToolUsageError(
      `This project has no ${PROJECT_RULES_PATH}; Harnix does not create it.`,
      `ask the user first, then write for example:\n${SAMPLE}`,
    );
  return rules;
}

const NOT_PROJECT_CODE = /(?:^|\/)node_modules\/|^\.harnix\//u;

/** What Git tracks plus the new files it does not ignore; `undefined` outside a repository. */
async function listGitFiles(context: ToolContext, root: string): Promise<string[] | undefined> {
  const listed = await context
    .runProcess("git", safeGitArgs(["ls-files", "--cached", "--others", "--exclude-standard", "-z"]), {
      cwd: root,
      whole: true,
    })
    .catch(() => undefined);
  if (listed === undefined || listed.exitCode !== 0) return undefined;
  if (listed.output.length >= MAX_WHOLE_OUTPUT)
    throw new ToolUsageError("This repository lists more files than one run can read.", "run it in a smaller project");
  // A deleted file is still tracked, and a submodule is listed as a folder.
  return [...new Set(listed.output.split("\0"))].filter(
    (path) => path !== "" && lstatSync(join(root, path), { throwIfNoEntry: false })?.isFile() === true,
  );
}

/** Every file a rule can cover: what Git ignores and installed packages are not the project's own code. */
async function listFiles(context: ToolContext, root: string): Promise<string[]> {
  const files =
    (await listGitFiles(context, root)) ??
    (await globby("**/*", {
      cwd: root,
      dot: true,
      followSymbolicLinks: false,
      gitignore: true,
      ignore: ["**/node_modules/**", "**/.git/**"],
      onlyFiles: true,
    }));
  return files.filter((path) => !NOT_PROJECT_CODE.test(path));
}

/** Files changed since HEAD, new ones included; paths are relative to `root`. */
async function changedFiles(context: ToolContext, root: string): Promise<string[]> {
  const run = async (args: readonly string[]): Promise<string[]> => {
    const result = await context.runProcess("git", safeGitArgs(args), { cwd: root, whole: true });
    if (result.exitCode !== 0 || result.output.length >= MAX_WHOLE_OUTPUT)
      throw new ToolUsageError("Git could not list the changed files.", `${PROJECT_RULES_COMMAND} checks every file`);
    return result.output.split("\0").filter((path) => path !== "");
  };
  const [changed, added] = await Promise.all([
    run(["diff", "--no-ext-diff", "--relative", "--name-only", "--diff-filter=d", "-z", "HEAD", "--"]),
    run(["ls-files", "--others", "--exclude-standard", "-z"]),
  ]);
  return [...changed, ...added];
}

/** The files the caller named, or those below a folder it named. */
function selectPaths(context: ToolContext, root: string, files: readonly string[]): string[] {
  return context.parsed.positionals.flatMap((input) => {
    const absolute = resolveInsideCwd(context.cwd, input);
    if (statSync(absolute, { throwIfNoEntry: false }) === undefined)
      throw new ToolUsageError(`File not found: ${input}.`, "pass a file or a folder below the working directory");
    const path = relative(root, absolute).replaceAll("\\", "/");
    const below = files.filter((file) => path === "" || file === path || file.startsWith(`${path}/`));
    if (below.length > 0) return below;
    throw new ToolUsageError(
      `Nothing to check in ${input}.`,
      "it is empty, or Git ignores it, and ignored files are not checked",
    );
  });
}

async function selection(context: ToolContext, root: string, files: readonly string[]): Promise<string[] | undefined> {
  const named = context.parsed.positionals.length === 0 ? undefined : selectPaths(context, root, files);
  if (context.parsed.options["--changed"] !== true) return named;
  const changed = new Set(await changedFiles(context, root));
  return (named ?? files).filter((file) => changed.has(file));
}

function nextStep(report: RulesReport): string | undefined {
  if (report.violationCount > 0) return "Change the code, not the rule: only the user decides to change a rule.";
  if (report.unmatchedRules.length > 0) return "These rules cover no file: correct their files, or ask the user.";
  if (report.unsupported.length > 0)
    return "forbidImport reads JavaScript, TypeScript, C#, Python and PHP: list the others in except, or use forbidText.";
  if (report.unread.length > 0 || report.overLimit) return "Part of the project was not checked, so it is not clean.";
  return undefined;
}

async function run(context: ToolContext): Promise<ToolOutput> {
  let root: string;
  try {
    root = await requireInitializedProject(context.cwd);
  } catch {
    throw new ToolUsageError(`rules reads ${PROJECT_RULES_PATH}, so it needs an initialized project.`, "harnix init");
  }
  const rules = await loadRules(root);
  const files = await listFiles(context, root);
  const only = await selection(context, root, files);
  const report = checkRules({
    rules,
    files,
    ...(only === undefined ? {} : { only }),
    read: (path) => {
      const file = inspectTextFile(root, path, MAX_FILE_BYTES);
      if (typeof file !== "string") return { text: file.text };
      return file === "binary" ? file : { unread: file };
    },
  });
  const next = nextStep(report);
  return {
    ok: next === undefined,
    exitCode: next === undefined ? 0 : 1,
    rules: rules.length,
    ...report,
    unreadCount: report.unread.length,
    unread: report.unread.slice(0, MAX_LISTED),
    ...(next === undefined ? {} : { next }),
  };
}

/** Checks the rules the user wrote in `.harnix/spec/rules.yaml`: which files must not import or contain what. */
export const RULES_TOOL: ToolDefinition = {
  name: "rules",
  kind: "builtin",
  summary:
    "Checks the project's own rules in .harnix/spec/rules.yaml (which files must not import or contain what) and lists each violation with file, line and reason; writes nothing.",
  requires: [],
  exitFromOutput: true,
  details: {
    example: "harnix tool rules --changed",
    format: `The user owns the file; write it only when they agree. Format:\n${SAMPLE}\nEach rule has exactly one of forbidImport (JavaScript, TypeScript, C#, Python, PHP; a relative import is compared as its repository path, any other as its name, and a also covers a/b and a.b) and forbidText (exact text, case-sensitive). except lists files a rule leaves out. Only * and ** are wildcards. Files Git ignores are not checked. A C# or PHP type used by its full name without using or use is not seen.`,
    exitCodes:
      "0 everything was checked and is clean; 1 a violation, or something was not checked (unread, unsupported, unmatchedRules, overLimit); 2 the rules file is missing or wrong, or a usage error.",
  },
  args: [
    { name: "[path...]", type: "positional", description: "Files or folders to check (default: the whole project)." },
    { name: "--changed", type: "boolean", description: "Only files changed since HEAD, new files included." },
  ],
  run,
};
