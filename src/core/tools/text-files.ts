import { readFileSync, statSync } from "node:fs";
import { relative } from "node:path";

import { resolveInsideCwd } from "src/core/tools/safety.js";

export const MAX_TEXT_BYTES = 1024 * 1024;

export interface TextFile {
  /** The path as the user wrote it, POSIX separators; never an absolute path. */
  name: string;
  text: string;
}

/** Reads a text file below the working directory; a directory, a binary file (NUL byte) or a huge file is `undefined`. */
export function readTextFile(cwd: string, input: string, maxBytes = MAX_TEXT_BYTES): TextFile | undefined {
  const path = resolveInsideCwd(cwd, input);
  let size: number;
  try {
    const stats = statSync(path);
    if (!stats.isFile()) return undefined;
    size = stats.size;
  } catch {
    return undefined;
  }
  if (size > maxBytes) return undefined;
  const bytes = readFileSync(path);
  if (bytes.includes(0)) return undefined;
  return { name: relative(cwd, path).replace(/\\/gu, "/"), text: bytes.toString("utf8") };
}
