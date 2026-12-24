import { realpath } from "node:fs/promises";
import { dirname } from "node:path";
import { isMissingPathError } from "src/utils/errno.js";

export type RealPathLookup = (path: string) => Promise<string>;

/** A lookup that asks for each path once; keep it for one pass only, since what it remembers can change on disk. */
export function rememberRealPaths(lookup: RealPathLookup = realpath): RealPathLookup {
  const known = new Map<string, Promise<string>>();
  return (path) => {
    const pending = known.get(path) ?? lookup(path);
    known.set(path, pending);
    return pending;
  };
}

/** The real path of `candidate`, or of its nearest ancestor that exists. */
export async function findRealExistingAncestor(candidate: string, lookup: RealPathLookup = realpath): Promise<string> {
  let current = candidate;
  while (true) {
    try {
      return await lookup(current);
    } catch (error: unknown) {
      if (!isMissingPathError(error)) throw error;
      const parent = dirname(current);
      if (parent === current) throw error;
      current = parent;
    }
  }
}

export async function realPathIfExists(path: string, lookup: RealPathLookup = realpath): Promise<string | undefined> {
  try {
    return await lookup(path);
  } catch (error: unknown) {
    if (isMissingPathError(error)) return undefined;
    throw error;
  }
}
