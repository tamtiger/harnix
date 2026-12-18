import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { initializeProject } from "src/commands/init.js";
import { parseChangeRange } from "src/core/repo-map/changed-parse.js";
import { compactChanged, repoMapChanged, type RepoMapGitRunner } from "src/core/repo-map/changed.js";
import { refreshRepoMap } from "src/core/repo-map/service.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-repo-map-changed-");

function fake(outputs: { names?: string; numbers?: string; patch?: string; show?: string }): {
  run: RepoMapGitRunner;
  calls: string[][];
} {
  const calls: string[][] = [];
  const run: RepoMapGitRunner = async (_cwd, args) => {
    calls.push([...args]);
    if (args[0] === "show") return outputs.show ?? "";
    if (args.includes("--name-status")) return outputs.names ?? "";
    if (args.includes("--numstat")) return outputs.numbers ?? "";
    return outputs.patch ?? "";
  };
  return { run, calls };
}

const GIT_CONFIG = [
  "-c",
  "user.email=t@example.com",
  "-c",
  "user.name=t",
  "-c",
  "core.autocrlf=false",
  "-c",
  "core.safecrlf=false",
];
const git = (cwd: string, ...args: string[]): string =>
  execFileSync("git", [...GIT_CONFIG, ...args], { cwd, encoding: "utf8" });

describe("repoMapChanged with a fake git", () => {
  it("passes refs as plain arguments, ends them with -- and never uses a shell string", async () => {
    const { run, calls } = fake({});
    await repoMapChanged({ root: "/r", range: parseChangeRange("origin/production..HEAD"), limit: 20, git: run });
    expect(calls).toHaveLength(3);
    for (const args of calls) {
      expect(args.slice(-3)).toEqual(["origin/production", "HEAD", "--"]);
      expect(args).toContain("--relative");
    }
  });

  it("reports status, line counts, pages of the limit and the next offset", async () => {
    const names = ["A", "src/a.ts", "M", "src/b.ts", "D", "src/c.ts"].join("\0") + "\0";
    const numbers = "5\t0\tsrc/a.ts\0" + "2\t1\tsrc/b.ts\0" + "0\t9\tsrc/c.ts\0";
    const { run } = fake({ names, numbers, show: "export function one() {}\n", patch: "" });
    const range = parseChangeRange("main..HEAD");
    const first = await repoMapChanged({ root: "/r", range, limit: 2, git: run });
    expect(first).toMatchObject({ total: 3, truncated: true, nextOffset: 2, headSource: "git" });
    expect(first.files.map((file) => `${file.status} ${file.path} +${file.added}/-${file.deleted}`)).toEqual([
      "A src/a.ts +5/-0",
      "M src/b.ts +2/-1",
    ]);
    const second = await repoMapChanged({ root: "/r", range, limit: 2, offset: 2, git: run });
    expect(second.files[0]).toMatchObject({ path: "src/c.ts", status: "D", note: "deleted" });
    expect(second.truncated).toBe(false);
    expect(second.nextOffset).toBeUndefined();
  });

  it("reads symbols from git show of the head and keeps the cache out of a ref comparison", async () => {
    const source = "export function first() {\n  return 1;\n}\nexport function second() {\n  return 2;\n}\n";
    const patch = "--- a/src/a.ts\n+++ b/src/a.ts\n@@ -5 +5 @@\n";
    const { run, calls } = fake({ names: "M\0src/a.ts\0", numbers: "1\t1\tsrc/a.ts\0", show: source, patch });
    const result = await repoMapChanged({ root: "/r", range: parseChangeRange("main..HEAD"), limit: 20, git: run });
    expect(calls.some((args) => args[0] === "show" && args[1] === "HEAD:./src/a.ts")).toBe(true);
    expect(result.files[0]?.affected?.map((symbol) => symbol.name)).toEqual(["second"]);
    expect(result.files[0]).not.toHaveProperty("dependents");
  });

  it("marks binary and oversized files instead of reading them and flags a cut diff", async () => {
    const big = "x".repeat(256 * 1024 + 1);
    const { run } = fake({
      names: "M\0logo.png\0M\0big.ts\0",
      numbers: "-\t-\tlogo.png\0" + "1\t1\tbig.ts\0",
      show: big,
      patch: "x".repeat(1024 * 1024 + 5),
    });
    const result = await repoMapChanged({ root: "/r", range: parseChangeRange("a..b"), limit: 20, git: run });
    expect(result.files.map((file) => file.note)).toEqual(["too-large", "binary"]);
    expect(result.outputTruncated).toBe(true);
  });

  it("says patch-truncated, not unreadable, for a file whose hunks lie past the cut", async () => {
    const { run } = fake({
      names: "M\0a.ts\0",
      numbers: "1\t1\ta.ts\0",
      show: "export const a = 1;\n",
      patch: "x".repeat(1024 * 1024 + 5),
    });
    const result = await repoMapChanged({ root: "/r", range: parseChangeRange("a..b"), limit: 20, git: run });
    expect(result.files[0]?.note).toBe("patch-truncated");
  });

  it.each([
    [Object.assign(new Error("maxBuffer exceeded"), { code: "ERR_CHILD_PROCESS_STDIO_MAXBUFFER" }), /too large/u],
    [Object.assign(new Error("fatal: not a git repository"), { code: 128 }), /needs a Git repository/u],
    [Object.assign(new Error("timed out"), { killed: true }), /longer than 10 seconds/u],
    [Object.assign(new Error("fatal: bad revision 'nope'"), { code: 128 }), /could not compare these refs/u],
  ])("turns a git failure into a one-line error with a hint and no path", async (failure, message) => {
    const run: RepoMapGitRunner = () => Promise.reject(failure);
    const error = await repoMapChanged({ root: "/secret/root", range: { base: "nope" }, limit: 20, git: run }).then(
      () => undefined,
      (caught: unknown) => caught as Error,
    );
    expect(error?.message).toMatch(message);
    expect(error?.message).toContain("Gợi ý:");
    expect(error?.message).not.toContain("/secret/root");
  });

  it("formats each file as one short string", async () => {
    const { run } = fake({
      names: "M\0src/a.ts\0",
      numbers: "1\t1\tsrc/a.ts\0",
      show: "export function second() {}\n",
      patch: "--- a/src/a.ts\n+++ b/src/a.ts\n@@ -1 +1 @@\n",
    });
    const result = await repoMapChanged({ root: "/r", range: parseChangeRange("a..b"), limit: 20, git: run });
    expect(compactChanged(result)).toMatchObject({ format: "compact", files: ["M src/a.ts +1/-1 [second]"] });
  });
});

describe("repoMapChanged with a real git repository", () => {
  async function repository(): Promise<string> {
    const root = await temporaryRepository();
    git(root, "init", "-q", "-b", "main");
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "src", "billing.ts"),
      "export function bill(id: string) {\n  return id;\n}\n\nexport function refund(id: string) {\n  return id;\n}\n",
    );
    await writeFile(join(root, "src", "api.ts"), "import './billing';\nexport const api = true;\n");
    await writeFile(join(root, "src", "gone.ts"), "export const gone = 1;\n");
    await initializeProject({ developer: "tam", root, yes: true });
    git(root, "add", "-A");
    git(root, "commit", "-q", "-m", "base");
    return root;
  }

  it("names the symbol a working-tree edit touches, with its importers, and handles delete and add", async () => {
    const root = await repository();
    await writeFile(
      join(root, "src", "billing.ts"),
      "export function bill(id: string) {\n  return id;\n}\n\nexport function refund(id: string) {\n  return `refund-${id}`;\n}\n",
    );
    git(root, "rm", "-q", "src/gone.ts");
    await writeFile(join(root, "src", "added.ts"), "export const added = 1;\n");
    git(root, "add", "-A");
    await refreshRepoMap({ root });
    const result = await repoMapChanged({ root, range: { base: "HEAD" }, limit: 20 });
    const byPath = new Map(result.files.map((file) => [file.path, file]));
    expect(result.headSource).toBe("working-tree");
    expect(byPath.get("src/billing.ts")?.affected?.map((symbol) => symbol.name)).toEqual(["refund"]);
    expect(byPath.get("src/billing.ts")?.dependents).toContain("src/api.ts");
    expect(byPath.get("src/gone.ts")).toMatchObject({ status: "D", note: "deleted" });
    expect(byPath.get("src/added.ts")?.affected?.map((symbol) => symbol.name)).toEqual(["added"]);
  });

  it("lists a file Git does not track yet, with all its symbols, and skips ignored files", async () => {
    const root = await repository();
    await writeFile(join(root, "src", "fresh.ts"), "export const one = 1;\nexport function two() {\n  return 2;\n}\n");
    await writeFile(join(root, ".gitignore"), "ignored.ts\n");
    await writeFile(join(root, "ignored.ts"), "export const ignored = 1;\n");
    const result = await repoMapChanged({ root, range: { base: "HEAD" }, limit: 20 });
    const byPath = new Map(result.files.map((file) => [file.path, file]));
    expect(byPath.get("src/fresh.ts")).toMatchObject({ status: "?" });
    expect(byPath.get("src/fresh.ts")?.affected?.map((symbol) => symbol.name)).toEqual(["one", "two"]);
    expect(byPath.has("ignored.ts")).toBe(false);
    const between = await repoMapChanged({ root, range: { base: "HEAD", head: "HEAD" }, limit: 20 });
    expect(between.files).toEqual([]);
  });

  it("compares two commits from the content of the head, not the working tree", async () => {
    const root = await repository();
    await writeFile(
      join(root, "src", "billing.ts"),
      "export function bill(id: string) {\n  return id + '!';\n}\n\nexport function refund(id: string) {\n  return id;\n}\n",
    );
    git(root, "commit", "-q", "-am", "change bill");
    await writeFile(join(root, "src", "billing.ts"), "// dirty working tree only\n");
    const result = await repoMapChanged({ root, range: parseChangeRange("HEAD~1..HEAD"), limit: 20 });
    expect(result.headSource).toBe("git");
    expect(result.files).toHaveLength(1);
    expect(result.files[0]?.affected?.map((symbol) => symbol.name)).toEqual(["bill"]);
  });

  it("fails with a hint for a ref that does not exist", async () => {
    const root = await repository();
    await expect(repoMapChanged({ root, range: parseChangeRange("no-such-branch"), limit: 20 })).rejects.toThrow(
      /could not compare these refs/u,
    );
  });
});
