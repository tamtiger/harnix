import { join } from "node:path";

import { readProjectTimezone } from "src/core/config/config.js";
import { KnowledgeError, parseScoutReport } from "src/core/knowledge/entry.js";
import { listKnowledge, removeKnowledge, saveKnowledge, type SaveOptions } from "src/core/knowledge/store.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";
import { nowInstant } from "src/utils/clock.js";
import { requireInitializedProject } from "src/utils/project-discovery.js";

const MAX_STDIN = 1024 * 1024;
const GIT_TIMEOUT_MS = 5000;
const COMMIT = /^[0-9a-f]{6,64}$/u;
const ACTIONS = "save, list or remove";

/** The commit of HEAD and whether the source paths had uncommitted changes; nothing when Git cannot say. */
async function gitFacts(context: ToolContext, root: string, paths: readonly string[]): Promise<SaveOptions["git"]> {
  try {
    const head = await context.runProcess("git", ["rev-parse", "HEAD"], { cwd: root, timeoutMs: GIT_TIMEOUT_MS });
    const commitSha = head.output.trim();
    if (head.exitCode !== 0 || !COMMIT.test(commitSha)) return undefined;
    const status = await context.runProcess("git", ["status", "--porcelain", "--", ...paths], {
      cwd: root,
      timeoutMs: GIT_TIMEOUT_MS,
    });
    return status.exitCode === 0 ? { commitSha, dirty: status.output.trim() !== "" } : undefined;
  } catch {
    return undefined;
  }
}

async function save(context: ToolContext, root: string): Promise<ToolOutput> {
  const input = await context.readStdin();
  if (Buffer.byteLength(input) > MAX_STDIN) {
    throw new ToolUsageError("The report is larger than 1 MiB.", "Keep the strongest facts and split the module.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(input) as unknown;
  } catch {
    throw new ToolUsageError(
      "stdin is not valid JSON.",
      "Pipe one scout report object into harnix tool knowledge save.",
    );
  }
  const report = parseScoutReport(parsed);
  const git = await gitFacts(context, root, report.sourcePaths);
  const now = nowInstant(await readProjectTimezone(join(root, ".harnix")));
  const saved = await saveKnowledge(root, report, { now, ...(git === undefined ? {} : { git }) });
  return {
    ok: true,
    action: "save",
    ...saved,
    ...(git === undefined ? {} : { commitSha: git.commitSha, dirty: git.dirty }),
  };
}

async function list(root: string): Promise<ToolOutput> {
  const knowledge = await listKnowledge(root);
  const counts = { fresh: 0, stale: 0, invalid: 0 };
  for (const item of knowledge) counts[item.status] += 1;
  return { ok: true, action: "list", counts, knowledge };
}

export const KNOWLEDGE_TOOL: ToolDefinition = {
  name: "knowledge",
  kind: "builtin",
  summary:
    "Saves a verified scout report of a module under .harnix/cache/knowledge, lists each entry as fresh, stale or invalid by comparing source hashes, or removes one; reads and writes only that folder.",
  requires: [],
  details: {
    example: "harnix tool knowledge list",
    format:
      'save reads one JSON object from stdin: { "module": "<slug>", "sourcePaths": ["src/a.ts"], "responsibilities": [], "dependencies": [], "entryPoints": [{ "path": "src/a.ts", "symbols": [] }], "facts": [{ "claim": "...", "evidence": "src/a.ts:14" }], "inferences": [], "unknowns": [], "confidence": "high|medium|low" }. Every evidence is path:line (or path:14-20) in sourcePaths. list reports fresh, stale or invalid per entry; remove <module> deletes one. Runs inside an initialized project and writes only .harnix/cache/knowledge.',
    exitCodes: "0 done, 2 usage error (bad action, invalid JSON or report, no initialized project).",
  },
  args: [
    {
      name: "<action>",
      type: "positional",
      required: true,
      description: `${ACTIONS}: save reads one report JSON from stdin.`,
    },
    { name: "[module]", type: "positional", description: "The module name, for remove." },
  ],
  run: async (context): Promise<ToolOutput> => {
    const [action, module] = context.parsed.positionals;
    if (action !== "save" && action !== "list" && action !== "remove") {
      throw new ToolUsageError(`Unknown action ${action ?? ""}; use ${ACTIONS}.`, "harnix tool knowledge --help");
    }
    let root: string;
    try {
      root = await requireInitializedProject(context.cwd);
    } catch (error: unknown) {
      throw new ToolUsageError(
        error instanceof Error ? error.message : "No initialized project.",
        "Run it from inside a project that has .harnix/config.yaml.",
      );
    }
    try {
      if (action === "save") return await save(context, root);
      if (action === "list") return await list(root);
      return { ok: true, action: "remove", ...(await removeKnowledge(root, module ?? "")) };
    } catch (error: unknown) {
      if (error instanceof KnowledgeError) throw new ToolUsageError(error.message, error.hint);
      throw error;
    }
  },
};
