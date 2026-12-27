import { describe, expect, it } from "vitest";

import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
// "Tiếng Việt" as UTF-8 bytes read in Windows-1252, written as escapes so the file itself stays clean.
const MOJIBAKE = "Ti\u00e1\u00ba\u00bfng Vi\u00e1\u00bb\u2021t";

describe("harnix tool text-check", () => {
  it("accepts correct Vietnamese and plain ASCII", async () => {
    const ws = workspace();
    ws.write("ok.md", "Tiếng Việt có dấu\nline two\n");
    expect((await ws.run(["text-check", "ok.md"])).output).toMatchObject({ ok: true, files: 1, count: 0 });
  });

  it("reports mojibake, U+FFFD, BOM, mixed endings and control characters with file:line", async () => {
    const ws = workspace();
    ws.write("bad.txt", `\uFEFFfirst\r\n${MOJIBAKE}\nbad \uFFFD here\nctl \u0007 bell\n`);
    const { output, exitCode } = await ws.run(["text-check", "bad.txt"]);
    const found = (output.findings as { line: number; rule: string }[]).map((entry) => `${entry.line}:${entry.rule}`);
    expect(exitCode).toBe(1);
    expect(found).toEqual(
      expect.arrayContaining([
        "1:bom",
        "1:mixed-line-endings",
        "2:mojibake",
        "3:replacement-character",
        "4:control-character",
      ]),
    );
  });

  it("reports zero-width, bidi, word-joiner and tag characters as invisible-character with file:line", async () => {
    const ws = workspace();
    // One hidden character per line, written as escapes so the test file itself stays clean.
    ws.write("hidden.md", "plain\na\u200Bb\nc\u202Ed\ne\u2060f\ng\u{E0041}h\ni\u200Cj\nok again\n");
    const { output, exitCode } = await ws.run(["text-check", "hidden.md"]);
    const found = (output.findings as { line: number; rule: string }[]).map((entry) => `${entry.line}:${entry.rule}`);
    expect(exitCode).toBe(1);
    expect(found).toEqual(
      expect.arrayContaining([
        "2:invisible-character",
        "3:invisible-character",
        "4:invisible-character",
        "5:invisible-character",
        "6:invisible-character",
      ]),
    );
    expect(found).not.toContain("1:invisible-character");
    expect(found).not.toContain("7:invisible-character");
  });

  it("does not flag an emoji joiner, a variation selector after an emoji or a leading byte order mark", async () => {
    const ws = workspace();
    ws.write("emoji.md", "\uFEFFfamily \u{1F468}\u200D\u{1F469} heart \u2764\uFE0F done\n");
    const { output } = await ws.run(["text-check", "emoji.md"]);
    const found = (output.findings as { line: number; rule: string }[]).map((entry) => `${entry.line}:${entry.rule}`);
    expect(found).toEqual(["1:bom"]);
  });

  it("flags a byte order mark in the middle of a file as an invisible character", async () => {
    const ws = workspace();
    ws.write("mid.md", "first\nsecond \uFEFF here\n");
    const { output } = await ws.run(["text-check", "mid.md"]);
    const found = (output.findings as { line: number; rule: string }[]).map((entry) => `${entry.line}:${entry.rule}`);
    expect(found).toEqual(["2:invisible-character"]);
  });

  it("does not flag a file that uses one line ending throughout", async () => {
    const ws = workspace();
    ws.write("crlf.txt", "a\r\nb\r\n");
    ws.write("lf.txt", "a\nb\n");
    expect((await ws.run(["text-check", "crlf.txt", "lf.txt"])).output).toMatchObject({ ok: true, files: 2, count: 0 });
  });

  it("is a usage error for a path that is missing or a folder, and never ok for text it could not read", async () => {
    const ws = workspace();
    ws.write("dir/a.txt", "ok\n");
    ws.write("utf16.txt", Buffer.from([0xff, 0xfe, 0x61, 0x00]));
    await expect(ws.run(["text-check", "gone.txt"])).rejects.toThrow(/File not found: gone\.txt/u);
    await expect(ws.run(["text-check", "dir"])).rejects.toThrow(/Not a file: dir/u);
    const { output, exitCode } = await ws.run(["text-check", "dir/a.txt", "utf16.txt"]);
    expect(exitCode).toBe(1);
    expect(output).toMatchObject({
      ok: false,
      files: 1,
      skipped: 1,
      unread: [{ file: "utf16.txt", reason: "utf-16" }],
    });
  });

  it("skips binary files, counts them and refuses a path outside the working directory", async () => {
    const ws = workspace();
    ws.write("b.bin", "a\u0000b");
    expect((await ws.run(["text-check", "b.bin"])).output).toMatchObject({ ok: true, files: 0, skipped: 1 });
    await expect(ws.run(["text-check", "../x"])).rejects.toThrow(/outside the working directory/u);
    await expect(ws.run(["text-check"])).rejects.toThrow(/needs <path\.\.\.>/u);
  });
});
