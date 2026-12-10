import { describe, expect, it } from "vitest";

import { extractFileSymbols } from "src/core/repo-map/outline.js";
import type { RepoMapSymbolOutlineV1 } from "src/core/repo-map/outline.js";

function show(symbols: readonly RepoMapSymbolOutlineV1[]): string[] {
  return symbols.map((s) => `${s.container ?? ""}.${s.name}:${s.kind}:${s.startLine}-${s.endLine}:${s.exported}`);
}

const csSource = [
  "namespace Billing.Core;",
  "",
  "[ApiController]",
  "public static class Helpers",
  "{",
  "    public static int Add(int a, int b) => a + b;",
  "}",
  "",
  "private sealed class Hidden { }",
  "",
  "internal static partial class Parts",
  "{",
  "    public void One() { }",
  "}",
  "",
  "public sealed partial class Both { }",
  "",
  "private enum Mode { A, B }",
  "",
  "public class Outer",
  "{",
  "    public class Inner",
  "    {",
  "        public void InnerMethod() { }",
  "    }",
  "",
  "    public Task<Dictionary<string, int>> Load(CancellationToken ct)",
  "    {",
  "        return null;",
  "    }",
  "",
  "    public void Wrapped(",
  "        int a,",
  "        string b)",
  "    {",
  "    }",
  "",
  "    public T Pick<T>(T x) where T : class",
  "    {",
  "        return x;",
  "    }",
  "",
  "    public string Name(string s) => s;",
  "}",
  "",
  "public interface IRepo",
  "{",
  "    Task<Order> Find(int id, CancellationToken ct);",
  "    void Save(Order o);",
  "}",
].join("\n");

describe("C# brace extraction", () => {
  it("reads types with any modifier combination, nested types and bodiless or expression-bodied methods", () => {
    expect(show(extractFileSymbols(csSource, "cs"))).toEqual([
      ".Billing.Core:namespace:1-1:false",
      ".Helpers:class:4-7:true",
      "Helpers.Add:method:6-6:true",
      ".Hidden:class:9-9:false",
      ".Parts:class:11-14:false",
      "Parts.One:method:13-13:true",
      ".Both:class:16-16:true",
      ".Mode:enum:18-18:false",
      ".Outer:class:20-44:true",
      ".Inner:class:22-25:true",
      "Inner.InnerMethod:method:24-24:true",
      "Outer.Load:method:27-30:true",
      "Outer.Wrapped:method:32-36:true",
      "Outer.Pick:method:38-41:true",
      "Outer.Name:method:43-43:true",
      ".IRepo:interface:46-50:true",
      "IRepo.Find:method:48-48:false",
      "IRepo.Save:method:49-49:false",
    ]);
  });

  it("keeps braces and parentheses inside strings and comments from breaking the scope", () => {
    const source = [
      "public class Tricky",
      "{",
      "    // fake( { method",
      '    private string s = "a { ( b";',
      "    public void Real() { }",
      "}",
    ].join("\n");
    expect(show(extractFileSymbols(source, "cs"))).toEqual([".Tricky:class:1-6:true", "Tricky.Real:method:5-5:true"]);
  });

  it("scans a 20,000-character line in linear time", () => {
    const long = `    public void M(${"a, ".repeat(6_000)}int z) { }`;
    const source = ["public class Long", "{", long, "}"].join("\n");
    const started = performance.now();
    extractFileSymbols(source, "cs");
    expect(performance.now() - started).toBeLessThan(200);
  });
});

describe("other brace languages keep the previous extraction", () => {
  const tsSource = [
    "export class Svc {",
    "  public run(a: number): void {",
    "    return;",
    "  }",
    "  static make<T>(x: T): T { return x; }",
    "  async load(",
    "    id: string,",
    "  ) {",
    "  }",
    "}",
    "export interface Repo {",
    "  find(id: number): string;",
    "}",
    "export function top(a: string) {",
    "  return a;",
    "}",
    "export const k = 1;",
    "export type T1 = string;",
  ].join("\n");
  const javaSource = [
    "package a.b;",
    "public class Order {",
    "  public static class Inner {",
    "    void deep() { }",
    "  }",
    "  private final int total(int a, int b) {",
    "    return a + b;",
    "  }",
    "  public void after() { }",
    "}",
    "interface Rule {",
    "  boolean ok(String s);",
    "}",
    "enum Mode { A }",
  ].join("\n");

  it("returns the same symbols for ts as before the C# profile existed", () => {
    expect(show(extractFileSymbols(tsSource, "ts"))).toEqual([
      ".Svc:class:1-10:true",
      "Svc.run:method:2-4:true",
      "Svc.make:method:5-5:false",
      ".Repo:interface:11-13:true",
      ".top:function:14-16:true",
      ".k:const:17-17:true",
      ".T1:type:18-18:true",
    ]);
  });

  it("returns the same symbols for java as before the C# profile existed", () => {
    expect(show(extractFileSymbols(javaSource, "java"))).toEqual([
      ".Order:class:2-10:true",
      "Order.after:method:9-9:true",
      ".Rule:interface:11-13:false",
      ".Mode:enum:14-14:false",
    ]);
  });
});
