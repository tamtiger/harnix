import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { extractFileSymbols, type RepoMapSymbolOutlineV1 } from "src/core/repo-map/outline.js";
import { csharpBraceProfile, extractBraceLanguageSymbols } from "src/core/repo-map/outline-brace.js";
import { prepareSymbolExtraction, resetGrammarLoader } from "src/core/repo-map/tree-sitter/grammar-loader.js";
import { resetLoadedParsers } from "src/core/repo-map/tree-sitter/parser-registry.js";

const grammarDir = join(process.cwd(), "node_modules", "@vscode", "tree-sitter-wasm", "wasm");

function show(symbols: readonly RepoMapSymbolOutlineV1[]): string[] {
  return symbols.map((s) => `${s.container ?? ""}.${s.name}:${s.kind}:${s.startLine}-${s.endLine}:${s.exported}`);
}

const rustSource = [
  "pub struct A { x: i32 }",
  "enum E { One }",
  "pub trait T {",
  "    fn t(&self);",
  "}",
  "impl A {",
  "    pub fn new() -> Self { A { x: 1 } }",
  "    fn helper(&self) {}",
  "}",
  "impl T for A { fn t(&self) {} }",
  "pub fn free() {}",
  "mod m { pub fn inner() {} }",
  "pub type Id = u32;",
  "impl<K> Wrapper<K> { fn get(&self) {} }",
].join("\n");

const csSource = [
  "namespace Billing.Core;",
  "",
  "[ApiController]",
  "public static class Helpers",
  "{",
  "    public static int Add(int a, int b) => a + b;",
  "}",
  "",
  "public class Outer",
  "{",
  "    public class Inner",
  "    {",
  "        public void InnerMethod() { }",
  "    }",
  "",
  "    public Outer(int x) { }",
  "",
  "    public void Wrapped(",
  "        int a,",
  "        string b)",
  "    {",
  "    }",
  "",
  "    void IDisposable.Dispose() { }",
  "}",
  "",
  "public interface IRepo",
  "{",
  "    Task<Order> Find(int id, CancellationToken ct);",
  "}",
  "",
  "public record Order(int Id);",
  "private enum Mode { A, B }",
].join("\n");

beforeAll(async () => {
  // Files of a worker share this module state (isolate: false), so start from a loader no other file touched.
  resetLoadedParsers();
  resetGrammarLoader();
  await prepareSymbolExtraction(["cs", "rs"], { grammarDir });
});
afterAll(() => {
  resetLoadedParsers();
  resetGrammarLoader();
});

describe("tree-sitter symbol extraction", () => {
  it("reads Rust structs, enums, traits, impl members, modules and aliases", () => {
    expect(show(extractFileSymbols(rustSource, "rs"))).toEqual([
      ".A:struct:1-1:true",
      ".E:enum:2-2:false",
      ".T:interface:3-5:true",
      "T.t:method:4-4:false",
      "A.new:method:7-7:true",
      "A.helper:method:8-8:false",
      "A.t:method:10-10:false",
      ".free:function:11-11:true",
      ".m:namespace:12-12:false",
      ".inner:function:12-12:true",
      ".Id:type:13-13:true",
      "Wrapper.get:method:14-14:false",
    ]);
  });

  it("reads C# types, nested types, constructors, multi-line signatures and explicit interface methods", () => {
    const names = show(extractFileSymbols(csSource, "cs"));
    expect(names).toEqual(
      expect.arrayContaining([
        ".Helpers:class:4-7:true",
        "Helpers.Add:method:6-6:true",
        ".Outer:class:9-25:true",
        ".Inner:class:11-14:true",
        "Inner.InnerMethod:method:13-13:true",
        "Outer.Outer:method:16-16:true",
        "Outer.Wrapped:method:18-22:true",
        "Outer.Dispose:method:24-24:false",
        ".IRepo:interface:27-30:true",
        "IRepo.Find:method:29-29:false",
        ".Order:record:32-32:true",
        ".Mode:enum:33-33:false",
      ]),
    );
  });

  it("keeps the signature to the declaration line, without the attributes above it", () => {
    const helpers = extractFileSymbols(csSource, "cs").find((s) => s.name === "Helpers");
    expect(helpers?.signature).toBe("public static class Helpers");
  });

  it.each([
    ["cs", csSource, (lines: string[]) => extractBraceLanguageSymbols(lines, csharpBraceProfile)],
    ["rs", rustSource, (lines: string[]) => extractBraceLanguageSymbols(lines)],
  ] as const)(
    "finds every symbol the regex finds for %s with the same name, kind and start line",
    (ext, src, regex) => {
      const fromTree = new Set(extractFileSymbols(src, ext).map((s) => `${s.name}:${s.kind}:${s.startLine}`));
      for (const symbol of regex(src.split("\n"))) {
        expect(fromTree, `${symbol.name}:${symbol.kind}:${symbol.startLine}`).toContain(
          `${symbol.name}:${symbol.kind}:${symbol.startLine}`,
        );
      }
    },
  );

  it("leaves a line that looks like a secret out of the symbols", () => {
    // harnix-secret-waiver: deliberate fake credential, the case under test
    const source =
      'public class Keys\n{\n    public string password_token = "abcdefghijk1234";\n    public void Ok() { }\n}';
    expect(show(extractFileSymbols(source, "cs"))).toEqual([".Keys:class:1-5:true", "Keys.Ok:method:4-4:true"]);
  });
});

const namesOf = (source: string, extension = "cs"): string[] =>
  extractFileSymbols(source, extension).map((symbol) => symbol.name);

describe("C# conditional compilation", () => {
  it("keeps members inside #if, #elif and #else blocks", () => {
    const source = [
      "class A",
      "{",
      "#if DEBUG",
      "    void InDebug() { }",
      "#elif TRACE",
      "    void InTrace() { }",
      "#else",
      "    void InElse() { }",
      "#endif",
      "    void Always() { }",
      "}",
    ].join("\n");
    expect(namesOf(source)).toEqual(["A", "InDebug", "InTrace", "InElse", "Always"]);
  });

  it("keeps a type and a namespace wrapped by #if at file level", () => {
    const source = ["#if NET8_0", "namespace Billing", "{", "    class Invoice { void Pay() { } }", "}", "#endif"].join(
      "\n",
    );
    expect(namesOf(source)).toEqual(["Billing", "Invoice", "Pay"]);
  });
});

describe("a syntax tree with errors", () => {
  const broken = "class A { void M( { } public void N() {} }";

  it("falls back to the regex extractor instead of returning a partial tree result", () => {
    expect(extractFileSymbols(broken, "cs")).toEqual(
      extractBraceLanguageSymbols(broken.split("\n"), csharpBraceProfile),
    );
  });

  it("still uses the tree for a file that parses cleanly", () => {
    expect(namesOf("class A { void IDisposable.Dispose() { } }")).toEqual(["A", "Dispose"]);
  });
});

describe("Rust statics and unions", () => {
  it("reads a static item and a union like the regex fallback names them", () => {
    const names = extractFileSymbols("pub static LIMIT: u8 = 1;\nunion U { a: u8 }\n", "rs").map(
      (symbol) => symbol.name,
    );

    expect(names).toEqual(["LIMIT", "U"]);
  });
});
