import { access, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-markdown-links-");

const IGNORED_DIRS = new Set([".git", "node_modules", "dist", "coverage", ".vs", ".idea", "tasks"]);
/** Git-ignored scratch and cache folders: what an agent or a person leaves there is not project documentation. */
const IGNORED_PATHS = new Set([".harnix/tmp", ".harnix/cache"]);

async function collectMarkdownFiles(root: string, dir = root): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const ignored = IGNORED_DIRS.has(entry.name) || IGNORED_PATHS.has(relative(root, path).replaceAll("\\", "/"));
      if (!ignored) files.push(...(await collectMarkdownFiles(root, path)));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(path);
    }
  }
  return files;
}

const LINK_PATTERN = /\[[^\]]*\]\(([^)]+)\)/gu;
const UNCHECKED_TARGET = /^(?:https?:\/\/|mailto:|#|file:\/\/)/u;

interface BrokenLink {
  file: string;
  target: string;
  resolved: string;
}

async function brokenLinksIn(files: readonly string[]): Promise<BrokenLink[]> {
  const broken: BrokenLink[] = [];
  for (const file of files) {
    const content = await readFile(file, "utf8");
    for (const match of content.matchAll(LINK_PATTERN)) {
      const target = match[1]?.trim() ?? "";
      if (UNCHECKED_TARGET.test(target)) continue;
      const pathWithoutAnchor = target.split("#")[0]?.split("?")[0]?.trim();
      if (!pathWithoutAnchor) continue;
      // Relative to the current file's directory
      const resolved = resolve(dirname(file), pathWithoutAnchor);
      try {
        await access(resolved);
      } catch {
        broken.push({ file, target, resolved });
      }
    }
  }
  return broken;
}

describe("markdown links validation", () => {
  it("resolves all relative markdown links to existing files", async () => {
    const mdFiles = await collectMarkdownFiles(resolve("."));
    expect(mdFiles.length).toBeGreaterThan(20);

    const brokenLinks = await brokenLinksIn(mdFiles);

    expect(brokenLinks, `Found broken relative markdown links: ${JSON.stringify(brokenLinks, null, 2)}`).toEqual([]);
  });

  it("skips the git-ignored scratch and cache folders but still reports a broken link in the documentation", async () => {
    const root = await temporaryRepository();
    for (const folder of [".harnix/tmp", ".harnix/cache", ".harnix/spec", "docs"]) {
      await mkdir(join(root, folder), { recursive: true });
      await writeFile(join(root, folder, "note.md"), "[gone](missing.md)\n");
    }

    const brokenLinks = await brokenLinksIn(await collectMarkdownFiles(root));

    expect(brokenLinks.map((link) => relative(root, link.file).replaceAll("\\", "/")).sort()).toEqual([
      ".harnix/spec/note.md",
      "docs/note.md",
    ]);
  });
});
