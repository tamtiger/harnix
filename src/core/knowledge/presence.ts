import { readdir } from "node:fs/promises";

import { resolveSafeHarnixPath } from "src/utils/paths.js";
import { ENTRY_FILE } from "./entry.js";

/**
 * Whether the knowledge folder holds at least one entry file. It lists one directory and reads no entry, hashes nothing
 * and starts no process, so the hook can ask it on every prompt; a missing folder, a link out of the project or any read
 * error answers false rather than failing the hook.
 */
export async function hasKnowledgeEntries(root: string): Promise<boolean> {
  try {
    const entries = await readdir(await resolveSafeHarnixPath(root, "cache/knowledge"), { withFileTypes: true });
    return entries.some((entry) => entry.isFile() && ENTRY_FILE.test(entry.name));
  } catch {
    return false;
  }
}
