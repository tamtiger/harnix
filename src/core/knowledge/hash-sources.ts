import { readFile, realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";

import { sha256 } from "src/utils/hashing.js";

const MAX_SOURCE_BYTES = 2 * 1024 * 1024;

function inside(base: string, target: string): boolean {
  const relation = relative(base, target);
  return relation !== ".." && !relation.startsWith(`..${sep}`) && !isAbsolute(relation);
}

/**
 * The sha256 of a source file's content (CRLF read as LF, like the input digest of a check), or `undefined` when the
 * file is missing, is not a regular file, is larger than 2 MiB or resolves outside the project through a link.
 * Reads nothing else and never throws.
 */
export async function hashSource(root: string, path: string): Promise<string | undefined> {
  try {
    const target = resolve(root, path);
    if (!inside(resolve(root), target)) return undefined;
    const real = await realpath(target);
    if (!inside(await realpath(root), real)) return undefined;
    const info = await stat(real);
    if (!info.isFile() || info.size > MAX_SOURCE_BYTES) return undefined;
    return sha256((await readFile(real)).toString("utf8"));
  } catch {
    return undefined;
  }
}
