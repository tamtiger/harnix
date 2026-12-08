import { describe, expect, it } from "vitest";

import {
  MAX_COUPLING_DRAFTS,
  MAX_RULE_DRAFTS,
  parseGitHistory,
  suggestRules,
  type HistoryCommit,
} from "src/core/journal/rule-suggestions.js";
import { analyzeLearningStatement } from "src/core/journal/learning-safety.js";

const commit = (date: string, subject: string, ...files: string[]): HistoryCommit => ({ date, subject, files });

describe("suggestRules", () => {
  it("drafts a rule only from three incidents on different days; one day counts once", () => {
    const sameDay = [1, 2, 3, 4].map(() => commit("2026-12-01", "fix: crash", "src/core/a.ts"));
    expect(suggestRules(sameDay, "").rules).toEqual([]);

    const spread = ["2026-12-01", "2026-12-02", "2026-12-03"].map((day) =>
      commit(day, "fix(core): crash", "src/core/a.ts"),
    );
    const [draft] = suggestRules(spread, "").rules;

    expect(draft).toMatchObject({ kind: "fix-hotspot", area: "src/core", evidence: 3 });
    expect(draft?.statement).not.toMatch(/[0-9a-f]{7,40}|\d{4}-\d{2}-\d{2}/u);
    expect(analyzeLearningStatement(draft?.statement ?? "").findings.filter((kind) => kind !== "url-like")).toEqual([]);
  });

  it("recognises revert and fixup chains separately", () => {
    const history = ["2026-12-01", "2026-12-02", "2026-12-03"].map((day) =>
      commit(day, `Revert "feat: thing ${day}"`, "src/cli/x.ts"),
    );

    expect(suggestRules(history, "").rules[0]).toMatchObject({ kind: "revert-chain", area: "src/cli", evidence: 3 });
  });

  it("leaves out an area an existing rule or guide already names, and keeps at most five drafts", () => {
    const history = ["2026-12-01", "2026-12-02", "2026-12-03"].flatMap((day) =>
      ["a", "b", "c", "d", "e", "f", "g"].map((area) => commit(day, "fix: bug", `${area}/mod/file.ts`)),
    );

    expect(suggestRules(history, "").rules).toHaveLength(MAX_RULE_DRAFTS);
    expect(suggestRules(history, "Rule about a/mod").rules.map((rule) => rule.area)).not.toContain("a/mod");
  });

  it("ignores sweeping commits, noise files and root files", () => {
    const sweep = ["2026-12-01", "2026-12-02", "2026-12-03"].map((day) =>
      commit(day, "fix: format", ...Array.from({ length: 31 }, (_, index) => `src/x/f${index}.ts`)),
    );
    const noise = ["2026-12-01", "2026-12-02", "2026-12-03"].map((day) =>
      commit(day, "fix: bump", "package.json", "CHANGELOG.md", "root.ts"),
    );

    expect(suggestRules([...sweep, ...noise], "")).toEqual({ rules: [], coupling: [] });
  });

  it("finds files that change on the same days in separate commits, at most five pairs", () => {
    const split = ["2026-12-01", "2026-12-02", "2026-12-03"].flatMap((day) => [
      commit(day, "feat: one", "src/a.ts"),
      commit(day, "feat: two", "docs/a.md"),
    ]);
    const together = ["2026-12-04", "2026-12-05", "2026-12-06"].map((day) =>
      commit(day, "feat: both", "src/b.ts", "docs/b.md"),
    );

    const { coupling } = suggestRules([...split, ...together], "");

    expect(coupling).toEqual([expect.objectContaining({ files: ["docs/a.md", "src/a.ts"], days: 3, splitDays: 3 })]);
    expect(coupling[0]?.statement).toContain("Khi sửa docs/a.md, kiểm tra src/a.ts");
  });

  it("caps coupling pairs", () => {
    const history = ["2026-12-01", "2026-12-02", "2026-12-03"].flatMap((day) =>
      ["a", "b", "c", "d", "e", "f", "g"].map((name) => commit(day, "chore: x", `src/${name}.ts`)),
    );

    expect(suggestRules(history, "").coupling.length).toBeLessThanOrEqual(MAX_COUPLING_DRAFTS);
  });

  it("stays fast on a large history", () => {
    const history = Array.from({ length: 300 }, (_, index) =>
      commit(
        `2026-${String((index % 12) + 1).padStart(2, "0")}-${String((index % 27) + 1).padStart(2, "0")}`,
        index % 3 === 0 ? "fix: x" : "feat: y",
        ...Array.from({ length: 30 }, (_, file) => `src/m${(index + file) % 80}/f${file}.ts`),
      ),
    );
    const started = performance.now();

    suggestRules(history, "");

    expect(performance.now() - started).toBeLessThan(5000);
  });
});

describe("parseGitHistory", () => {
  it("reads records split by U+001E with date and subject split by U+001F, skipping malformed ones", () => {
    const output =
      "\u001e2026-12-01\u001ffix: a\nsrc/a.ts\nsrc/b.ts\n\u001ebad\u001fsubject\nx.ts\n\u001e2026-12-02\u001ffeat: b\n";

    expect(parseGitHistory(output)).toEqual([
      { date: "2026-12-01", subject: "fix: a", files: ["src/a.ts", "src/b.ts"] },
      { date: "2026-12-02", subject: "feat: b", files: [] },
    ]);
    expect(parseGitHistory("")).toEqual([]);
  });
});
