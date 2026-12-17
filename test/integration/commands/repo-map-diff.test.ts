import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { initializeProject } from "src/commands/init.js";
import { readsProjectMap, runDiffAction } from "src/commands/repo-map-diff.js";
import { runRepoMapCommand } from "src/commands/repo-map-internal.js";
import { refreshRepoMap } from "src/core/repo-map/service.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-repo-map-diff-");
const git = (cwd: string, ...args: string[]): string =>
  execFileSync("git", ["-c", "user.email=t@example.com", "-c", "user.name=t", "-c", "core.autocrlf=false", ...args], {
    cwd,
    encoding: "utf8",
  });

async function fixture(): Promise<string> {
  const root = await temporaryRepository();
  git(root, "init", "-q", "-b", "main");
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(join(root, "src", "dep.ts"), "export const dependency = true;\n");
  await writeFile(
    join(root, "src", "billing.ts"),
    "import './dep';\nexport function bill(id: string) {\n  return id;\n}\n",
  );
  await initializeProject({ developer: "tam", root, yes: true });
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "base");
  await refreshRepoMap({ root });
  return root;
}

describe("repo-map --context and --changed", () => {
  it("answers --context with one result, ten entries by default and a compact form on request", async () => {
    const root = await fixture();
    const full = (await runRepoMapCommand(root, { context: "src/billing.ts" })) as Record<string, unknown>;
    expect(full).toMatchObject({ status: "ready", target: "src/billing.ts", limit: 10, depth: 2 });
    const compact = (await runRepoMapCommand(root, { context: "src/billing.ts", format: "compact" })) as {
      outline: { symbols: string[] };
    };
    expect(compact.outline.symbols).toEqual(["bill function 2-4"]);
  });

  it("answers an unknown --context path with not-found and the nearest mapped paths", async () => {
    const root = await fixture();
    const result = await runRepoMapCommand(root, { context: "billing.ts" });
    expect(result).toMatchObject({ status: "not-found", suggestions: ["src/billing.ts"] });
  });

  it("lists --changed files of the working tree with the touched symbol and pages with --limit and --offset", async () => {
    const root = await fixture();
    await writeFile(
      join(root, "src", "billing.ts"),
      "import './dep';\nexport function bill(id: string) {\n  return `${id}!`;\n}\n",
    );
    await writeFile(join(root, "src", "extra.ts"), "export const extra = 1;\n");
    git(root, "add", "-A");
    const result = (await runRepoMapCommand(root, { changed: "HEAD", limit: "1" })) as {
      files: { path: string; affected: { name: string }[] }[];
      nextOffset: number;
      total: number;
    };
    expect(result.total).toBe(2);
    expect(result.files.map((file) => file.path)).toEqual(["src/billing.ts"]);
    expect(result.files[0]?.affected.map((symbol) => symbol.name)).toEqual(["bill"]);
    const next = (await runRepoMapCommand(root, {
      changed: "HEAD",
      limit: "1",
      offset: String(result.nextOffset),
    })) as {
      files: { path: string }[];
    };
    expect(next.files.map((file) => file.path)).toEqual(["src/extra.ts"]);
  });

  it("rejects an unusable ref and a ref git does not know with a hint, and combines with no other mode", async () => {
    const root = await fixture();
    await expect(runRepoMapCommand(root, { changed: "--output=/tmp/x" })).rejects.toThrow(/Gợi ý: harnix repo-map/u);
    await expect(runRepoMapCommand(root, { changed: "no-such-ref" })).rejects.toThrow(/could not compare/u);
    await expect(runRepoMapCommand(root, { changed: "HEAD", query: "bill" })).rejects.toThrow(/at most one of/u);
    await expect(runRepoMapCommand(root, { context: "src/billing.ts", changed: "HEAD" })).rejects.toThrow(
      /at most one of/u,
    );
    await expect(runRepoMapCommand(root, { context: "src/billing.ts", limit: "21" })).rejects.toThrow(/--limit/u);
    await expect(runRepoMapCommand(root, { outline: "src/billing.ts", depth: "2" })).rejects.toThrow(
      /--depth requires repo-map --impact or --context/u,
    );
  });

  it("leaves every other mode alone and keeps the outline format of --query", async () => {
    const root = await fixture();
    expect(await runDiffAction(root, { query: "bill", format: "outline" })).toBeUndefined();
    expect(readsProjectMap({ query: "bill" })).toBe(true);
    expect(readsProjectMap({ context: "a" })).toBe(true);
    expect(readsProjectMap({ changed: "HEAD" })).toBe(true);
    expect(readsProjectMap({ changed: "HEAD", workspace: true })).toBe(false);
    expect(readsProjectMap({ events: true })).toBe(false);
    expect(await runRepoMapCommand(root, { query: "bill", format: "outline" })).toMatchObject({ format: "outline" });
  });
});
