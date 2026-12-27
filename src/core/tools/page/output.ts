import { mkdir, realpath, stat } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

import { ToolUsageError } from "src/core/tools/types.js";
import { atomicWriteFile } from "src/utils/atomic-write.js";
import { isContainedPath, resolveSafeProjectPath } from "src/utils/paths.js";
import { requireInitializedProject } from "src/utils/project-discovery.js";
import { findRealExistingAncestor } from "src/utils/real-path.js";

const TEMPORARY = ".harnix/tmp";

const refuse = (tool: string): ToolUsageError =>
  new ToolUsageError(
    "--out must be an .html file below .harnix/tmp/ of the project; nothing was written.",
    `harnix tool ${tool} --out ${TEMPORARY}/review/<name>.html`,
  );

/** The project whose `.harnix/tmp/` holds the pages. */
export async function requirePageProject(cwd: string, tool: string): Promise<string> {
  try {
    return await requireInitializedProject(cwd);
  } catch {
    throw new ToolUsageError(
      `${tool} writes below ${TEMPORARY}, so it needs an initialized project.`,
      "run it inside a project that has .harnix/config.yaml",
    );
  }
}

/**
 * Where a page may be written: below `.harnix/tmp/`, which Git ignores, and nowhere else, also when a symlink or a
 * junction leads out of it. `out` is relative to the working directory, `fallback` to `.harnix/tmp/`.
 */
export async function resolvePageOutput(
  request: { project: string; cwd: string; out: string | undefined; fallback: string },
  tool: string,
): Promise<string> {
  const base = join(resolve(request.project), ...TEMPORARY.split("/"));
  const target = request.out === undefined ? join(base, request.fallback) : resolve(request.cwd, request.out);
  if (!/\.html$/iu.test(target) || target.includes("\0") || !isContainedPath(base, target)) throw refuse(tool);
  await mkdir(await resolveSafeProjectPath(request.project, TEMPORARY), { recursive: true });
  const real = await realpath(base);
  // The project itself may be reached through a link; inside it, `.harnix/tmp` must be a plain folder.
  if (relative(join(await realpath(request.project), ...TEMPORARY.split("/")), real) !== "") throw refuse(tool);
  if (!isContainedPath(real, await findRealExistingAncestor(target))) throw refuse(tool);
  const existing = await stat(target).catch(() => undefined);
  if (existing !== undefined && !existing.isFile()) throw refuse(tool);
  return target;
}

export async function writePage(target: string, html: string): Promise<void> {
  await mkdir(dirname(target), { recursive: true });
  await atomicWriteFile(target, html);
}
