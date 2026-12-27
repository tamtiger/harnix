import { describe, expect, it } from "vitest";

import { checkRules, MAX_RULE_FILES, type RulesInput } from "src/core/rules/check.js";
import type { ProjectRule } from "src/core/rules/schema.js";

const rule = (more: Partial<ProjectRule>): ProjectRule => ({
  id: "r",
  reason: "why",
  files: ["src/core/**"],
  except: [],
  ...more,
});
const check = (contents: Record<string, string>, rules: ProjectRule[], more: Partial<RulesInput> = {}) =>
  checkRules({ rules, files: Object.keys(contents), read: (path) => ({ text: contents[path]! }), ...more });
const found = (report: ReturnType<typeof check>) =>
  report.violations.map((item) => `${item.file}:${item.line} ${item.found}`);

/** Kept apart so that the check for parent imports in test files does not take a fixture for one. */
const UP = "..";

describe("rule check", () => {
  it("compares a relative import as the file it names", () => {
    const report = check(
      {
        "src/core/a.ts": `import "${UP}/commands/run.js";\nimport "${UP}/commands";\nimport "${UP}/commands-old/x.js";\nimport "./b";`,
        "src/core/old/z.ts": `import "${UP}/../commands/run.js";`,
        "src/commands/run.ts": "",
        "src/commands/index.ts": "",
        "src/ui/a.ts": `import "${UP}/commands/run.js";`,
      },
      [rule({ forbidImport: ["src/commands/**"], except: ["src/core/old/**"] })],
    );
    expect(found(report)).toEqual(["src/core/a.ts:1 ../commands/run.js", "src/core/a.ts:2 ../commands"]);
    expect(report).toMatchObject({
      checkedFiles: 1,
      violationCount: 2,
      unread: [],
      unsupported: [],
      unmatchedRules: [],
    });
    expect(report.violations[0]).toMatchObject({ rule: "r", reason: "why" });
  });

  it("does not take a file for the folder of the same name", () => {
    const report = check({ "src/core/a.ts": `import "${UP}/rules.js";`, "src/rules.ts": "", "src/rules/x.ts": "" }, [
      rule({ forbidImport: ["src/rules/**"] }),
    ]);
    expect(found(report)).toEqual([]);
  });

  it.each([
    ["commander", ["commander"], true],
    ["commander/esm.mjs", ["commander"], true],
    ["commander-x", ["commander"], false],
    ["node:fs/promises", ["node:fs"], true],
    ["@scope/pkg", ["@scope/*"], true],
    ["src/commands/x.js", ["src/commands/**"], true],
    ["src/commands/x.js", ["src/commands/x.ts"], true],
  ])("the import %s against %j: %s", (name, forbidImport, hit) => {
    const report = check({ "src/core/a.ts": `import "${name}";`, "src/commands/x.ts": "" }, [rule({ forbidImport })]);
    expect(report.violationCount).toBe(hit ? 1 : 0);
  });

  it("compares namespaces of C#, modules of Python and names of PHP", () => {
    const contents = {
      "app/A.cs": "using Shop.Infra.Db;\nusing Shop.Infrastructure;",
      "app/b.py": "from shop import infra\nfrom .infra import x\nimport shop.infra_two",
      "app/c.php": "<?php\nuse Shop\\Infra\\Db;",
      "app/infra.py": "",
    };
    const names = (forbidImport: string[]) => found(check(contents, [rule({ files: ["app/**"], forbidImport })]));
    expect(names(["Shop.Infra"])).toEqual(["app/A.cs:1 Shop.Infra.Db"]);
    expect(names(["shop.infra"])).toEqual(["app/b.py:1 shop"]);
    expect(names(["app/infra.py"])).toEqual(["app/b.py:2 .infra"]);
    expect(names(["Shop\\Infra"])).toEqual(["app/c.php:2 Shop\\Infra\\Db"]);
  });

  it("finds exact text once per line in any text file", () => {
    const report = check(
      { "src/core/a.ts": "console.log(1); console.log(2)\r\nConsole.Log(3)\nconsole.log(4)", "src/core/b.md": "x" },
      [rule({ forbidText: ["console.log("] })],
    );
    expect(found(report)).toEqual(["src/core/a.ts:1 console.log(", "src/core/a.ts:3 console.log("]);
  });

  it("names what it could not check instead of calling it clean", () => {
    const contents = {
      "src/core/a.go": "",
      "src/core/b.ts": "/*",
      "src/core/c.ts": "",
      "src/core/d.json": "{}",
      "src/core/e.png": "",
    };
    const rules = [rule({ forbidImport: ["x"] }), rule({ id: "typo", files: ["scr/**"], forbidText: ["x"] })];
    const report = check(contents, rules, {
      read: (path) =>
        path.endsWith("c.ts")
          ? { unread: "too-large" }
          : path.endsWith("png")
            ? "binary"
            : { text: contents[path as keyof typeof contents] },
    });
    expect(report).toMatchObject({
      violationCount: 0,
      unsupported: [".go"],
      unmatchedRules: ["typo"],
      unread: [
        { file: "src/core/b.ts", reason: "unfinished-string-or-comment" },
        { file: "src/core/c.ts", reason: "too-large" },
      ],
    });
  });

  it("does not call a source file clean because it is binary, or a script because it has no extension", () => {
    const contents = {
      "src/core/a.ts": "",
      "src/core/run": '#!/usr/bin/env node\nrequire("x")',
      "src/core/sh": "#!/bin/sh",
    };
    const report = check(contents, [rule({ forbidImport: ["x"] })], {
      read: (path) => (path.endsWith("a.ts") ? "binary" : { text: contents[path as keyof typeof contents] }),
    });
    expect(found(report)).toEqual(["src/core/run:2 x"]);
    expect(report).toMatchObject({ unread: [{ file: "src/core/a.ts", reason: "binary" }], unsupported: ["#!"] });
  });

  it("checks only the chosen files, in path order, and then says nothing about other rules", () => {
    const contents = { "src/core/b.ts": "x", "src/core/a.ts": "x", "src/core/c.ts": "x" };
    const rules = [rule({ forbidText: ["x"] }), rule({ id: "other", files: ["lib/**"], forbidText: ["x"] })];
    const report = check(contents, rules, { only: ["src/core/c.ts", "src/core/a.ts"] });
    expect(found(report)).toEqual(["src/core/a.ts:1 x", "src/core/c.ts:1 x"]);
    expect(report.unmatchedRules).toEqual([]);
  });

  it("prints at most 100 violations and stops after 20,000 files, and says so", () => {
    const files = Array.from({ length: MAX_RULE_FILES + 1 }, (_, index) => `src/core/${index}.ts`);
    const report = checkRules({ rules: [rule({ forbidText: ["x"] })], files, read: () => ({ text: "x" }) });
    expect(report).toMatchObject({ checkedFiles: MAX_RULE_FILES, violationCount: MAX_RULE_FILES, overLimit: true });
    expect(report.violations).toHaveLength(100);
  });
});
