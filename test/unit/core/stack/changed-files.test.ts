import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { changedFiles } from "src/core/stack/changed-files.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const createFixture = useTemporaryRepositories("harnix-changed-files-");

describe("changedFiles", () => {
  it("names files relative to the project, leaves out those above it, and says nothing without Git", async () => {
    const root = await createFixture();
    const project = join(root, "app");
    await mkdir(project);
    expect(await changedFiles(project)).toBeUndefined();
    execFileSync("git", ["init", "-q"], { cwd: root });
    await writeFile(join(root, "outside.txt"), "x");
    await writeFile(join(project, "a b.txt"), "x");
    execFileSync("git", ["add", "app/a b.txt"], { cwd: root });
    await writeFile(join(project, "new.txt"), "x");
    expect((await changedFiles(project))?.sort()).toEqual(["a b.txt", "new.txt"]);
  });
});
