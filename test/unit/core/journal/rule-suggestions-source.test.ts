import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { suggestRulesForProject } from "src/core/journal/rule-suggestions-source.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-rule-suggestions-");

const log = ["2026-12-01", "2026-12-02", "2026-12-03"]
  .map((day) => `\u001e${day}\u001ffix: crash\nsrc/core/a.ts\n`)
  .join("");

describe("suggestRulesForProject", () => {
  it("reads at most 300 commits of the last 90 days through the injected runner and drafts a rule", async () => {
    const root = await temporaryRepository();
    const calls: (readonly string[])[] = [];

    const report = await suggestRulesForProject(root, (_cwd, args) => {
      calls.push(args);
      return Promise.resolve(log);
    });

    expect(calls[0]).toEqual(expect.arrayContaining(["log", "-n300", "--since=90.days.ago", "--no-merges"]));
    expect(report.scanned).toBe(3);
    expect(report.rules[0]).toMatchObject({ area: "src/core", evidence: 3 });
    expect(report.skipped).toBeUndefined();
    expect(JSON.stringify(report)).not.toContain(root);
  });

  it("leaves out an area that a guide or a promoted rule already names", async () => {
    const root = await temporaryRepository();
    await mkdir(join(root, ".harnix", "spec", "guides"), { recursive: true });
    await writeFile(join(root, ".harnix", "spec", "guides", "core.md"), "Be careful in src/core always.\n");

    expect((await suggestRulesForProject(root, () => Promise.resolve(log))).rules).toEqual([]);
  });

  it.each([
    [Object.assign(new Error("x"), { killed: true }), "git-timeout"],
    [Object.assign(new Error("x"), { code: "ENOENT" }), "no-git"],
    [new Error("fatal: not a git repository"), "no-git"],
    [new Error("boom"), "git-failed"],
  ])("returns empty lists with a closed reason when Git fails (%#)", async (error, reason) => {
    const root = await temporaryRepository();

    const report = await suggestRulesForProject(root, () => Promise.reject(error));

    expect(report).toEqual({ scanned: 0, rules: [], coupling: [], skipped: reason });
  });
});
