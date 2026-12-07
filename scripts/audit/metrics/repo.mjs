import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

const MAX_LEVELS = 12;

function hasHarnixAbove(start, cache) {
  let directory = start;
  for (let level = 0; level < MAX_LEVELS; level += 1) {
    if (cache.has(directory)) return cache.get(directory);
    if (existsSync(join(directory, ".harnix", "config.yaml"))) {
      cache.set(directory, true);
      return true;
    }
    const parent = dirname(directory);
    if (parent === directory) break;
    directory = parent;
  }
  return false;
}

/**
 * Whether the session ran in a repository with `.harnix/config.yaml`. The working directories come first; an agent
 * without one (Antigravity) is judged by the directories of the files it edited. Only the answer leaves this function.
 */
export function isHarnixRepo(workdirs, events) {
  const cache = new Map();
  const candidates = [
    ...workdirs,
    // A read or edit with no path has no directory: `dirname("")` is the audit's own working directory.
    ...events
      .filter((event) => (event.kind === "edit" || event.kind === "read") && event.path.length > 0)
      .map((event) => dirname(event.path)),
  ];
  return candidates.slice(0, 200).some((candidate) => hasHarnixAbove(candidate, cache));
}
