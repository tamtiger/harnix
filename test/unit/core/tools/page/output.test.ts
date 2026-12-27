import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { resolvePageOutput, writePage } from "src/core/tools/page/output.js";

let root: string;
let project: string;
beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), "harnix-page-out-")));
  project = join(root, "project");
  mkdirSync(join(project, ".harnix"), { recursive: true });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const target = (out?: string, cwd = project) =>
  resolvePageOutput({ project, cwd, out, fallback: "review/diff.html" }, "review-page");

describe("page output", () => {
  it("writes the default and a named file below .harnix/tmp, from a subdirectory too", async () => {
    const path = await target();
    expect(path).toBe(join(project, ".harnix", "tmp", "review", "diff.html"));
    await writePage(path, "một");
    await writePage(await target(), "hai");
    expect(readFileSync(path, "utf8")).toBe("hai");
    mkdirSync(join(project, "src"));
    expect(await target("../.harnix/tmp/a.html", join(project, "src"))).toBe(join(project, ".harnix", "tmp", "a.html"));
  });

  it("refuses any other place, another extension and a folder", async () => {
    mkdirSync(join(project, ".harnix", "tmp", "dir.html"), { recursive: true });
    for (const out of [
      "page.html",
      "../page.html",
      ".harnix/config.html",
      ".harnix/tmp/../tasks/x.html",
      ".harnix/tmp/x.json",
      ".harnix/tmp",
      ".harnix/tmp/dir.html",
      "",
    ])
      await expect(target(out), out).rejects.toThrow(/--out must be an \.html file below \.harnix\/tmp\//u);
  });

  it("refuses a folder link that leads out of .harnix/tmp, at any level", async () => {
    const outside = join(root, "outside");
    mkdirSync(outside);
    mkdirSync(join(project, ".harnix", "tmp"));
    symlinkSync(outside, join(project, ".harnix", "tmp", "review"), "junction");
    await expect(target()).rejects.toThrow(/nothing was written/u);

    rmSync(join(project, ".harnix", "tmp"), { recursive: true });
    mkdirSync(join(project, "src"));
    symlinkSync(join(project, "src"), join(project, ".harnix", "tmp"), "junction");
    await expect(target()).rejects.toThrow(/nothing was written/u);
  });
});
