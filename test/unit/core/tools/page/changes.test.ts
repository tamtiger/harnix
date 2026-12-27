import { mkdirSync, symlinkSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { readChanges } from "src/core/tools/page/changes.js";
import { createPageMask } from "src/core/tools/page/mask.js";
import type { ToolContext } from "src/core/tools/types.js";
import { MAX_WHOLE_OUTPUT } from "src/utils/tool-process.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const mask = createPageMask("/home/tester");
const COMMIT = "a".repeat(40);

/** A Git that answers each subcommand from a table and records its arguments. */
function fakeGit(cwd: string, answers: { diff?: string; names?: string; untracked?: string; up?: string }) {
  const calls: string[][] = [];
  const context = {
    cwd,
    runProcess: (_executable: string, args: readonly string[]) => {
      calls.push([...args]);
      const has = (word: string): boolean => args.includes(word);
      const output = has("--show-cdup")
        ? (answers.up ?? "\n")
        : has("--verify") || has("merge-base")
          ? `${COMMIT}\n`
          : has("--name-only")
            ? answers.names
            : has("ls-files")
              ? (answers.untracked ?? "")
              : (answers.diff ?? "");
      return Promise.resolve({
        exitCode: output === undefined ? 1 : 0,
        output: output ?? "",
        timedOut: false,
        durationMs: 1,
      });
    },
  } as unknown as ToolContext;
  return { context, calls };
}
const edit = (path: string): string =>
  `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -1 +1 @@\n-a\n+b\n`;

describe("page changes", () => {
  it("orders tracked and new files by group and turns off every program a repository can name", async () => {
    const ws = workspace();
    ws.write("z.sql", "select 1;\n");
    const { context, calls } = fakeGit(ws.cwd, { diff: edit("README.md") + edit("src/a.ts"), untracked: "z.sql\0" });
    const { files } = (await readChanges(context, "HEAD", mask))!;
    expect(files.map((file) => file.path)).toEqual(["z.sql", "src/a.ts", "README.md"]);
    const diff = calls.find((args) => args.includes("diff"))!;
    expect(diff).toEqual(
      expect.arrayContaining([
        "core.fsmonitor=false",
        "--no-ext-diff",
        "--no-textconv",
        "--submodule=short",
        COMMIT,
        "--",
      ]),
    );
  });

  it("names the files that fell out of an output over its limit", async () => {
    const ws = workspace();
    const { context } = fakeGit(ws.cwd, {
      diff: `half a line\n${edit("src/last.ts")}`.padStart(MAX_WHOLE_OUTPUT, "x"),
      names: "src/first.ts\0src/last.ts\0",
    });
    const { files } = (await readChanges(context, "HEAD", mask))!;
    expect(files.map((file) => [file.path, file.cut])).toEqual([
      ["src/last.ts", undefined],
      ["src/first.ts", "not-read"],
    ]);
  });

  it("names a new file it must not or cannot read, and never follows a link out of the repository", async () => {
    const outside = workspace();
    outside.write("secret.txt", "bí mật\n");
    const ws = workspace();
    mkdirSync(join(ws.cwd, "nested"));
    symlinkSync(outside.cwd, join(ws.cwd, "leak"), "junction");
    const { context } = fakeGit(ws.cwd, { untracked: "leak/secret.txt\0nested\0gone.ts\0" });
    const { files } = (await readChanges(context, "HEAD", mask))!;
    expect(files.map((file) => file.cut)).toEqual(["not-read", "not-read", "not-read"]);
    expect(JSON.stringify(files)).not.toContain("bí mật");
  });

  it("says so when Git cannot list the changes", async () => {
    const { context } = fakeGit(workspace().cwd, {});
    const failing = {
      ...context,
      runProcess: async (executable: string, args: readonly string[], options: { cwd: string }) =>
        args.includes("diff")
          ? { exitCode: 128, output: "", timedOut: false, durationMs: 1 }
          : await context.runProcess(executable, args, options),
    };
    await expect(readChanges(failing, "HEAD", mask)).rejects.toThrow(/could not read the changes/u);
  });
});
