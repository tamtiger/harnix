import { mkdir, realpath } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { findRealExistingAncestor, realPathIfExists, rememberRealPaths } from "src/utils/real-path.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryDirectory = useTemporaryRepositories("harnix-real-path-");
const denied = () => Promise.reject(Object.assign(new Error("denied"), { code: "EACCES" }));

describe("real path lookups", () => {
  it("climbs to the nearest directory that exists", async () => {
    const root = await temporaryDirectory();
    await mkdir(join(root, "a"));

    expect(await findRealExistingAncestor(join(root, "a", "b", "c.md"))).toBe(await realpath(join(root, "a")));
    expect(await realPathIfExists(join(root, "a", "b"))).toBeUndefined();
    expect(await realPathIfExists(join(root, "a"))).toBe(await realpath(join(root, "a")));
  });

  it("never reads a failure other than a missing path as absent", async () => {
    await expect(findRealExistingAncestor("/x/y", denied)).rejects.toThrow("denied");
    await expect(realPathIfExists("/x/y", denied)).rejects.toThrow("denied");
  });

  it("asks once per path, a missing one included, and forgets with the lookup itself", async () => {
    const root = await temporaryDirectory();
    const asked: string[] = [];
    const lookup = (path: string) => {
      asked.push(path);
      return realpath(path);
    };
    const remembered = rememberRealPaths(lookup);
    const missing = join(root, "missing");

    await Promise.all(["a.md", "b.md"].map((name) => findRealExistingAncestor(join(missing, name), remembered)));
    expect(asked.sort()).toEqual([root, missing, join(missing, "a.md"), join(missing, "b.md")].sort());

    await mkdir(missing);
    expect(await realPathIfExists(missing, remembered)).toBeUndefined();
    expect(await realPathIfExists(missing, rememberRealPaths(lookup))).toBe(await realpath(missing));
  });
});
