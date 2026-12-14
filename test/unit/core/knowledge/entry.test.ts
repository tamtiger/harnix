import { describe, expect, it } from "vitest";

import { KnowledgeError, MAX_SOURCE_PATHS, parseEntry, parseScoutReport } from "src/core/knowledge/entry.js";

function report(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    module: "repo-map-freshness",
    sourcePaths: ["src/a.ts", "src/b.ts"],
    responsibilities: ["Judge whether the cache is current"],
    dependencies: ["node:fs"],
    entryPoints: [{ path: "src/a.ts", symbols: ["check"] }],
    facts: [{ claim: "The limit is 200", evidence: "src/a.ts:14" }],
    inferences: ["Two tiers"],
    unknowns: ["What b does"],
    confidence: "high",
    ...overrides,
  };
}

function reason(run: () => unknown): string {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof KnowledgeError) return error.message;
    throw error;
  }
  return "";
}

describe("parseScoutReport", () => {
  it("returns the known fields and drops fields the tool owns", () => {
    const parsed = parseScoutReport(report({ savedAt: "x", sourceHashes: { a: "b" }, commitSha: "abc", extra: 1 }));
    expect(Object.keys(parsed).sort()).toEqual(
      [
        "confidence",
        "dependencies",
        "entryPoints",
        "facts",
        "inferences",
        "module",
        "responsibilities",
        "sourcePaths",
        "unknowns",
      ].sort(),
    );
  });

  it.each(["", "Upper", "../x", "a b", "-lead", "x".repeat(65), "nul", "con", "aux", "prn", "com1", "lpt9"])(
    "rejects the module name %j",
    (name) => {
      expect(reason(() => parseScoutReport(report({ module: name })))).toMatch(/module/u);
    },
  );

  it.each(["/etc/passwd", "C:/x/a.ts", "../a.ts", "src/../../a.ts", "src\\a.ts", "", "a\0b"])(
    "rejects the source path %j",
    (path) => {
      expect(reason(() => parseScoutReport(report({ sourcePaths: [path], facts: [] })))).toMatch(/sourcePaths/u);
    },
  );

  it("rejects more source paths than the limit and an empty list", () => {
    const many = Array.from({ length: MAX_SOURCE_PATHS + 1 }, (_, index) => `src/f${index}.ts`);
    expect(reason(() => parseScoutReport(report({ sourcePaths: many, facts: [] })))).toMatch(/at most/u);
    expect(reason(() => parseScoutReport(report({ sourcePaths: [], facts: [] })))).toMatch(/sourcePaths/u);
  });

  it("rejects a fact whose evidence is not path:line, or names a file outside sourcePaths", () => {
    expect(reason(() => parseScoutReport(report({ facts: [{ claim: "c", evidence: "src/a.ts" }] })))).toMatch(
      /path:line/u,
    );
    expect(reason(() => parseScoutReport(report({ facts: [{ claim: "c", evidence: "src/zzz.ts:3" }] })))).toMatch(
      /sourcePaths/u,
    );
  });

  it("accepts a line range as evidence", () => {
    expect(parseScoutReport(report({ facts: [{ claim: "c", evidence: "src/a.ts:35-43" }] })).facts).toHaveLength(1);
  });

  it("rejects a bad confidence, a missing list and a non-object", () => {
    expect(reason(() => parseScoutReport(report({ confidence: "sure" })))).toMatch(/confidence/u);
    expect(reason(() => parseScoutReport(report({ unknowns: undefined })))).toMatch(/unknowns/u);
    expect(reason(() => parseScoutReport([]))).toMatch(/object/u);
  });
});

describe("parseEntry", () => {
  const stored = (overrides: Record<string, unknown> = {}) => ({
    ...report(),
    schemaVersion: 1,
    savedAt: "2026-12-14T10:00:00.000+07:00",
    sourceHashes: { "src/a.ts": "a".repeat(64), "src/b.ts": "b".repeat(64) },
    ...overrides,
  });

  it("reads a stored entry", () => {
    expect(parseEntry(stored()).sourceHashes["src/a.ts"]).toBe("a".repeat(64));
  });

  it("rejects a wrong schemaVersion, a missing hash for a source path and a malformed hash", () => {
    expect(reason(() => parseEntry(stored({ schemaVersion: 2 })))).toMatch(/schemaVersion/u);
    expect(reason(() => parseEntry(stored({ sourceHashes: { "src/a.ts": "a".repeat(64) } })))).toMatch(/sourceHashes/u);
    expect(
      reason(() => parseEntry(stored({ sourceHashes: { "src/a.ts": "zz", "src/b.ts": "b".repeat(64) } }))),
    ).toMatch(/sourceHashes/u);
  });
});
