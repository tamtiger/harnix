import { describe, expect, it } from "vitest";

import {
  affectedSymbols,
  parseChangeRange,
  parseHunks,
  parseNameStatus,
  parseNumstat,
} from "src/core/repo-map/changed-parse.js";

describe("parseChangeRange", () => {
  it("reads a base alone as a comparison with the working tree and base..head as two refs", () => {
    expect(parseChangeRange("origin/production")).toEqual({ base: "origin/production" });
    expect(parseChangeRange("origin/production..HEAD")).toEqual({ base: "origin/production", head: "HEAD" });
    expect(parseChangeRange("v1.2.0^..feature/x_y")).toEqual({
      base: "v1.2.0^",
      head: "feature/x_y",
    });
  });

  it.each([
    ["", "empty"],
    ["--output=x", "leading dash"],
    ["main..--upload-pack=x", "leading dash head"],
    ["main...HEAD", "three dots"],
    ["main..", "empty head"],
    ["..HEAD", "empty base"],
    ["a b", "space"],
    ["main;rm", "shell character"],
    ["main$(x)", "substitution"],
    ["main\nHEAD", "newline"],
  ])("rejects %j (%s) with a hint that names the valid forms", (value) => {
    expect(() => parseChangeRange(value)).toThrow(/Gợi ý: harnix repo-map --changed <base>/u);
  });
});

describe("parseNameStatus", () => {
  it("reads added, modified, deleted and renamed entries from NUL-separated output", () => {
    const raw = "A\0src/new.ts\0M\0src/a.ts\0D\0src/gone.ts\0R087\0src/old.ts\0src/renamed.ts\0";
    expect(parseNameStatus(raw)).toEqual([
      { path: "src/new.ts", status: "A" },
      { path: "src/a.ts", status: "M" },
      { path: "src/gone.ts", status: "D" },
      { path: "src/renamed.ts", status: "R", oldPath: "src/old.ts" },
    ]);
  });

  it("returns nothing for empty output", () => {
    expect(parseNameStatus("")).toEqual([]);
  });
});

describe("parseNumstat", () => {
  it("reads line counts, binary files and renames", () => {
    const raw = "3\t1\tsrc/a.ts\0-\t-\tlogo.png\0" + "0\t0\t\0src/old.ts\0src/renamed.ts\0";
    const stats = parseNumstat(raw);
    expect(stats.get("src/a.ts")).toEqual({ added: 3, deleted: 1 });
    expect(stats.get("logo.png")).toEqual({ binary: true });
    expect(stats.get("src/renamed.ts")).toEqual({ added: 0, deleted: 0 });
  });
});

describe("parseHunks", () => {
  const patch = [
    "diff --git a/src/a.ts b/src/a.ts",
    "--- a/src/a.ts",
    "+++ b/src/a.ts",
    "@@ -3,2 +3,4 @@ function x",
    "@@ -20 +22 @@",
    "@@ -30,2 +31,0 @@",
    "diff --git a/src/gone.ts b/src/gone.ts",
    "--- a/src/gone.ts",
    "+++ /dev/null",
    "@@ -1,2 +0,0 @@",
    'diff --git "a/src/we ird.ts" "b/src/we ird.ts"',
    '--- "a/src/we ird.ts"',
    '+++ "b/src/we ird.ts"',
    "@@ -1 +1 @@",
  ].join("\n");

  it("maps each file to the line ranges it occupies on the new side", () => {
    const hunks = parseHunks(patch);
    expect(hunks.get("src/a.ts")).toEqual([
      { start: 3, end: 6 },
      { start: 22, end: 22 },
      { start: 31, end: 31 },
    ]);
    expect(hunks.get("src/gone.ts")).toEqual([]);
    expect(hunks.get("src/we ird.ts")).toEqual([{ start: 1, end: 1 }]);
  });
});

describe("affectedSymbols", () => {
  const symbols = [
    { name: "Invoice", kind: "class", exported: true, startLine: 1, endLine: 20, signature: "class Invoice" },
    {
      name: "total",
      kind: "method",
      exported: false,
      startLine: 3,
      endLine: 8,
      signature: "total()",
      container: "Invoice",
    },
    {
      name: "tax",
      kind: "method",
      exported: false,
      startLine: 10,
      endLine: 15,
      signature: "tax()",
      container: "Invoice",
    },
    { name: "helper", kind: "function", exported: true, startLine: 22, endLine: 30, signature: "function helper" },
  ] as const;

  it("returns the innermost symbols that overlap a changed range", () => {
    const result = affectedSymbols(symbols, [{ start: 4, end: 5 }]);
    expect(result.map((symbol) => symbol.name)).toEqual(["total"]);
  });

  it("keeps a container only when no symbol inside it changed and treats a deletion as a point", () => {
    expect(affectedSymbols(symbols, [{ start: 18, end: 18 }]).map((symbol) => symbol.name)).toEqual(["Invoice"]);
    expect(
      affectedSymbols(symbols, [
        { start: 12, end: 12 },
        { start: 25, end: 25 },
      ]).map((symbol) => symbol.name),
    ).toEqual(["tax", "helper"]);
  });

  it("reports nothing when no range touches a symbol", () => {
    expect(affectedSymbols(symbols, [{ start: 40, end: 41 }])).toEqual([]);
  });
});
