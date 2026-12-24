import { readFile, writeFile } from "node:fs/promises";

/** Encodings Harnix cannot read as UTF-8, as a user's editor or an old shell redirect leaves them on disk. */
export const FOREIGN_ENCODINGS = ["latin1", "utf16-bom", "utf16-no-bom"] as const;
export type ForeignEncoding = (typeof FOREIGN_ENCODINGS)[number];

/** The bytes of `text` in a foreign encoding; latin1 gets a non-ASCII letter so the bytes are never valid UTF-8. */
export function encodeForeign(text: string, encoding: ForeignEncoding): Buffer {
  if (encoding === "latin1") return Buffer.from(`${text}# caf\u00e9\n`, "latin1");
  return Buffer.from(encoding === "utf16-bom" ? `\ufeff${text}` : text, "utf16le");
}

/** Rewrites a UTF-8 file in a foreign encoding and returns the exact bytes now on disk. */
export async function reencodeFile(path: string, encoding: ForeignEncoding): Promise<Buffer> {
  const bytes = encodeForeign(await readFile(path, "utf8"), encoding);
  await writeFile(path, bytes);
  return bytes;
}
