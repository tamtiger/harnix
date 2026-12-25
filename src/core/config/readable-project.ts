import { readConfig } from "src/core/config/config.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";
import { requireInitializedProject } from "src/utils/project-discovery.js";

/**
 * The nearest initialized project whose config is valid. A command that reads or writes task state refuses a config it
 * cannot trust, with the reason `harnix status` gives: a guessed time zone would end up in task IDs and timestamps.
 */
export async function requireReadableProject(cwd: string): Promise<string> {
  const root = await requireInitializedProject(cwd);
  await readConfig(await resolveSafeHarnixPath(root, "config.yaml"));
  return root;
}
