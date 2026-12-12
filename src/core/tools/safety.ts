import { existsSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";

import { ToolUsageError } from "src/core/tools/types.js";

function realExisting(path: string): string {
  let current = path;
  while (!existsSync(current)) {
    const parent = dirname(current);
    if (parent === current) return current;
    current = parent;
  }
  return realpathSync(current);
}

function outside(base: string, target: string): boolean {
  const relation = relative(base, target);
  return relation === ".." || relation.startsWith(`..${sep}`) || isAbsolute(relation);
}

/**
 * Resolves a user path against the working directory and refuses any path that leaves it, by traversal or through a
 * symlink or junction. Returns the absolute path to read; it never reveals it in a message.
 */
export function resolveInsideCwd(cwd: string, input: string): string {
  if (input.trim() === "" || input.includes("\0"))
    throw new ToolUsageError("Path is empty or invalid.", "Pass a path inside the working directory.");
  const base = realExisting(resolve(cwd));
  const target = resolve(cwd, input);
  if (outside(resolve(cwd), target) || outside(base, realExisting(target))) {
    throw new ToolUsageError(
      "The path is outside the working directory.",
      "Run from the directory that holds the file, or pass a relative path.",
    );
  }
  return target;
}
