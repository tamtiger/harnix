import { describe, expect, it } from "vitest";

import { inspectTextFile, readTextFile } from "src/core/tools/text-files.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();

describe("readTextFile", () => {
  it("reads text with a POSIX name and skips a directory, a binary file and a file over the limit", () => {
    const ws = workspace();
    ws.write("dir/a.txt", "hello");
    ws.write("b.bin", "a\u0000b");
    ws.write("big.txt", "x".repeat(50));
    expect(readTextFile(ws.cwd, "dir\\a.txt")).toEqual({ name: "dir/a.txt", text: "hello" });
    expect(readTextFile(ws.cwd, "dir")).toBeUndefined();
    expect(readTextFile(ws.cwd, "b.bin")).toBeUndefined();
    expect(readTextFile(ws.cwd, "big.txt", 10)).toBeUndefined();
    expect(readTextFile(ws.cwd, "missing.txt")).toBeUndefined();
    expect(inspectTextFile(ws.cwd, "dir")).toBe("directory");
    expect(inspectTextFile(ws.cwd, "b.bin")).toBe("binary");
    expect(inspectTextFile(ws.cwd, "big.txt", 10)).toBe("too-large");
    expect(inspectTextFile(ws.cwd, "missing.txt")).toBe("missing");
  });
});
