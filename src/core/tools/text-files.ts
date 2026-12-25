import { readFileSync, statSync } from "node:fs";
import { relative } from "node:path";

import { resolveInsideCwd } from "src/core/tools/safety.js";
import { isMissingPathError } from "src/utils/errno.js";

export const MAX_TEXT_BYTES = 1024 * 1024;

export interface TextFile {
  /** The path as the user wrote it, POSIX separators; never an absolute path. */
  name: string;
  text: string;
}

export type SkipReason = "missing" | "directory" | "unreadable" | "too-large" | "binary";

/** Reads a text file below the working directory; anything that is not one is `undefined`. */
export function readTextFile(cwd: string, input: string, maxBytes = MAX_TEXT_BYTES): TextFile | undefined {
  const file = inspectTextFile(cwd, input, maxBytes);
  return typeof file === "string" ? undefined : file;
}

/** The text of a file below the working directory, or why it was not read (a NUL byte means binary, UTF-16 included). */
export function inspectTextFile(cwd: string, input: string, maxBytes = MAX_TEXT_BYTES): TextFile | SkipReason {
  const path = resolveInsideCwd(cwd, input);
  let size: number;
  try {
    const stats = statSync(path);
    if (!stats.isFile()) return stats.isDirectory() ? "directory" : "unreadable";
    size = stats.size;
  } catch (error: unknown) {
    return isMissingPathError(error) ? "missing" : "unreadable";
  }
  if (size > maxBytes) return "too-large";
  let bytes: Buffer;
  try {
    bytes = readFileSync(path);
  } catch {
    return "unreadable";
  }
  if (bytes.includes(0)) return "binary";
  return { name: relative(cwd, path).replace(/\\/gu, "/"), text: bytes.toString("utf8") };
}
