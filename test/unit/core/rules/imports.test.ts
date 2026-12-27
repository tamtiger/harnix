import { describe, expect, it } from "vitest";

import { extensionOf, importLanguage, readImports } from "src/core/rules/imports.js";
import type { Language } from "src/core/rules/mask.js";

const lines = (text: string, language: Language): string[] =>
  readImports(text, language).imports.map((item) => `${item.line} ${item.shown}`);

/** Kept apart so that the check for parent imports in test files does not take a fixture for one. */
const UP = "..";

describe("import reader", () => {
  it("reads every JavaScript and TypeScript form with its line", () => {
    const text = [
      'import a from "a";',
      "import type { B } from './b.js';",
      "import {",
      "  c,",
      '} from "c/d";',
      'import "side";',
      `export * from "${UP}/e";`,
      "const f = await import(`f`);",
      'const g = require("g"), h = require.resolve("h");',
      'import i = require("i");',
      '// import x from "no1"',
      '/* import x from "no2" */',
      "const s = 'import x from \"no3\"';",
      'obj.require("no4"); obj.import("no5"); import(name); import(`x/${name}`);',
      'const from = "no6";',
    ].join("\n");
    expect(lines(text, "javascript")).toEqual([
      "1 a",
      "2 ./b.js",
      "5 c/d",
      "6 side",
      "7 ../e",
      "8 f",
      "9 g",
      "9 h",
      "10 i",
    ]);
    const [, relative] = readImports(text, "javascript").imports;
    expect(relative).toMatchObject({ names: [], paths: ["./b.js"] });
  });

  it("reads more than 32 imports, a very long line and an emoji before the import", () => {
    const many = Array.from({ length: 200 }, (_, index) => `import a${index} from "m${index}";`).join("\n");
    expect(readImports(many, "javascript").imports).toHaveLength(200);
    const long = `const x = "${"y".repeat(500_000)}😀"; import "late";`;
    expect(lines(long, "javascript")).toEqual(["1 late"]);
  });

  it("reads only the script of a component", () => {
    expect(
      lines(
        `<template>\n import "no"\n it's\n</template>\n<script setup lang="ts">\nimport a from "a"\n</script>`,
        "component",
      ),
    ).toEqual(["6 a"]);
  });

  it("reads the using directives of C#, not its using statements", () => {
    const text = [
      "global using System.Text;",
      "using static A.B.C;",
      "using D = E.F<int>;",
      "using global::G.H;",
      "namespace N { using I.J; }",
      "using var x = K.Open();",
      "using (var y = L.Open()) { }",
      "using Stream z = M.Open();",
      "// using No.One;",
      'var s = "using No.Two;";',
      "#if DEBUG",
      "using O.P;",
      "#endif",
    ].join("\r\n");
    expect(lines(text, "csharp")).toEqual(["1 System.Text", "2 A.B.C", "3 E.F", "4 G.H", "5 I.J", "12 O.P"]);
  });

  it("reads the imports of Python with relative levels, several names and continued lines", () => {
    const text = [
      "import a.b, c as d",
      "from e.f import (g,",
      "    h as i)",
      "from . import j",
      "from ..k import l",
      "from m import \\",
      "    n",
      "if x: import o",
      "    import p; import q",
      '"""',
      "import no1",
      '"""',
      "# import no2",
      "yield_from = 1",
      "importlib.import_module('r.s')",
      "from t import *",
    ].join("\n");
    expect(lines(text, "python")).toEqual([
      "1 a.b",
      "1 c",
      "2 e.f",
      "4 .",
      "5 ..k",
      "6 m",
      "8 o",
      "9 p",
      "9 q",
      "15 r.s",
      "16 t",
    ]);
    const { imports } = readImports(text, "python");
    expect(imports[2]!.names).toEqual(["e.f", "e/f", "e.f.g", "e/f/g", "e.f.h", "e/f/h"]);
    expect(imports[3]).toMatchObject({ names: [], paths: ["./j"] });
    expect(imports[4]!.paths).toEqual(["../k", "../k/l"]);
    expect(imports.at(-1)!.names).toEqual(["t"]);
  });

  it("reads use, group use and include of PHP, not a closure's use", () => {
    const text = [
      "<?php",
      "use App\\Models\\User;",
      "use App\\Http as H, App\\Jobs;",
      "use App\\{Mail, Events\\Paid as P};",
      "use function App\\helper;",
      "class A { use SomeTrait; }",
      "$f = function () use ($x) { return 1; };",
      "require_once __DIR__ . '/lib/db.php';",
      "include('views/a.php');",
      "require $path;",
      "// use No\\One;",
    ].join("\n");
    expect(lines(text, "php")).toEqual([
      "2 App\\Models\\User",
      "3 App\\Http",
      "3 App\\Jobs",
      "4 App\\Mail",
      "4 App\\Events\\Paid",
      "5 App\\helper",
      "6 SomeTrait",
      "8 /lib/db.php",
      "9 views/a.php",
    ]);
    const { imports } = readImports(text, "php");
    expect(imports[0]!.names).toEqual(["App/Models/User"]);
    expect(imports[7]).toMatchObject({ names: [], paths: ["./lib/db.php"] });
    expect(imports[8]).toMatchObject({ names: ["views/a.php"], paths: ["./views/a.php"] });
  });

  it("reads the import on the first line of a file with a byte order mark", () => {
    expect(lines("\uFEFFusing App.Infra;", "csharp")).toEqual(["1 App.Infra"]);
    expect(lines("\uFEFFimport app.infra", "python")).toEqual(["1 app.infra"]);
  });

  it("reads a C# directive that continues on the next line, and the file a component script names", () => {
    expect(lines("using\n  App.Infra;\nusing static\n  A.B;", "csharp")).toEqual(["2 App.Infra", "4 A.B"]);
    expect(lines('<template/>\n<script lang="ts" src="./x.ts"></script>', "component")).toEqual(["2 ./x.ts"]);
  });

  it("tells a script without an extension by its first line", () => {
    expect(importLanguage("bin/a", "#!/usr/bin/env node")).toBe("javascript");
    expect(importLanguage("bin/a", "#!/usr/bin/python3")).toBe("python");
    expect(importLanguage("bin/a", "#!/usr/bin/env php")).toBe("php");
    expect(importLanguage("bin/a", "#!/bin/sh")).toBe("unsupported");
    expect(["a.phtml", "a.mdx", "a.tsx"].map((path) => importLanguage(path))).toEqual(["php", "unsupported", "jsx"]);
  });

  it("does not slow down on a long run of blanks", () => {
    const started = performance.now();
    for (const blank of [" ", "\\\n"]) {
      lines(`from${blank.repeat(100_000)}x`, "python");
      lines(`using${blank.repeat(100_000)}x`, "csharp");
      lines("using a = ".repeat(20_000), "csharp");
      lines(`<script${blank.repeat(50_000)}`.repeat(2), "component");
    }
    expect(performance.now() - started).toBeLessThan(5000);
  });

  it("passes on that part of a file was not read as code", () => {
    expect(readImports("import 'a'; /* never closed\nimport 'b'", "javascript").complete).toBe(false);
  });

  it("tells a reader, a source language without one and a file that imports nothing apart", () => {
    expect(["a.ts", "b.vue", "c.CS", "d.py", "e.php"].map((path) => importLanguage(path))).toEqual([
      "javascript",
      "component",
      "csharp",
      "python",
      "php",
    ]);
    expect(["a.go", "b.java", "c.razor"].map((path) => importLanguage(path))).toEqual([
      "unsupported",
      "unsupported",
      "unsupported",
    ]);
    expect(["a.json", "b.png", "Makefile", ".env"].map((path) => importLanguage(path))).toEqual([
      "none",
      "none",
      "none",
      "none",
    ]);
    expect(extensionOf("a.b/c.d.ts")).toBe("ts");
  });
});
