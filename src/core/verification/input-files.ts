import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

import { globby } from "globby";

import { isLineEndingSensitive, normalizeLineEndings } from "src/core/verification/line-endings.js";
import { buildGlobIgnores, targetedSegments } from "src/core/verification/transient-directories.js";
import { resolveSafeProjectPath } from "src/utils/paths.js";

export interface FileHashes {
  /** Hash of the content with CRLF read as LF in a text file. */
  sha256: string;
  rawSha256: string;
}

/** What a digest reads from disk: the files an input names and the hashes of one file. */
export interface InputFiles {
  match: (input: string) => Promise<readonly string[]>;
  hash: (path: string) => Promise<FileHashes>;
}

export function readInputFiles(projectRoot: string): InputFiles {
  return {
    match: (input) =>
      globby(input, {
        absolute: false,
        cwd: projectRoot,
        dot: true,
        followSymbolicLinks: false,
        gitignore: true,
        ignore: buildGlobIgnores(targetedSegments(input)),
        onlyFiles: true,
      }),
    hash: async (path) => {
      const content = await readFile(await resolveSafeProjectPath(projectRoot, path));
      return {
        sha256: hashBytes(isLineEndingSensitive(path) ? content : normalizeLineEndings(content)),
        rawSha256: hashBytes(content),
      };
    },
  };
}

/**
 * The same files for the checks of one report, which usually declare the same trees: each input is matched once and each
 * file read once. It describes one moment, so it is never kept across a command that may change a file: the snapshots
 * before and after a check run each read the disk again.
 */
export function shareInputFiles(files: InputFiles): InputFiles {
  const matches = new Map<string, Promise<readonly string[]>>();
  const hashes = new Map<string, Promise<FileHashes>>();
  return {
    match: (input) => once(matches, input, files.match),
    hash: (path) => once(hashes, path, files.hash),
  };
}

function once<T>(known: Map<string, Promise<T>>, key: string, read: (key: string) => Promise<T>): Promise<T> {
  const pending = known.get(key) ?? read(key);
  known.set(key, pending);
  return pending;
}

function hashBytes(content: Uint8Array): string {
  return createHash("sha256").update(content).digest("hex");
}
