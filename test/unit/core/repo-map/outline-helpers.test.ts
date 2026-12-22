import { describe, expect, it } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createRepoMapOutline } from "src/core/repo-map/outline.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import {
  assertOutlineOptions,
  filterSymbols,
  makeResult,
  makeSymbol,
  stripComments,
} from "src/core/repo-map/outline-helpers.js";

describe("outline helpers", () => {
  it("formats symbols and trims whitespace in signatures", () => {
    const sym = makeSymbol(["TestService", "class", true, 1, 10, "  class   TestService   {  ", "ParentNamespace"]);
    expect(sym).toEqual({
      container: "ParentNamespace",
      endLine: 10,
      exported: true,
      kind: "class",
      name: "TestService",
      signature: "class TestService {",
      startLine: 1,
    });
  });

  it("strips strings, regex literals and line comments", () => {
    expect(stripComments('const x = "hello world"; // inline comment')).toBe('const x = "";');
    expect(stripComments("const r = /\\{test\\}/u;")).toBe('const r "";');
  });

  it("filters symbols by name and container case-insensitively and sorts by startLine", () => {
    const list = [
      makeSymbol(["beta", "function", true, 15, 20, "function beta()"]),
      makeSymbol(["alpha", "function", true, 5, 10, "function alpha()"]),
      makeSymbol(["query", "method", true, 12, 14, "query()", "BillingService"]),
    ];
    expect(filterSymbols(list, "billing")).toEqual([
      makeSymbol(["query", "method", true, 12, 14, "query()", "BillingService"]),
    ]);
    expect(filterSymbols(list, undefined).map((s) => s.name)).toEqual(["alpha", "query", "beta"]);
  });

  it("builds consistent outline result objects", () => {
    const res = makeResult("ready", { limit: 20, target: "src/index.ts" }, [], false, "typescript");
    expect(res).toEqual({
      generator: "harnix",
      language: "typescript",
      limit: 20,
      schemaVersion: 1,
      scope: "project",
      status: "ready",
      symbols: [],
      target: "src/index.ts",
      truncated: false,
    });
  });

  it("validates outline options strictly", () => {
    expect(() => assertOutlineOptions({ limit: 10, target: "src/index.ts" })).not.toThrow();
    expect(() => assertOutlineOptions({ limit: 0, target: "src/index.ts" })).toThrow(/limit must be an integer/u);
    expect(() => assertOutlineOptions({ limit: 10, target: "src\\index.ts" })).toThrow(/exact normalized/u);
    expect(() => assertOutlineOptions({ limit: 10, symbol: "", target: "src/index.ts" })).toThrow(/symbol filter/u);
  });
});

const temporaryRepository = useTemporaryRepositories("harnix-repo-map-outline-hints-");

describe("outline results that say what to do next", () => {
  async function outline(target: string, symbol?: string) {
    const root = await temporaryRepository();
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "src", "a.ts"), "export function one(): void {}\n");
    return createRepoMapOutline({ root, target, limit: 20, ...(symbol === undefined ? {} : { symbol }) });
  }

  it("names the call-site search when the file does not declare the symbol", async () => {
    const result = await outline("src/a.ts", "missing");
    expect(result).toMatchObject({ status: "ready", symbols: [] });
    expect(result.hint).toContain("harnix repo-map --refs missing");
  });

  it("says a directory is not a file", async () => {
    const result = await outline("src");
    expect(result.status).toBe("skipped");
    expect(result.hint).toContain("needs a file");
  });

  it("adds no hint when the symbol or the file has something to show", async () => {
    expect((await outline("src/a.ts", "one")).hint).toBeUndefined();
    expect((await outline("src/a.ts")).hint).toBeUndefined();
  });
});

describe("outline hint for a symbol that is not a name", () => {
  it("does not paste the text into a command", async () => {
    const root = await temporaryRepository();
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "src", "a.ts"), "export const a = 1;\n");
    const result = await createRepoMapOutline({ root, target: "src/a.ts", limit: 20, symbol: "a; rm x" });
    expect(result.hint).toContain("harnix repo-map --refs <name>");
    expect(result.hint).not.toContain("--refs a; rm");
  });
});
