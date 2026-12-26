import { mkdirSync, mkdtempSync, readFileSync, existsSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { applyMutation, revertMutation, swapMutations } from "src/core/tools/prove/mutations.js";
import type { ToolContext } from "src/core/tools/types.js";

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function setup(files: Record<string, string>) {
  const base = mkdtempSync(join(tmpdir(), "harnix-mutations-"));
  directories.push(base);
  mkdirSync(join(base, "copy"));
  for (const [name, content] of Object.entries(files)) writeFileSync(join(base, "copy", name), content);
  const root = join(base, "copy");
  return {
    source: { base, cwd: base, harnixRoot: join(base, ".harnix") },
    copy: { root, cwd: root, files: 0, notCopied: [] },
    read: (name: string) => readFileSync(join(root, name), "utf8"),
  };
}

/** Git answers: the first for ls-tree, the second for cat-file. */
const gitSays = (...answers: { exitCode?: number; output: string }[]): ToolContext =>
  ({
    runProcess: () => Promise.resolve({ exitCode: 0, timedOut: false, durationMs: 1, ...answers.shift()! }),
  }) as unknown as ToolContext;

describe("faults put into the copy", () => {
  it("reverts several files at once and puts them back, a file HEAD lacks included", async () => {
    const { source, copy, read } = setup({ "a.js": "new", "added.js": "added" });
    const context = gitSays({ output: "a.js\0" }, { output: "old" }, { output: "" });
    const mutation = await revertMutation(context, source, copy, ["a.js", "added.js"]);
    expect(mutation.name).toBe("revert a.js, added.js");
    const restore = await applyMutation(copy, mutation);
    expect(read("a.js")).toBe("old");
    expect(existsSync(join(copy.root, "added.js"))).toBe(false);
    await restore();
    expect([read("a.js"), read("added.js")]).toEqual(["new", "added"]);
  });

  it("brings a deleted file back for the run, then deletes it again", async () => {
    const { source, copy, read } = setup({});
    const mutation = await revertMutation(gitSays({ output: "a.js\0" }, { output: "old" }), source, copy, ["a.js"]);
    const restore = await applyMutation(copy, mutation);
    expect(read("a.js")).toBe("old");
    await restore();
    expect(existsSync(join(copy.root, "a.js"))).toBe(false);
  });

  it("refuses a revert without a commit, of a binary file or of an unknown file", async () => {
    const { source, copy } = setup({ "a.js": "new" });
    const revert = (context: ToolContext, file = "a.js") => revertMutation(context, source, copy, [file]);
    await expect(revert(gitSays({ exitCode: 128, output: "" }))).rejects.toThrow(/needs a commit/u);
    await expect(revert(gitSays({ output: "a.js\0" }, { output: "\0bin" }))).rejects.toThrow(/not a text file/u);
    await expect(revert(gitSays({ output: "" }), "none.js")).rejects.toThrow(/neither in HEAD/u);
  });

  it("swaps text in a CRLF file with a find written with plain newlines, and takes $ literally", async () => {
    const { source, copy, read } = setup({ "a.js": "one\r\ntwo\r\nthree\r\n" });
    const [mutation] = await swapMutations(
      source,
      copy,
      JSON.stringify([{ file: "a.js", find: "one\ntwo", replace: "$&\nx" }]),
    );
    await applyMutation(copy, mutation!);
    expect(read("a.js")).toBe("$&\r\nx\r\nthree\r\n");
  });

  it.each([
    ["not json", /not valid JSON/u],
    ["[]", /1 to 20 changes/u],
    ['[{"file":"a.js","find":"x"}]', /needs file, find and replace/u],
    ['[{"file":"a.js","find":"x","replace":"x"}]', /with itself/u],
    ['[{"file":"a.js","find":"x","replace":"y","line":3}]', /unknown field line/u],
    ['[{"file":"a.js","find":"none","replace":"y"}]', /occurs 0 times in a\.js/u],
    ['[{"file":"a.js","find":"dup","replace":"y"}]', /occurs 2 times/u],
    ['[{"file":"b.js","find":"x","replace":"y"}]', /b\.js is not a file/u],
  ])("refuses %s before anything runs", async (text, message) => {
    const { source, copy } = setup({ "a.js": "dup dup" });
    await expect(swapMutations(source, copy, text)).rejects.toThrow(message);
  });
});
