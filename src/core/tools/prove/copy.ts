import { randomBytes } from "node:crypto";
import { constants, type Stats } from "node:fs";
import { copyFile, lstat, mkdir, readdir, realpath, rmdir, stat, symlink, unlink } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, sep } from "node:path";

import { resolveInsideCwd } from "src/core/tools/safety.js";
import { ToolUsageError, type ToolContext } from "src/core/tools/types.js";
import { MAX_WHOLE_OUTPUT } from "src/utils/tool-process.js";

const COPY_NAME = /^pt-(\d+)-[0-9a-f]+$/u;
/** Longer than any tool may run, so an older copy has no owner even when its process id was reused. */
const STALE_MS = 2 * 60 * 60 * 1000;
const MAX_COPY_BYTES = 2 * 1024 ** 3;
const COPY_CONCURRENCY = 16;

export interface WorkingCopy {
  /** Where the copied repository starts, and the same subdirectory the caller stood in. */
  root: string;
  cwd: string;
  files: number;
  /** Tracked entries that are no plain file inside the repository (a submodule, a link that leaves it). */
  notCopied: string[];
}

export interface CopySource {
  /** The top of the Git repository that holds the working directory. */
  base: string;
  cwd: string;
  /** The `.harnix` directory of the project; copies live in its `tmp`. */
  harnixRoot: string;
}

const posix = (path: string): string => path.split(sep).join("/");
const isInside = (base: string, target: string): boolean => {
  const relation = relative(base, target);
  return relation !== ".." && !relation.startsWith(`..${sep}`) && !isAbsolute(relation);
};

/** The files Git tracks plus the new ones it does not ignore, relative to `base`. */
async function listFiles(context: ToolContext, source: CopySource): Promise<string[]> {
  const listed = await context.runProcess("git", ["ls-files", "-co", "--exclude-standard", "-z"], {
    cwd: source.base,
    whole: true,
  });
  if (listed.exitCode !== 0 || listed.output.length >= MAX_WHOLE_OUTPUT)
    throw new ToolUsageError("Git could not list the files of this repository.", "check that git status works here");
  const own = `${posix(relative(source.base, source.harnixRoot))}/`;
  return [...new Set(listed.output.split("\0"))].filter(
    (path) => path !== "" && !path.startsWith(`${own}tmp/`) && !path.startsWith(`${own}cache/`),
  );
}

/** What to copy for one listed path: the file, or the file a link inside the repository points to. */
async function plainFile(source: CopySource, realBase: string, path: string): Promise<Stats | "gone" | "skip"> {
  const absolute = join(source.base, path);
  let entry: Stats;
  try {
    entry = await lstat(absolute);
    if (entry.isSymbolicLink()) {
      if (!isInside(realBase, await realpath(absolute))) return "skip";
      entry = await stat(absolute);
    }
  } catch {
    return "gone";
  }
  return entry.isFile() ? entry : "skip";
}

async function inBatches<T>(items: readonly T[], work: (item: T) => Promise<void>): Promise<void> {
  for (let index = 0; index < items.length; index += COPY_CONCURRENCY)
    await Promise.all(items.slice(index, index + COPY_CONCURRENCY).map(work));
}

/** Copies the repository as it is now (uncommitted work included) into a new directory below `.harnix/tmp`. */
export async function createCopy(context: ToolContext, source: CopySource): Promise<WorkingCopy> {
  const realBase = await realpath(source.base);
  const wanted: string[] = [];
  const notCopied: string[] = [];
  let bytes = 0;
  await inBatches(await listFiles(context, source), async (path) => {
    const found = await plainFile(source, realBase, path);
    if (found === "gone") return;
    if (found === "skip") {
      notCopied.push(path);
      return;
    }
    bytes += found.size;
    wanted.push(path);
  });
  if (bytes > MAX_COPY_BYTES)
    throw new ToolUsageError(
      "The files Git does not ignore are larger than 2 GB, so they are not copied.",
      "add large data to .gitignore",
    );
  const temporary = resolveInsideCwd(dirname(source.harnixRoot), ".harnix/tmp");
  const root = join(temporary, `pt-${process.pid}-${randomBytes(3).toString("hex")}`);
  await mkdir(root, { recursive: true });
  try {
    await inBatches(wanted, async (path) => {
      const target = join(root, path);
      await mkdir(dirname(target), { recursive: true });
      await copyFile(join(source.base, path), target, constants.COPYFILE_FICLONE);
    });
    const cwd = join(root, relative(source.base, source.cwd));
    await mkdir(cwd, { recursive: true });
    return { root, cwd, files: wanted.length, notCopied: notCopied.sort() };
  } catch (error: unknown) {
    await removeTree(root);
    throw error;
  }
}

/** Makes a dependency directory the caller named visible in the copy, as a junction or a directory link. */
export async function linkDirectory(copy: WorkingCopy, source: CopySource, input: string): Promise<void> {
  const target = resolveInsideCwd(source.base, resolveFrom(source, input));
  const found = await stat(target).catch(() => undefined);
  if (found?.isDirectory() !== true)
    throw new ToolUsageError(`--link needs an existing directory: ${input}.`, "for example --link node_modules");
  const link = join(copy.root, relative(source.base, target));
  if ((await lstat(link).catch(() => undefined)) !== undefined)
    throw new ToolUsageError(
      `${input} is already in the copy.`,
      "--link is only for a directory Git ignores, such as node_modules or .venv",
    );
  await mkdir(dirname(link), { recursive: true });
  await symlink(await realpath(target), link, "junction");
}

/** A caller path (relative to its working directory) as a path relative to the repository. */
export function resolveFrom(source: CopySource, input: string): string {
  const path = relative(
    source.base,
    resolveInsideCwd(source.base, isAbsolute(input) ? input : join(source.cwd, input)),
  );
  if (path === "") throw new ToolUsageError(`${input} is the repository itself.`, "name a path inside it");
  return path;
}

/**
 * Deletes a directory without ever following a link: a link or junction is removed itself, so what it points to
 * (the real `node_modules`) stays. Written out because the recursive delete of Node differs between versions here.
 */
export async function removeTree(directory: string): Promise<void> {
  const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);
  await inBatches(entries, async (entry) => {
    const path = join(directory, entry.name);
    // A junction is listed as a link, never as a directory.
    if (entry.isDirectory()) await removeTree(path);
    else await retry(() => unlink(path));
  });
  await retry(() => rmdir(directory));
}

/** On Windows a file stays busy for a moment after the process that used it ended. */
async function retry(remove: () => Promise<void>): Promise<void> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await remove();
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
      if (attempt >= 10) throw error;
      await new Promise((resolve) => setTimeout(resolve, 50 * (attempt + 1)));
    }
  }
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error: unknown) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** Removes the copies of runs that were interrupted: their process is gone, or they are older than any run. */
export async function removeStaleCopies(harnixRoot: string, now: number = Date.now()): Promise<number> {
  const temporary = resolveInsideCwd(dirname(harnixRoot), ".harnix/tmp");
  let removed = 0;
  for (const name of await readdir(temporary).catch(() => [])) {
    const pid = COPY_NAME.exec(name)?.[1];
    const path = join(temporary, name);
    const found = pid === undefined ? undefined : await lstat(path).catch(() => undefined);
    if (found?.isDirectory() !== true) continue;
    if (isAlive(Number(pid)) && now - found.birthtimeMs < STALE_MS) continue;
    await removeTree(path).then(
      () => (removed += 1),
      () => undefined,
    );
  }
  return removed;
}
