import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { readLearnedRules } from "src/core/journal/learned-spec.js";
import { suggestSkillsFromRules } from "src/core/journal/learned-skill-suggestions.js";
import { suggestTools, type TaskCommands, type ToolSuggestion } from "src/core/journal/tool-suggestions.js";
import { listTaskIds, taskFilePath } from "src/core/tasks/task-location.js";
import { loadTask } from "src/core/tasks/task-store.js";
import { mapWithLimit } from "src/utils/concurrency.js";
import { compareCodeUnits } from "src/utils/order.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";

const MAX_SCANNED_TASKS = 200;
const READ_CONCURRENCY = 16;

export interface ToolSuggestionReport {
  /** How many task records were read. */
  scanned: number;
  suggestions: ToolSuggestion[];
}

async function packageScripts(root: string): Promise<Set<string>> {
  try {
    const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8")) as { scripts?: unknown };
    const scripts = manifest.scripts;
    return typeof scripts === "object" && scripts !== null ? new Set(Object.keys(scripts)) : new Set();
  } catch {
    return new Set();
  }
}

/**
 * Reads the newest live tasks (never cancelled ones) and suggests tools for the check commands they declared. Read-only:
 * nothing is written, and a record that cannot be read is skipped.
 */
export async function suggestToolsForProject(root: string): Promise<ToolSuggestionReport> {
  const harnixRoot = await resolveSafeHarnixPath(root);
  const ids = (await listTaskIds(harnixRoot, { scope: "live" }))
    .sort((left, right) => compareCodeUnits(right, left))
    .slice(0, MAX_SCANNED_TASKS);
  const loaded = await mapWithLimit<string, TaskCommands | undefined>(ids, READ_CONCURRENCY, async (id) => {
    try {
      const task = await loadTask(await taskFilePath(harnixRoot, id, "task.json"));
      if (task.status === "cancelled") return undefined;
      const commands = task.validationPlan.flatMap((check) => (check.command === undefined ? [] : [check.command]));
      return { taskId: id, commands };
    } catch {
      return undefined;
    }
  });
  const tasks = loaded.filter((task): task is TaskCommands => task !== undefined);
  const commandTools = suggestTools(tasks, { knownScripts: await packageScripts(root) });
  const ruleSkills = suggestSkillsFromRules(await readLearnedRules(root));
  return { scanned: tasks.length, suggestions: [...commandTools, ...ruleSkills] };
}
