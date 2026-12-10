import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { runCli } from "src/cli-program.js";
import { runRepoMapCommand } from "src/commands/repo-map-internal.js";
import { initializeProject } from "src/commands/init.js";
import { resetGrammarLoader } from "src/core/repo-map/tree-sitter/grammar-loader.js";
import { hasLoadedParser, resetLoadedParsers } from "src/core/repo-map/tree-sitter/parser-registry.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const grammarDir = join(process.cwd(), "node_modules", "@vscode", "tree-sitter-wasm", "wasm");

interface OutlineOutput {
  readonly symbols: readonly { readonly name: string; readonly container?: string }[];
}

const temporaryRepository = useTemporaryRepositories("harnix-repo-map-tree-sitter-");
const originalCwd = process.cwd();

beforeEach(() => {
  resetLoadedParsers();
  resetGrammarLoader();
});
afterEach(() => {
  process.chdir(originalCwd);
  resetLoadedParsers();
  resetGrammarLoader();
  vi.restoreAllMocks();
});

async function repositoryWithSources(): Promise<string> {
  const root = await temporaryRepository();
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(join(root, "src", "Billing.cs"), "public class Billing\n{\n    void IDisposable.Dispose() { }\n}\n");
  await initializeProject({ developer: "tam", root, yes: true });
  // Written after init: project init cannot yet record a Rust repository (its config schema lacks the language).
  await writeFile(join(root, "src", "lib.rs"), "pub struct A;\nimpl A {\n    pub fn helper(&self) {}\n}\n");
  return root;
}

const names = (result: unknown): string[] => (result as OutlineOutput).symbols.map((s) => s.name);

describe.sequential("repo-map outline with the tree-sitter layer", () => {
  it("reads Rust functions that the regex extractor cannot see", async () => {
    const root = await repositoryWithSources();
    const result = (await runRepoMapCommand(root, { outline: "src/lib.rs" }, { grammarDir })) as OutlineOutput;
    expect(result.symbols.map((s) => `${s.container ?? ""}.${s.name}`)).toEqual([".A", "A.helper"]);
  });

  it("reads C# members the regex extractor misses", async () => {
    const root = await repositoryWithSources();
    expect(names(await runRepoMapCommand(root, { outline: "src/Billing.cs" }, { grammarDir }))).toEqual([
      "Billing",
      "Dispose",
    ]);
  });

  it.each([["tests"], ["impact"]] as const)("prepares the grammar of the target of --%s", async (option) => {
    const root = await repositoryWithSources();
    await runRepoMapCommand(root, { [option]: "src/Billing.cs" }, { grammarDir });
    expect(hasLoadedParser("cs")).toBe(true);
  });

  it("answers with the regex symbols and exit code 0 when no grammar can be found", async () => {
    const root = await repositoryWithSources();
    process.chdir(root);
    const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    await expect(runCli(["node", "harnix", "repo-map", "--outline", "src/Billing.cs"])).resolves.toBe(0);
    const output = JSON.parse(stdout.mock.calls.map((c) => String(c[0])).join("")) as OutlineOutput;
    expect(output.symbols.map((s) => s.name)).toEqual(["Billing"]);
  });
});
