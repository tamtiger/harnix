import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  csharpTable,
  languageTables,
  rustTable,
  tableForExtension,
} from "src/core/repo-map/tree-sitter/language-tables.js";

describe("language tables", () => {
  it("gives every extension to exactly one grammar", () => {
    const extensions = languageTables.flatMap((table) => table.extensions);
    expect(new Set(extensions).size).toBe(extensions.length);
    for (const table of languageTables) expect(table.grammar).toMatch(/^tree-sitter-[a-z-]+\.wasm$/u);
  });

  it("finds the table of an extension and none for a language without a grammar", () => {
    expect(tableForExtension("cs")).toBe(csharpTable);
    expect(tableForExtension("rs")).toBe(rustTable);
    expect(tableForExtension("ts")).toBeUndefined();
    expect(tableForExtension("py")).toBeUndefined();
  });

  it("ships every grammar through the build and the package check", () => {
    const build = readFileSync("tsdown.config.ts", "utf8");
    const packCheck = readFileSync("scripts/pack-check.mjs", "utf8");
    for (const table of languageTables) {
      expect(build, table.grammar).toContain(table.grammar);
      expect(packCheck, table.grammar).toContain(`package/dist/grammars/${table.grammar}`);
    }
  });

  it("declares at least one callable and one listed scope per grammar", () => {
    for (const table of languageTables) {
      expect(table.callables.length).toBeGreaterThan(0);
      expect(Object.keys(table.symbolScopes).length).toBeGreaterThan(0);
    }
  });
});
