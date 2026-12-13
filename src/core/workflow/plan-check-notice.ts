import { readFile } from "node:fs/promises";

import { resolveTaskDirectory } from "src/core/tasks/task-location.js";
import { resolveSafeHarnixPath, resolveSafeProjectPath } from "src/utils/paths.js";

const DOCUMENTS = ["plan.md", "prd.md"] as const;

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/** 1-based line numbers of `text` that name `checkId` as a whole token (`[chk-1]`, `chk-1` in a table cell). */
export function linesNamingCheck(text: string, checkId: string): number[] {
  const token = new RegExp(`(?<![\\w-])${escapeRegExp(checkId)}(?![\\w-])`, "u");
  return text.split(/\r?\n/u).flatMap((line, index) => (token.test(line) ? [index + 1] : []));
}

/**
 * After `--remove-check`, tells (on stderr) which task document still names the removed check. `prd.md` and `plan.md`
 * are user-owned, so Harnix never edits them; the notice names what the ready gate would otherwise reject later
 * (an unknown check id in `plan.md`). A task without these documents (Lite) or with none naming the id prints nothing.
 */
export async function noteDocumentsNamingRemovedCheck(root: string, taskId: string, checkId: string): Promise<void> {
  let directory: string;
  try {
    directory = await resolveTaskDirectory(await resolveSafeHarnixPath(root), taskId);
  } catch {
    return;
  }
  for (const name of DOCUMENTS) {
    let text: string;
    try {
      text = await readFile(await resolveSafeProjectPath(directory, name), "utf8");
    } catch {
      continue;
    }
    const lines = linesNamingCheck(text, checkId);
    if (lines.length === 0) continue;
    process.stderr.write(
      `notice: ${name} still names [${checkId}] on ${lines.length} ${lines.length === 1 ? "line" : "lines"} (${lines.join(", ")}); ` +
        `Harnix does not edit it, so delete or fix those lines, or run harnix workflow --scaffold-docs --force to regenerate the documents from the current checks.\n`,
    );
  }
}
