import { afterEach, describe, expect, it, vi } from "vitest";

import { csharpTable } from "src/core/repo-map/tree-sitter/language-tables.js";
import {
  getLoadedParser,
  hasLoadedParser,
  registerParser,
  resetLoadedParsers,
} from "src/core/repo-map/tree-sitter/parser-registry.js";

afterEach(() => resetLoadedParsers());

describe("parser registry", () => {
  it("returns a registered parser by extension and nothing for an unknown one", () => {
    const parser = { delete: vi.fn() } as unknown as Parameters<typeof registerParser>[1]["parser"];
    registerParser(["cs", "csx"], { parser, table: csharpTable });
    expect(getLoadedParser("cs")?.parser).toBe(parser);
    expect(hasLoadedParser("csx")).toBe(true);
    expect(getLoadedParser("rs")).toBeUndefined();
  });

  it("frees each parser once on reset even when it serves several extensions", () => {
    const remove = vi.fn();
    const parser = { delete: remove } as unknown as Parameters<typeof registerParser>[1]["parser"];
    registerParser(["cs", "csx"], { parser, table: csharpTable });
    resetLoadedParsers();
    expect(remove).toHaveBeenCalledTimes(1);
    expect(hasLoadedParser("cs")).toBe(false);
  });
});
