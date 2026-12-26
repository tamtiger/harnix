import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, sep } from "node:path";

import { resolveFrom, type CopySource, type WorkingCopy } from "src/core/tools/prove/copy.js";
import { ToolUsageError, type ToolContext } from "src/core/tools/types.js";
import { MAX_WHOLE_OUTPUT } from "src/utils/tool-process.js";

const MAX_SWAPS = 20;
const FIELDS = ["file", "find", "replace", "name"];
export const SWAP_SHAPE = '[{ "file": "src/a.ts", "find": "a < b", "replace": "a <= b", "name": "off by one" }]';

/** One deliberate fault: the content each file gets in the copy (undefined deletes it). */
export interface Mutation {
  name: string;
  changes: { path: string; content: string | undefined }[];
}

const posix = (path: string): string => path.split(sep).join("/");
const usage = (message: string): ToolUsageError => new ToolUsageError(message, `--swap reads ${SWAP_SHAPE}`);

/** The content of a file at HEAD with the line endings a checkout gives it; undefined when HEAD does not have it. */
async function headContent(context: ToolContext, source: CopySource, path: string): Promise<string | undefined> {
  const git = (args: string[]) => context.runProcess("git", args, { cwd: source.base, whole: true });
  const known = await git(["ls-tree", "--name-only", "-z", "HEAD", "--", path]);
  if (known.exitCode !== 0)
    throw new ToolUsageError("--revert needs a commit to go back to (HEAD).", "use --swap in a repository without one");
  if (known.output.replaceAll("\0", "") === "") return undefined;
  const shown = await git(["cat-file", "--filters", `HEAD:${path}`]);
  if (shown.exitCode !== 0 || shown.output.length >= MAX_WHOLE_OUTPUT || /[\0\uFFFD]/u.test(shown.output))
    throw new ToolUsageError(`${path} at HEAD is not a text file this tool can write back.`, "use --swap instead");
  return shown.output;
}

/** All files of `--revert` go back to HEAD together: a fix usually spans several files. */
export async function revertMutation(
  context: ToolContext,
  source: CopySource,
  copy: WorkingCopy,
  files: readonly string[],
): Promise<Mutation> {
  const changes: Mutation["changes"] = [];
  for (const file of files) {
    const path = posix(resolveFrom(source, file));
    const content = await headContent(context, source, path);
    const current = await readFile(join(copy.root, path), "utf8").catch(() => undefined);
    if (content === undefined && current === undefined)
      throw new ToolUsageError(`${file} is neither in HEAD nor in the working directory.`, "check the file name");
    // The line endings of a checkout can differ from the file on disk without any change to revert.
    if (content?.replaceAll("\r\n", "\n") === current?.replaceAll("\r\n", "\n"))
      throw new ToolUsageError(
        `${file} is the same as in HEAD, so reverting it changes nothing.`,
        "name a file with uncommitted changes, or use --swap to put a fault in committed code",
      );
    changes.push({ path, content });
  }
  return { name: `revert ${changes.map((change) => change.path).join(", ")}`, changes };
}

interface Swap {
  file: string;
  find: string;
  replace: string;
  name?: string;
}

function parseSwaps(text: string): Swap[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/u, "")) as unknown;
  } catch {
    throw usage("The --swap file is not valid JSON.");
  }
  const items: unknown[] = Array.isArray(parsed) ? parsed : [parsed];
  if (items.length === 0 || items.length > MAX_SWAPS) throw usage(`--swap takes 1 to ${MAX_SWAPS} changes.`);
  return items.map((item, index) => {
    const swap = (typeof item === "object" && item !== null ? item : {}) as Record<string, unknown>;
    const unknown = Object.keys(swap).find((key) => !FIELDS.includes(key));
    if (unknown !== undefined) throw usage(`Change ${index + 1} has the unknown field ${unknown}.`);
    const { file, find, replace, name } = swap;
    if (typeof file !== "string" || typeof find !== "string" || typeof replace !== "string" || find === "")
      throw usage(`Change ${index + 1} needs file, find and replace as text.`);
    if (find === replace) throw usage(`Change ${index + 1} replaces the text with itself.`);
    return { file, find, replace, ...(typeof name === "string" ? { name } : {}) };
  });
}

/** One mutation per change; the text to find must occur exactly once, or the fault would not be the one meant. */
export async function swapMutations(source: CopySource, copy: WorkingCopy, text: string): Promise<Mutation[]> {
  const mutations: Mutation[] = [];
  for (const [index, swap] of parseSwaps(text).entries()) {
    const path = posix(resolveFrom(source, swap.file));
    const current = await readFile(join(copy.root, path), "utf8").catch(() => undefined);
    if (current === undefined) throw usage(`Change ${index + 1}: ${swap.file} is not a file Git knows here.`);
    // A JSON file is written with \n; the source may use CRLF.
    const eol = (value: string): string =>
      current.includes("\r\n") ? value.replace(/\r?\n/gu, "\r\n") : value.replace(/\r\n/gu, "\n");
    const find = eol(swap.find);
    const count = current.split(find).length - 1;
    if (count !== 1)
      throw usage(
        `Change ${index + 1}: the text to find occurs ${count} times in ${swap.file}, it must occur exactly once; nothing was run.`,
      );
    mutations.push({
      name: swap.name ?? `swap ${index + 1} in ${path}`,
      changes: [{ path, content: current.replace(find, () => eol(swap.replace)) }],
    });
  }
  return mutations;
}

/** Applies a mutation to the copy and returns what puts the copy back; the working tree is never written. */
export async function applyMutation(copy: WorkingCopy, mutation: Mutation): Promise<() => Promise<void>> {
  const write = async (path: string, content: string | Buffer | undefined): Promise<void> => {
    const target = join(copy.root, path);
    if (content === undefined) return await rm(target, { force: true });
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  };
  const before: { path: string; content: Buffer | undefined }[] = [];
  for (const { path } of mutation.changes)
    before.push({ path, content: await readFile(join(copy.root, path)).catch(() => undefined) });
  for (const { path, content } of mutation.changes) await write(path, content);
  return async () => {
    for (const { path, content } of before) await write(path, content);
  };
}
