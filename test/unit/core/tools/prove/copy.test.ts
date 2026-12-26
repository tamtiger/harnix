import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { createCopy, linkDirectory, removeStaleCopies, removeTree } from "src/core/tools/prove/copy.js";
import type { ToolContext } from "src/core/tools/types.js";
import { runToolProcess, type ToolProcessRunner } from "src/utils/tool-process.js";

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function project() {
  const base = mkdtempSync(join(tmpdir(), "harnix-copy-"));
  directories.push(base);
  mkdirSync(join(base, "src"));
  mkdirSync(join(base, ".harnix", "tmp"), { recursive: true });
  writeFileSync(join(base, "src", "a.txt"), "a");
  writeFileSync(join(base, ".harnix", "tmp", "scratch.txt"), "scratch");
  return { base, cwd: base, harnixRoot: join(base, ".harnix") };
}
const contextWith = (runProcess: ToolProcessRunner): ToolContext => ({ runProcess }) as unknown as ToolContext;
const listing = (...paths: string[]) =>
  contextWith(() => Promise.resolve({ exitCode: 0, output: paths.join("\0"), timedOut: false, durationMs: 1 }));
/** A process id that has certainly ended. */
const deadPid = (): number =>
  Number(execFileSync(process.execPath, ["-e", "process.stdout.write(String(process.pid))"], { encoding: "utf8" }));

describe("the copy a test is proved in", () => {
  it("holds tracked and new files, never the scratch directory, and names what it could not copy", async () => {
    const source = project();
    execFileSync("git", ["init", "-q"], { cwd: source.base });
    const real = await createCopy(contextWith(runToolProcess), source);
    expect(readFileSync(join(real.root, "src", "a.txt"), "utf8")).toBe("a");
    expect(real).toMatchObject({ files: 1, notCopied: [] });
    expect(existsSync(join(real.root, ".harnix", "tmp"))).toBe(false);

    const odd = await createCopy(listing("src/a.txt", "src", "deleted.txt"), source);
    expect(odd).toMatchObject({ files: 1, notCopied: ["src"] });
  });

  it("does not follow a tracked link that leaves the repository", async () => {
    const source = project();
    const elsewhere = project();
    symlinkSync(elsewhere.base, join(source.base, "out"), "junction");
    expect(await createCopy(listing("out"), source)).toMatchObject({ files: 0, notCopied: ["out"] });
  });

  it("reports a listing Git refused", async () => {
    const refused = contextWith(() => Promise.resolve({ exitCode: 128, output: "", timedOut: false, durationMs: 1 }));
    await expect(createCopy(refused, project())).rejects.toThrow(/could not list/u);
  });

  it("links only an existing directory that is not in the copy", async () => {
    const source = project();
    const copy = await createCopy(listing("src/a.txt"), source);
    await expect(linkDirectory(copy, source, "none")).rejects.toThrow(/existing directory/u);
    await expect(linkDirectory(copy, source, ".")).rejects.toThrow(/repository itself/u);
    await expect(linkDirectory(copy, source, "src")).rejects.toThrow(/already in the copy/u);
  });

  it("deletes links as links, at any depth", async () => {
    const source = project();
    const doomed = join(source.base, "doomed", "deep");
    mkdirSync(doomed, { recursive: true });
    symlinkSync(join(source.base, "src"), join(doomed, "link"), "junction");
    await removeTree(join(source.base, "doomed"));
    expect(existsSync(join(source.base, "doomed"))).toBe(false);
    expect(readFileSync(join(source.base, "src", "a.txt"), "utf8")).toBe("a");
  });

  it("has nothing to do for a directory that is already gone or a project without a scratch directory", async () => {
    const { base } = project();
    await expect(removeTree(join(base, "gone"))).resolves.toBeUndefined();
    expect(await removeStaleCopies(join(base, "other", ".harnix"))).toBe(0);
  });

  it("clears copies whose run is gone or too old, and nothing else in the scratch directory", async () => {
    const { harnixRoot, base } = project();
    const names = [`pt-${deadPid()}-abc123`, `pt-${process.pid}-abc123`, "other"];
    for (const name of names) mkdirSync(join(harnixRoot, "tmp", name));
    symlinkSync(join(base, "src"), join(harnixRoot, "tmp", names[0]!, "node_modules"), "junction");

    expect(await removeStaleCopies(harnixRoot)).toBe(1);
    expect(readdirSync(join(harnixRoot, "tmp")).sort()).toEqual(["other", names[1], "scratch.txt"].sort());
    expect(existsSync(join(base, "src", "a.txt"))).toBe(true);
    expect(await removeStaleCopies(harnixRoot, Date.now() + 3 * 60 * 60 * 1000)).toBe(1);
  });
});
