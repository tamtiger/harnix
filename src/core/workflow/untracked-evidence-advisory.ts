import type { TaskRecord } from "src/core/tasks/task.js";
import { computeInputDigest } from "src/core/verification/input-digest.js";

/** A `.harnix/` path written in a command; `x.harnix/` is another directory. */
const HARNIX_PATH = /(?<![\w.-])\.harnix\/[^\s"'`;|&<>()=,]+/gu;
const SCRATCH = /^\.harnix\/tmp(?:\/|$)/u;

/** A glob counts as covered when the inputs hash at least one file below its literal folder. */
function isHashed(hashed: readonly string[], path: string): boolean {
  const glob = path.search(/[*?{]/u);
  if (glob === -1) return hashed.includes(path);
  const folder = path.slice(0, path.lastIndexOf("/", glob) + 1);
  return hashed.some((entry) => entry.startsWith(folder));
}

/** True unless a named file is missing from what the check's inputs expand to. */
async function inputsCover(root: string, task: TaskRecord, checkId: string, paths: string[]): Promise<boolean> {
  if (task.schemaVersion !== 3) return true;
  try {
    const { entries } = await computeInputDigest(root, task, checkId);
    const hashed = entries.map((entry) => entry.path);
    return paths.every((path) => isHashed(hashed, path));
  } catch {
    return true;
  }
}

/**
 * Advisories (never blockers) at ready/ready for a required check that runs a file under `.harnix/`. `.harnix/tmp` is
 * ignored by Git, so no commit can reproduce such evidence whatever the inputs say; any other file there is skipped by
 * the input globs unless one names it, so editing it keeps the evidence fresh. The command is never echoed.
 */
export async function untrackedEvidenceAdvisories(root: string, task: TaskRecord): Promise<string[]> {
  const found: string[] = [];
  for (const check of task.validationPlan.filter((candidate) => candidate.required)) {
    const paths = (check.command ?? "").replaceAll("\\", "/").match(HARNIX_PATH) ?? [];
    if (paths.some((path) => SCRATCH.test(path))) {
      found.push(
        `Check ${check.id} runs a file under .harnix/tmp, which Git ignores: no commit can reproduce its evidence. Move the file to a tracked path and name it in the check inputs.`,
      );
    } else if (paths.length > 0 && !(await inputsCover(root, task, check.id, paths))) {
      found.push(
        `Check ${check.id} runs a file under .harnix/ that its inputs do not cover, so editing it keeps the evidence fresh. Add the file to the check inputs.`,
      );
    }
  }
  return found;
}
