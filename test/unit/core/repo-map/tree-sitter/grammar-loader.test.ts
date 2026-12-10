import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { extractFileSymbols } from "src/core/repo-map/outline.js";
import {
  prepareSymbolExtraction,
  prepareSymbolsForAction,
  resetGrammarLoader,
} from "src/core/repo-map/tree-sitter/grammar-loader.js";
import { hasLoadedParser, resetLoadedParsers } from "src/core/repo-map/tree-sitter/parser-registry.js";
import { extractTreeSymbols } from "src/core/repo-map/tree-sitter/tree-symbols.js";
import { csharpTable } from "src/core/repo-map/tree-sitter/language-tables.js";

type Deps = NonNullable<Parameters<typeof prepareSymbolExtraction>[1]>;
type ParserModule = Awaited<ReturnType<NonNullable<Deps["importParser"]>>>;

const rustSource = "enum E { One }\nimpl A { fn helper(&self) {} }\n";

function fakeModule(load: () => Promise<unknown>, init: () => Promise<void> = () => Promise.resolve()): ParserModule {
  class FakeParser {
    static init = vi.fn(init);
    setLanguage(): this {
      return this;
    }
    parse(): null {
      return null;
    }
    delete(): void {}
  }
  return { Parser: FakeParser, Language: { load: vi.fn(load) } } as unknown as ParserModule;
}

beforeEach(() => {
  resetLoadedParsers();
  resetGrammarLoader();
});
afterEach(() => {
  resetLoadedParsers();
  resetGrammarLoader();
});

describe("grammar loader fallback", () => {
  it("keeps the regex extractor when web-tree-sitter cannot be imported", async () => {
    const importParser = vi.fn(() => Promise.reject(new Error("missing module")));
    await expect(prepareSymbolExtraction(["rs"], { importParser })).resolves.toBeUndefined();
    expect(hasLoadedParser("rs")).toBe(false);
    expect(extractFileSymbols(rustSource, "rs").map((s) => s.name)).toEqual(["E"]);
  });

  it("keeps the regex extractor when the module initialization fails", async () => {
    const module = fakeModule(
      () => Promise.resolve({}),
      () => Promise.reject(new Error("init failed")),
    );
    await prepareSymbolExtraction(["rs"], {
      importParser: () => Promise.resolve(module),
      readGrammar: () => Promise.resolve(new Uint8Array()),
    });
    expect(hasLoadedParser("rs")).toBe(false);
  });

  it("keeps the regex extractor when the grammar file is missing, and does not retry it", async () => {
    const module = fakeModule(() => Promise.resolve({}));
    const readGrammar = vi.fn(() => Promise.reject(new Error("ENOENT")));
    const deps = { importParser: () => Promise.resolve(module), readGrammar, grammarDir: "unused" };
    await prepareSymbolExtraction(["rs"], deps);
    await prepareSymbolExtraction(["rs"], deps);
    expect(readGrammar).toHaveBeenCalledTimes(1);
    expect(extractFileSymbols(rustSource, "rs").map((s) => s.name)).toEqual(["E"]);
  });

  it("keeps the regex extractor when the grammar fails to load", async () => {
    const module = fakeModule(() => Promise.reject(new Error("bad wasm")));
    await prepareSymbolExtraction(["rs"], {
      importParser: () => Promise.resolve(module),
      readGrammar: () => Promise.resolve(new Uint8Array([1, 2, 3])),
    });
    expect(hasLoadedParser("rs")).toBe(false);
  });

  it("initializes once and loads each grammar once across calls", async () => {
    const module = fakeModule(() => Promise.resolve({}));
    const importParser = vi.fn(() => Promise.resolve(module));
    const deps = { importParser, readGrammar: () => Promise.resolve(new Uint8Array()) };
    await prepareSymbolExtraction(["rs"], deps);
    await prepareSymbolExtraction(["cs", "rs"], deps);
    expect(importParser).toHaveBeenCalledTimes(1);
    expect(module.Language.load).toHaveBeenCalledTimes(2);
    expect(hasLoadedParser("cs") && hasLoadedParser("rs")).toBe(true);
  });

  it("does not import web-tree-sitter for an extension without a grammar", async () => {
    const importParser = vi.fn(() => Promise.reject(new Error("must not run")));
    await prepareSymbolExtraction(["ts", "py", "md"], { importParser });
    expect(importParser).not.toHaveBeenCalled();
  });

  it("prepares only the grammar of an outlined path and every grammar for a name or a search", async () => {
    const module = fakeModule(() => Promise.resolve({}));
    const readGrammar = vi.fn<(path: string) => Promise<Uint8Array>>(() => Promise.resolve(new Uint8Array()));
    const deps = { importParser: () => Promise.resolve(module), readGrammar, grammarDir: "grammars" };
    await prepareSymbolsForAction({ outline: "src/lib.rs" }, deps);
    expect(readGrammar.mock.calls.map(([path]) => path.replaceAll("\\", "/"))).toEqual([
      "grammars/tree-sitter-rust.wasm",
    ]);
    await prepareSymbolsForAction({ outline: "Billing" }, deps);
    await prepareSymbolsForAction({ refs: "helper" }, deps);
    expect(hasLoadedParser("cs") && hasLoadedParser("rs")).toBe(true);
    expect(readGrammar).toHaveBeenCalledTimes(2);
  });

  it("prepares nothing for an action that never reads symbols", async () => {
    const importParser = vi.fn(() => Promise.reject(new Error("must not run")));
    await prepareSymbolsForAction({}, { importParser });
    await prepareSymbolsForAction({ outline: "src/app.ts" }, { importParser });
    expect(importParser).not.toHaveBeenCalled();
  });

  it("falls back to the regex extractor when the parser returns no tree", async () => {
    const module = fakeModule(() => Promise.resolve({}));
    await prepareSymbolExtraction(["rs"], {
      importParser: () => Promise.resolve(module),
      readGrammar: () => Promise.resolve(new Uint8Array()),
    });
    expect(hasLoadedParser("rs")).toBe(true);
    expect(extractFileSymbols(rustSource, "rs").map((s) => s.name)).toEqual(["E"]);
  });

  it("returns undefined for a parser that yields no tree", () => {
    const parser = { parse: () => null } as unknown as Parameters<typeof extractTreeSymbols>[0];
    expect(extractTreeSymbols(parser, csharpTable, "class A {}")).toBeUndefined();
  });
});

const actionGrammarDir = join(process.cwd(), "node_modules", "@vscode", "tree-sitter-wasm", "wasm");

const actionDeps = { grammarDir: actionGrammarDir };

describe("grammars prepared for a repo-map action", () => {
  it("loads the grammar of the target of --tests and of --impact", async () => {
    await prepareSymbolsForAction({ tests: "src/Billing.cs" }, actionDeps);
    expect([hasLoadedParser("cs"), hasLoadedParser("rs")]).toEqual([true, false]);
    await prepareSymbolsForAction({ impact: "src/lib.rs" }, actionDeps);
    expect(hasLoadedParser("rs")).toBe(true);
  });

  it("loads every grammar for a type name, with or without dots in it", async () => {
    await prepareSymbolsForAction({ outline: "Billing.Service" }, actionDeps);
    expect([hasLoadedParser("cs"), hasLoadedParser("rs")]).toEqual([true, true]);
  });

  it("loads only the grammar of a path with a dot in a directory name", async () => {
    await prepareSymbolsForAction({ outline: "src/Billing.Service/Invoice.cs" }, actionDeps);
    expect([hasLoadedParser("cs"), hasLoadedParser("rs")]).toEqual([true, false]);
  });

  it("reads a backslash path like a slash path on every host", async () => {
    await prepareSymbolsForAction({ outline: String.raw`src.v2\Billing\Invoice.cs` }, actionDeps);
    expect([hasLoadedParser("cs"), hasLoadedParser("rs")]).toEqual([true, false]);
  });

  it("loads nothing for a path of a language without a grammar", async () => {
    await prepareSymbolsForAction({ outline: "src/app.ts" }, actionDeps);
    expect([hasLoadedParser("cs"), hasLoadedParser("rs")]).toEqual([false, false]);
  });
});
