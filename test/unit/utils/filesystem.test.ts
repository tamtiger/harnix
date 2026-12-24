import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { pathExists, readStrictText } from "src/utils/filesystem.js";
import { encodeForeign, FOREIGN_ENCODINGS } from "test/support/encodings.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryDirectory = useTemporaryRepositories("harnix-filesystem-");

describe("readStrictText", () => {
  it.each([
    ["empty", ""],
    ["plain", "one\ntwo\n"],
    ["accented", "Xin chào\r\n"],
    ["with a BOM", "\ufeff# Mine\n"],
  ])("returns text that encodes back to the same bytes: %s", async (_name, text) => {
    const path = join(await temporaryDirectory(), "a.md");
    await writeFile(path, text, "utf8");

    expect(await readStrictText(path)).toEqual({ kind: "text", text });
  });

  it.each(FOREIGN_ENCODINGS)(
    "reports %s bytes as unreadable, never as missing or as replaced text",
    async (encoding) => {
      const path = join(await temporaryDirectory(), "a.md");
      await writeFile(path, encodeForeign("# Mine\n", encoding));

      expect(await readStrictText(path)).toEqual({ kind: "unreadable" });
    },
  );

  it("tells a missing file apart and keeps every other failure visible", async () => {
    const directory = await temporaryDirectory();

    expect(await readStrictText(join(directory, "missing.md"))).toEqual({ kind: "missing" });
    await expect(readStrictText(directory)).rejects.toMatchObject({ code: "EISDIR" });
  });
});

describe("filesystem probes", () => {
  it("returns false only for ENOENT", async () => {
    const missing = Object.assign(new Error("missing"), { code: "ENOENT" });
    await expect(
      pathExists("fixture", async () => {
        throw missing;
      }),
    ).resolves.toBe(false);
  });

  it("propagates permission and I/O failures", async () => {
    const denied = Object.assign(new Error("denied"), { code: "EACCES" });
    await expect(
      pathExists("fixture", async () => {
        throw denied;
      }),
    ).rejects.toBe(denied);
  });

  it("treats every existing filesystem node as present", async () => {
    await expect(pathExists("fixture", async () => ({ isDirectory: () => true }))).resolves.toBe(true);
  });
});
