import { execFileSync } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

import { initializeProject } from "src/commands/init.js";
import { runRepoMapCommand } from "src/commands/repo-map-internal.js";
import { atRefRepoMapInternal } from "src/commands/repo-map-ref.js";
import { resolveRef } from "src/core/repo-map/at-ref.js";
import { refreshRepoMap } from "src/core/repo-map/service.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-repo-map-at-ref-");
const git = (cwd: string, ...args: string[]): string =>
  execFileSync("git", ["-c", "user.email=t@example.com", "-c", "user.name=t", "-c", "core.autocrlf=false", ...args], {
    cwd,
    encoding: "utf8",
  });

async function write(root: string, path: string, text: string): Promise<void> {
  await mkdir(dirname(join(root, path)), { recursive: true });
  await writeFile(join(root, path), text, "utf8");
}

/** A repository whose `other` branch holds a symbol and files that the checked-out branch does not have. */
async function repository(): Promise<string> {
  const root = await temporaryRepository();
  git(root, "init", "-b", "main");
  await initializeProject({ developer: "t", root, yes: true });
  await write(root, "src/a.ts", "export function here(): void {}\n");
  git(root, "add", "src");
  git(root, "commit", "-m", "base");
  git(root, "checkout", "-b", "other");
  await write(root, "src/only.ts", "export function onlyThere(): void {\n  here();\n}\n");
  await write(root, "src/secrets.json", '{ "onlyThere": 1 }\n');
  await write(root, "node_modules/x/index.js", "onlyThere();\n");
  git(root, "add", "-f", "src", "node_modules");
  git(root, "commit", "-m", "other");
  git(root, "checkout", "main");
  await rm(join(root, "node_modules"), { recursive: true, force: true });
  return root;
}

type Refs = { commit: string; references: { path: string; line: number; kind: string }[] };

describe("repo-map at a git ref", () => {
  it("finds a symbol that exists only on the other branch, without the files the map hides", async () => {
    const root = await repository();

    const found = (await runRepoMapCommand(root, { refs: "onlyThere", ref: "other" })) as Refs;

    expect(found.references.map(({ path, line, kind }) => [path, line, kind])).toEqual([
      ["src/only.ts", 1, "declaration"],
    ]);
    expect(found.commit).toMatch(/^[0-9a-f]{7,}$/u);
    await expect(runRepoMapCommand(root, { refs: "nowhere", ref: "other" })).resolves.toMatchObject({
      status: "ready",
      references: [],
    });
  });

  it("outlines a file that only the ref has, from the project or a sub-directory", async () => {
    const root = await repository();

    const outline = await runRepoMapCommand(root, {
      outline: "src/only.ts",
      ref: "other",
      symbol: "onlyThere",
      body: true,
    });

    expect(outline).toMatchObject({ status: "ready", ref: "other", symbols: [{ name: "onlyThere", startLine: 1 }] });
    await expect(runRepoMapCommand(join(root, "src"), { outline: "only.ts", ref: "other" })).resolves.toMatchObject({
      status: "ready",
      target: "src/only.ts",
    });
    for (const [target, status] of [
      ["src/none.ts", "not-found"],
      ["src", "skipped"],
      ["src/secrets.json", "not-found"],
    ] as const)
      await expect(runRepoMapCommand(root, { outline: target, ref: "other" })).resolves.toMatchObject({ status });
  });

  it("leaves the working tree, the index, the branch and the cache as they were", async () => {
    const root = await repository();
    await refreshRepoMap({ root });
    await write(root, "src/later.ts", "export const later = 1;\n");
    const state = async (): Promise<string[]> => [
      git(root, "status", "--porcelain", "--untracked-files=all"),
      git(root, "rev-parse", "--abbrev-ref", "HEAD"),
      (await readFile(join(root, ".git/index"))).toString("base64"),
      await readFile(join(root, ".harnix/cache/repo-map-v1.json"), "utf8"),
    ];
    const before = await state();

    await runRepoMapCommand(root, { refs: "here", ref: "other" });
    await runRepoMapCommand(root, { outline: "src/a.ts", ref: "other" });

    expect(await state()).toEqual(before);
  });

  it("asks for a fetch when the ref is unknown and refuses a ref that looks like an option", async () => {
    const root = await repository();

    await expect(runRepoMapCommand(root, { refs: "here", ref: "origin/ci" })).rejects.toThrow(/git fetch/u);
    await expect(resolveRef(root, "--all")).rejects.toThrow(/--ref/u);
    await expect(atRefRepoMapInternal(root, { refs: "here", ref: "" })).rejects.toThrow(/--ref/u);
  });

  it("refuses the modes that need the map of the working tree", async () => {
    const root = await repository();

    for (const options of [{ query: "x" }, { refs: "here", cached: true }, { refs: "here", path: "src/a.ts" }])
      await expect(runRepoMapCommand(root, { ...options, ref: "other" })).rejects.toThrow(/--ref/u);
  });

  it("says a Git repository is needed outside one", async () => {
    const root = await temporaryRepository();
    await initializeProject({ developer: "t", root, yes: true });

    await expect(runRepoMapCommand(root, { refs: "here", ref: "main" })).rejects.toThrow(/Git repository/u);
  });
});

describe("repo-map at a git ref from a project below the repository root", () => {
  it("lists and reads files by their project-relative paths", async () => {
    const root = await temporaryRepository();
    const project = join(root, "app");
    git(root, "init", "-b", "main");
    await write(root, "app/src/a.ts", "export function inside(): void {}\n");
    await write(root, "outside.ts", "inside();\n");
    await initializeProject({ developer: "t", root: project, yes: true });
    git(root, "add", "app/src", "outside.ts");
    git(root, "commit", "-m", "base");

    const found = (await runRepoMapCommand(project, { refs: "inside", ref: "main" })) as Refs;

    expect(found.references.map(({ path }) => path)).toEqual(["src/a.ts"]);
    await expect(runRepoMapCommand(project, { outline: "src/a.ts", ref: "main" })).resolves.toMatchObject({
      status: "ready",
      symbols: [{ name: "inside" }],
    });
  });
});
