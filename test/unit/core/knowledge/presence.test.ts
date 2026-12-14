import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { hasKnowledgeEntries } from "src/core/knowledge/presence.js";

const directories: string[] = [];

function project(): string {
  const root = mkdtempSync(join(tmpdir(), "harnix-knowledge-presence-"));
  directories.push(root);
  mkdirSync(join(root, ".harnix", "cache"), { recursive: true });
  return root;
}

const folder = (root: string) => join(root, ".harnix", "cache", "knowledge");

afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

describe("hasKnowledgeEntries", () => {
  it("is false when the folder does not exist", async () => {
    expect(await hasKnowledgeEntries(project())).toBe(false);
  });

  it("is false for an empty folder and for files that are not entries", async () => {
    const root = project();
    mkdirSync(folder(root));
    writeFileSync(join(folder(root), "notes.txt"), "x");
    writeFileSync(join(folder(root), "Upper.json"), "{}");
    expect(await hasKnowledgeEntries(root)).toBe(false);
  });

  it("is true with one entry file, whatever its content", async () => {
    const root = project();
    mkdirSync(folder(root));
    writeFileSync(join(folder(root), "alpha.json"), "not even json");
    expect(await hasKnowledgeEntries(root)).toBe(true);
  });

  it("ignores a directory named like an entry", async () => {
    const root = project();
    mkdirSync(join(folder(root), "trap.json"), { recursive: true });
    expect(await hasKnowledgeEntries(root)).toBe(false);
  });

  it("is false, never an error, when the folder is a link out of the project", async () => {
    const root = project();
    const outside = mkdtempSync(join(tmpdir(), "harnix-knowledge-presence-outside-"));
    directories.push(outside);
    writeFileSync(join(outside, "alpha.json"), "{}");
    try {
      symlinkSync(outside, folder(root), "junction");
    } catch {
      return;
    }
    expect(await hasKnowledgeEntries(root)).toBe(false);
  });
});
