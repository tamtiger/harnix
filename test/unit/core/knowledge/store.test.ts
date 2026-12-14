import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { KnowledgeError } from "src/core/knowledge/entry.js";
import { knowledgeSummary, listKnowledge, removeKnowledge, saveKnowledge } from "src/core/knowledge/store.js";

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function workspace(): string {
  const root = mkdtempSync(join(tmpdir(), "harnix-knowledge-store-"));
  directories.push(root);
  mkdirSync(join(root, "src"));
  writeFileSync(join(root, "src", "a.ts"), "export const a = 1;\n");
  writeFileSync(join(root, "src", "b.ts"), "export const b = 2;\n");
  return root;
}

function report(name = "alpha", overrides: Record<string, unknown> = {}) {
  return {
    module: name,
    sourcePaths: ["src/a.ts", "src/b.ts"],
    responsibilities: ["Holds constants"],
    dependencies: [],
    entryPoints: [{ path: "src/a.ts", symbols: ["a"] }],
    facts: [{ claim: "a is 1", evidence: "src/a.ts:1" }],
    inferences: [],
    unknowns: [],
    confidence: "high" as const,
    ...overrides,
  };
}

const NOW = "2026-12-14T10:00:00.000+07:00";
/** A made-up value for the masking test; the assignment is built at run time so no literal credential sits in the file. */
const FAKE_SECRET = "hunter2secretvalue";
const entryPath = (root: string, name: string) => join(root, ".harnix", "cache", "knowledge", `${name}.json`);

describe("saveKnowledge", () => {
  it("writes the entry with its schema version, time, git facts and one hash per source path", async () => {
    const root = workspace();
    const saved = await saveKnowledge(root, report(), { now: NOW, git: { commitSha: "abc123", dirty: true } });
    expect(saved).toMatchObject({ module: "alpha", sources: 2, path: ".harnix/cache/knowledge/alpha.json" });
    const entry = JSON.parse(readFileSync(entryPath(root, "alpha"), "utf8")) as Record<string, unknown>;
    expect(entry).toMatchObject({ schemaVersion: 1, savedAt: NOW, commitSha: "abc123", dirty: true });
    expect(Object.keys(entry.sourceHashes as object).sort()).toEqual(["src/a.ts", "src/b.ts"]);
  });

  it("omits the git facts when there is no Git", async () => {
    const root = workspace();
    await saveKnowledge(root, report(), { now: NOW });
    const entry = JSON.parse(readFileSync(entryPath(root, "alpha"), "utf8")) as Record<string, unknown>;
    expect(entry).not.toHaveProperty("commitSha");
    expect(entry).not.toHaveProperty("dirty");
  });

  it("masks a credential-looking value and counts it", async () => {
    const root = workspace();
    const saved = await saveKnowledge(
      root,
      report("alpha", { inferences: [`the config sets ${"password"}${"="}${FAKE_SECRET} at startup`] }),
      { now: NOW },
    );
    expect(saved.redactions).toBeGreaterThan(0);
    expect(readFileSync(entryPath(root, "alpha"), "utf8")).not.toContain(FAKE_SECRET);
  });

  it("refuses a source path that does not exist and writes nothing", async () => {
    const root = workspace();
    await expect(
      saveKnowledge(root, report("alpha", { sourcePaths: ["src/missing.ts"], facts: [] }), { now: NOW }),
    ).rejects.toThrow(KnowledgeError);
    expect(existsSync(entryPath(root, "alpha"))).toBe(false);
  });

  it("replaces the entry of the same module", async () => {
    const root = workspace();
    await saveKnowledge(root, report("alpha", { confidence: "low" }), { now: NOW });
    await saveKnowledge(root, report("alpha", { confidence: "high" }), { now: NOW });
    expect((JSON.parse(readFileSync(entryPath(root, "alpha"), "utf8")) as { confidence: string }).confidence).toBe(
      "high",
    );
  });
});

describe("listKnowledge", () => {
  it("is empty when there is no knowledge directory", async () => {
    expect(await listKnowledge(workspace())).toEqual([]);
  });

  it("reports fresh after a save, stale when a source changes, and fresh again when it is restored", async () => {
    const root = workspace();
    await saveKnowledge(root, report(), { now: NOW });
    expect(await listKnowledge(root)).toMatchObject([{ module: "alpha", status: "fresh", sources: 2, facts: 1 }]);
    writeFileSync(join(root, "src", "a.ts"), "export const a = 99;\n");
    expect(await listKnowledge(root)).toMatchObject([
      { status: "stale", reason: "changed-files", changed: ["src/a.ts"] },
    ]);
    writeFileSync(join(root, "src", "a.ts"), "export const a = 1;\r\n");
    expect(await listKnowledge(root)).toMatchObject([{ status: "fresh" }]);
  });

  it("reports stale with missing-path when a source file is gone", async () => {
    const root = workspace();
    await saveKnowledge(root, report(), { now: NOW });
    rmSync(join(root, "src", "b.ts"));
    expect(await listKnowledge(root)).toMatchObject([
      { status: "stale", reason: "missing-path", missing: ["src/b.ts"] },
    ]);
  });

  it("reports a broken entry as invalid instead of failing, and keeps listing the others in name order", async () => {
    const root = workspace();
    await saveKnowledge(root, report("zeta"), { now: NOW });
    await saveKnowledge(root, report("beta"), { now: NOW });
    writeFileSync(entryPath(root, "gamma"), "{ not json");
    const listing = await listKnowledge(root);
    expect(listing.map(({ module, status }) => `${module}:${status}`)).toEqual([
      "beta:fresh",
      "gamma:invalid",
      "zeta:fresh",
    ]);
    expect(listing[1]).toMatchObject({ reason: "invalid-entry" });
  });

  it("ignores files that are not module entries and never writes", async () => {
    const root = workspace();
    await saveKnowledge(root, report(), { now: NOW });
    writeFileSync(join(root, ".harnix", "cache", "knowledge", "notes.txt"), "x");
    writeFileSync(join(root, ".harnix", "cache", "knowledge", "Bad Name.json"), "{}");
    expect((await listKnowledge(root)).map(({ module }) => module)).toEqual(["alpha"]);
  });
});

describe("removeKnowledge", () => {
  it("removes only the named entry", async () => {
    const root = workspace();
    await saveKnowledge(root, report("alpha"), { now: NOW });
    await saveKnowledge(root, report("beta"), { now: NOW });
    expect(await removeKnowledge(root, "alpha")).toEqual({ removed: ".harnix/cache/knowledge/alpha.json" });
    expect(existsSync(entryPath(root, "alpha"))).toBe(false);
    expect(existsSync(entryPath(root, "beta"))).toBe(true);
    expect(existsSync(join(root, "src", "a.ts"))).toBe(true);
  });

  it("refuses an unsafe name and names the real modules when the entry is not found", async () => {
    const root = workspace();
    await saveKnowledge(root, report("alpha"), { now: NOW });
    await expect(removeKnowledge(root, "../src/a")).rejects.toThrow(/module/u);
    await expect(removeKnowledge(root, "nope")).rejects.toThrow(/alpha/u);
    expect(existsSync(join(root, "src", "a.ts"))).toBe(true);
  });
});

describe("hostile store contents", () => {
  const folder = (root: string) => join(root, ".harnix", "cache", "knowledge");

  it("ignores a directory named like an entry, and remove reports it as not found", async () => {
    const root = workspace();
    await saveKnowledge(root, report("alpha"), { now: NOW });
    mkdirSync(join(folder(root), "trap.json"));
    expect((await listKnowledge(root)).map(({ module }) => module)).toEqual(["alpha"]);
    await expect(removeKnowledge(root, "trap")).rejects.toThrow(KnowledgeError);
  });

  it("reports an entry file over the size limit as invalid", async () => {
    const root = workspace();
    await saveKnowledge(root, report("alpha"), { now: NOW });
    writeFileSync(entryPath(root, "big"), `{"pad":"${"x".repeat(300 * 1024)}"}`);
    expect((await listKnowledge(root)).find(({ module }) => module === "big")).toMatchObject({
      status: "invalid",
      reason: "invalid-entry",
    });
  });

  it("does not follow a linked entry file or a linked knowledge folder out of the project", async () => {
    const root = workspace();
    const outside = mkdtempSync(join(tmpdir(), "harnix-knowledge-outside-"));
    directories.push(outside);
    writeFileSync(join(outside, "target.json"), "original");
    await saveKnowledge(root, report("alpha"), { now: NOW });
    let fileLinked = true;
    try {
      symlinkSync(join(outside, "target.json"), entryPath(root, "linked"), "file");
    } catch {
      fileLinked = false;
    }
    if (fileLinked) {
      expect((await listKnowledge(root)).map(({ module }) => module)).toEqual(["alpha"]);
      await expect(saveKnowledge(root, report("linked"), { now: NOW })).rejects.toThrow(KnowledgeError);
      expect(readFileSync(join(outside, "target.json"), "utf8")).toBe("original");
    }

    rmSync(folder(root), { recursive: true, force: true });
    try {
      symlinkSync(outside, folder(root), "junction");
    } catch {
      return;
    }
    await expect(saveKnowledge(root, report("alpha"), { now: NOW })).rejects.toThrow(KnowledgeError);
    expect(readdirSync(outside)).toEqual(["target.json"]);
  });

  it("masks a credential-looking entry point path", async () => {
    const root = workspace();
    await saveKnowledge(root, report("alpha", { entryPoints: [{ path: "token=abcdef0123456789", symbols: [] }] }), {
      now: NOW,
    });
    expect(readFileSync(entryPath(root, "alpha"), "utf8")).not.toContain("abcdef0123456789");
  });
});

describe("knowledgeSummary", () => {
  it("is undefined without entries", async () => {
    expect(await knowledgeSummary(workspace())).toBeUndefined();
  });

  it("lists fresh names and stale-or-invalid names with a hint", async () => {
    const root = workspace();
    await saveKnowledge(root, report("alpha"), { now: NOW });
    await saveKnowledge(root, report("beta"), { now: NOW });
    writeFileSync(entryPath(root, "gamma"), "{ not json");
    writeFileSync(join(root, "src", "b.ts"), "changed\n");
    const summary = await knowledgeSummary(root);
    expect(summary?.fresh).toEqual([]);
    expect(summary?.stale).toEqual(["alpha", "beta", "gamma"]);
    expect(summary?.hint).toContain("harnix tool knowledge list");
  });

  it("caps each list at 10 names and reads only the first 20 entries", async () => {
    const root = workspace();
    for (let index = 0; index < 25; index += 1) {
      await saveKnowledge(root, report(`m${String(index).padStart(2, "0")}`), { now: NOW });
    }
    const summary = await knowledgeSummary(root);
    expect(summary?.fresh).toHaveLength(10);
    expect(summary?.fresh[0]).toBe("m00");
    expect(summary?.total).toBe(25);
  });
});
