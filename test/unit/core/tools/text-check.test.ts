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

  it("does not flag a file that uses one line ending throughout", async () => {
    const ws = workspace();
    ws.write("crlf.txt", "a\r\nb\r\n");
    ws.write("lf.txt", "a\nb\n");
    expect((await ws.run(["text-check", "crlf.txt", "lf.txt"])).output).toMatchObject({ ok: true, files: 2, count: 0 });
  });

  it("skips binary files, counts them and refuses a path outside the working directory", async () => {
    const ws = workspace();
    ws.write("b.bin", "a\u0000b");
    expect((await ws.run(["text-check", "b.bin"])).output).toMatchObject({ ok: true, files: 0, skipped: 1 });
    await expect(ws.run(["text-check", "../x"])).rejects.toThrow(/outside the working directory/u);
    await expect(ws.run(["text-check"])).rejects.toThrow(/needs <path\.\.\.>/u);
  });
});
