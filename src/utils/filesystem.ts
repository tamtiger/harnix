import { readFile, stat } from "node:fs/promises";
import { isMissingPathError } from "src/utils/errno.js";

type Stat = (path: string) => Promise<unknown>;

/** Returns false only for a genuinely missing path; all other filesystem failures stay visible. */
export async function pathExists(path: string, inspect: Stat = stat): Promise<boolean> {
  try {
    await inspect(path);
    return true;
  } catch (error: unknown) {
    if (isMissingPathError(error)) return false;
    throw error;
  }
}

/** Reads a UTF-8 file; a missing file is `undefined`, every other failure stays visible. */
export async function readOptionalText(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, "utf8");
  } catch (error: unknown) {
    if (isMissingPathError(error)) return undefined;
    throw error;
  }
}

export type StrictText = { kind: "missing" } | { kind: "text"; text: string } | { kind: "unreadable" };

/** The remedy every refusal of a non-UTF-8 user file ends with. */
export const NOT_UTF8_REMEDY = "save it as UTF-8, then run the command again";

/** The text that encodes to exactly these bytes, or `undefined` when they are not UTF-8 or hold a NUL (UTF-16). */
export function decodeStrictText(bytes: Uint8Array): string | undefined {
  if (bytes.includes(0)) return undefined;
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

/**
 * Reads a file that Harnix may write back. `text` encodes to exactly the bytes on disk (a BOM is kept); bytes that are
 * not UTF-8 are `unreadable`, never text with replaced characters and never `missing`, which callers take as leave to
 * create the file. A NUL byte counts as unreadable: UTF-16 without a BOM is otherwise valid UTF-8 full of NULs.
 */
export async function readStrictText(path: string): Promise<StrictText> {
  let bytes: Buffer;
  try {
    bytes = await readFile(path);
  } catch (error: unknown) {
    if (isMissingPathError(error)) return { kind: "missing" };
    throw error;
  }
  const text = decodeStrictText(bytes);
  return text === undefined ? { kind: "unreadable" } : { kind: "text", text };
}

/** Reads a UTF-8 file no larger than `maximumBytes`; a missing, larger or unreadable file is `undefined`. */
export async function readBoundedText(path: string, maximumBytes: number): Promise<string | undefined> {
  try {
    if ((await stat(path)).size > maximumBytes) return undefined;
    return await readFile(path, "utf8");
  } catch {
    return undefined;
  }
}
